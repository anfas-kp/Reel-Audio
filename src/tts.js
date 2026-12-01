const crypto = require('node:crypto');
const fs = require('node:fs/promises');
const os = require('node:os');
const path = require('node:path');
const { GoogleGenAI } = require('@google/genai');
const {
  DEFAULT_LANGUAGE,
  AVAILABLE_LANGUAGES,
  DEFAULT_VOICE_STYLE,
  AVAILABLE_VOICE_STYLES,
  resolveLanguage,
  getVoiceStyle,
  parseScript,
  buildSegmentStyle,
  ScriptValidationError,
} = require('./parser');
const { normalizeChunksToWav } = require('./wav');

const DEFAULT_MODEL = 'gemini-3.8-flash-tts';
const FALLBACK_LITE_MODEL = 'gemini-3.8-flash-lite-tts';
const DIRECTOR_MODEL = 'gemini-3.8-flash';
const DEFAULT_VOICE = 'Charon';
const MAX_CACHE_ENTRIES = 15;
const DEMO_CACHE_DIR = process.env.VERCEL
  ? path.join(os.tmpdir(), 'voiceover-cache', 'demos')
  : path.join(__dirname, '..', 'cache', 'demos');
const VOICE_DEMO_SCRIPT =
  '[warm, heartfelt] എങ്കിൽ ഈ വീഡിയോ ഇപ്പോൾ തന്നെ അയാൾക്ക് അയച്ചുകൊടുക്കൂ. പറയാതെ പോയ ആ നന്ദി, ഇന്ന് പറയാം.';
const ENGLISH_DEMO_SCRIPT =
  '[warm, heartfelt] Then send this video to them right now. That thank you left unsaid — let us say it today.';

const AVAILABLE_VOICES = [
  {
    id: 'Charon',
    label: 'Charon (Warm Male Narrator)',
    description: 'Warm, calm, radio-steady male storytelling voice',
  },
  {
    id: 'Algieba',
    label: 'Algieba (Smooth Male)',
    description: 'Smooth, relaxed male voice for calm & emotional stories',
  },
  {
    id: 'Enceladus',
    label: 'Enceladus (Breathy Intimate Male)',
    description: 'Soft, close-mic breathy male voice for nostalgic & heartfelt lines',
  },
  {
    id: 'Umbriel',
    label: 'Umbriel (Easy-Going Male)',
    description: 'Natural, friendly male voice for conversational reels',
  },
  {
    id: 'Algenib',
    label: 'Algenib (Gravelly Dramatic Male)',
    description: 'Textured, weighty male voice for goosebump & intense scenes',
  },
  {
    id: 'Alnilam',
    label: 'Alnilam (Firm Orator Male)',
    description: 'Strong, decisive male voice for inspirational & speech reels',
  },
  {
    id: 'Iapetus',
    label: 'Iapetus (Clear Male)',
    description: 'Clean, articulate male narrator for crisp storytelling',
  },
  {
    id: 'Schedar',
    label: 'Schedar (Even Male)',
    description: 'Steady, even-toned male voice for reflective monologues',
  },
  {
    id: 'Achird',
    label: 'Achird (Friendly Male)',
    description: 'Approachable, warm friend-next-door male voice',
  },
  {
    id: 'Orus',
    label: 'Orus (Grounded Male)',
    description: 'Firm, measured male voice for reflective reels',
  },
  {
    id: 'Fenrir',
    label: 'Fenrir (Deep Dramatic Male)',
    description: 'Deep, resonant male voice for intense plot-twist hooks',
  },
  {
    id: 'Puck',
    label: 'Puck (Upbeat Male)',
    description: 'Playful, energetic male voice for light banter',
  },
  {
    id: 'Kore',
    label: 'Kore (Calm Balanced)',
    description: 'Clean, calm, steady storytelling voice',
  },
  {
    id: 'Zephyr',
    label: 'Zephyr (Bright)',
    description: 'Crisp, expressive conversational voice',
  },
];

const AVAILABLE_MODELS = [
  {
    id: 'gemini-3.8-flash-tts',
    label: 'Gemini 3.8 Flash TTS (Recommended)',
  },
  {
    id: 'gemini-3.8-flash-lite-tts',
    label: 'Gemini 3.8 Flash-Lite TTS (Quota Fallback)',
  },
  {
    id: 'gemini-2.5-flash-preview-tts',
    label: 'Gemini 2.5 Flash Preview TTS',
  },
];

const ALLOWED_VOICE_IDS = new Set(AVAILABLE_VOICES.map((v) => v.id));
const ALLOWED_MODEL_IDS = new Set(AVAILABLE_MODELS.map((m) => m.id));
const CUSTOM_VOICE_ID_REGEX = /^voice(?:key)?_[A-Za-z0-9_-]{4,}$/;
const MAX_CLONE_AUDIO_BYTES = 2 * 1024 * 1024; // 2 MB (~43s of 24kHz 16-bit mono WAV)
const CONSENT_PHRASE_EN =
  'I am the owner of this voice and I consent to Google using this voice to create a synthetic voice model.';

function isCustomVoiceId(voiceName) {
  return typeof voiceName === 'string' && CUSTOM_VOICE_ID_REGEX.test(voiceName.trim());
}

function isValidVoiceId(voiceName) {
  return ALLOWED_VOICE_IDS.has(voiceName) || isCustomVoiceId(voiceName);
}

const audioCache = new Map();

function getCachedAudio(cacheKey) {
  if (!audioCache.has(cacheKey)) return null;
  const value = audioCache.get(cacheKey);
  audioCache.delete(cacheKey);
  audioCache.set(cacheKey, value);
  return value;
}

function setCachedAudio(cacheKey, value) {
  if (audioCache.has(cacheKey)) {
    audioCache.delete(cacheKey);
  } else if (audioCache.size >= MAX_CACHE_ENTRIES) {
    const oldestKey = audioCache.keys().next().value;
    audioCache.delete(oldestKey);
  }
  audioCache.set(cacheKey, value);
}

function clearAudioCache() {
  audioCache.clear();
}

/**
 * Create a server-side Gemini GenAI client using environment credentials.
 *
 * @param {string} apiKey
 * @returns {GoogleGenAI}
 */
function createGeminiClient(apiKey) {
  return new GoogleGenAI({
    apiKey,
    httpOptions: { apiVersion: 'v1beta' },
  });
}

/**
 * Build the structured generateContent request for Gemini TTS.
 * Each parsed segment becomes a Part with verbatim Malayalam text and
 * silent speechMetadata.style acting direction, all using the same voice.
 *
 * @param {{ segments: Array<{ id: number, cue: string | null, text: string, ttsText: string }> }} parsed
 * @param {{ voiceName: string, voiceStyle?: string, model: string, useSpeechMetadata?: boolean }} options
 */
function buildTtsRequest(
  parsed,
  {
    voiceName,
    voiceStyle = DEFAULT_VOICE_STYLE,
    language = DEFAULT_LANGUAGE,
    model,
    useSpeechMetadata = true,
  }
) {
  const totalSegments = parsed.segments.length;
  const resolvedLang =
    parsed.language || resolveLanguage(language, parsed.spokenText || '');

  const parts = useSpeechMetadata
    ? parsed.segments.map((segment, index) => ({
        text: segment.ttsText || segment.text,
        speechMetadata: {
          style: buildSegmentStyle(segment.cue, segment.text, {
            voiceStyle,
            resolvedLanguage: resolvedLang,
            segmentIndex: index,
            totalSegments,
          }),
        },
      }))
    : [
        {
          text: buildFallbackDirectorPrompt(parsed, voiceStyle, resolvedLang),
        },
      ];

  const voiceConfig = isCustomVoiceId(voiceName)
    ? { voice: voiceName }
    : { prebuiltVoiceConfig: { voiceName } };

  const speechConfig = {
    voiceConfig,
  };

  if (model.startsWith('gemini-3.8')) {
    speechConfig.languageCode = resolvedLang.code;
  }

  return {
    model,
    contents: [
      {
        role: 'user',
        parts,
      },
    ],
    config: {
      responseModalities: ['AUDIO'],
      speechConfig,
    },
  };
}

/**
 * Fallback single-take prompt when targeting older preview TTS models that
 * do not support per-part speechMetadata.
 *
 * @param {{ segments: Array<{ cue: string | null, text: string }> }} parsed
 * @param {string} [voiceStyle]
 * @param {{ isEnglish?: boolean, label?: string }} [resolvedLang]
 * @returns {string}
 */
function buildFallbackDirectorPrompt(
  parsed,
  voiceStyle = DEFAULT_VOICE_STYLE,
  resolvedLang = { isEnglish: false, label: 'Malayalam (Kerala · ml-IN)' }
) {
  const stylePreset = getVoiceStyle(voiceStyle);
  const directionSummary = parsed.segments
    .map((seg, index) => {
      const tone = seg.cue || stylePreset.label;
      return `Line ${index + 1} (${tone}): "${seg.text}"`;
    })
    .join('\n');

  const pronunciationLine = resolvedLang.isEnglish
    ? `Perform the following English lines as one continuous take (${resolvedLang.label}) keeping the exact same speaker voice throughout.`
    : 'Perform the following Malayalam lines as one continuous take using natural Kerala Malayalam pronunciation and the same consistent speaker voice throughout.';

  const wordsRule = resolvedLang.isEnglish
    ? 'Speak ONLY the quoted words in exact order. Do NOT speak line numbers, directions, or extra commentary.'
    : 'Speak ONLY the quoted Malayalam words in exact order. Do NOT speak line numbers, directions, or extra commentary.';

  return [
    pronunciationLine,
    `Overall style (${stylePreset.label}): ${stylePreset.direction}`,
    'Follow the parenthetical acting directions silently to shape pace, pauses, and emotion.',
    wordsRule,
    '',
    directionSummary,
  ].join('\n');
}

/**
 * Extract all audio inlineData chunks from a Gemini generateContent response.
 *
 * @param {any} response
 * @returns {Array<{ buffer: Buffer, mimeType: string }>}
 */
function extractAudioChunks(response) {
  const candidates = response?.candidates || [];
  const chunks = [];

  for (const candidate of candidates) {
    const parts = candidate?.content?.parts || [];
    for (const part of parts) {
      const inline = part?.inlineData;
      if (inline?.data) {
        const mimeType = inline.mimeType || 'audio/wav';
        if (mimeType.startsWith('audio/') || !inline.mimeType) {
          chunks.push({
            buffer: Buffer.from(inline.data, 'base64'),
            mimeType,
          });
        }
      }
    }
  }

  return chunks;
}

function isQuotaError(err) {
  const status = Number(err?.status || err?.statusCode || 0);
  const msg = String(err?.message || '');
  return (
    status === 429 ||
    /RESOURCE_EXHAUSTED|quota|rate limit/i.test(msg)
  );
}

async function runGenerateWithModel(ai, parsed, { voiceName, voiceStyle, model }) {
  const supportsMetadata = model.startsWith('gemini-3.8');
  try {
    const reqPayload = buildTtsRequest(parsed, {
      voiceName,
      voiceStyle,
      model,
      useSpeechMetadata: supportsMetadata,
    });
    return await ai.models.generateContent(reqPayload);
  } catch (err) {
    const msg = String(err?.message || '');
    if (
      supportsMetadata &&
      /speechMetadata|speech_metadata|languageCode|Unknown name/i.test(msg)
    ) {
      const fallbackPayload = buildTtsRequest(parsed, {
        voiceName,
        voiceStyle,
        model,
        useSpeechMetadata: false,
      });
      delete fallbackPayload.config.speechConfig.languageCode;
      return await ai.models.generateContent(fallbackPayload);
    }
    throw err;
  }
}

/**
 * Synthesize a Malayalam storytelling voice-over in a single continuous take.
 *
 * @param {{
 *   script: string,
 *   voiceName?: string,
 *   voiceStyle?: string,
 *   model?: string,
 *   reelPolish?: boolean,
 *   autoFallback?: boolean,
 *   bypassCache?: boolean,
 *   apiKey?: string,
 *   client?: { models: { generateContent: Function } }
 * }} params
 */
async function synthesizeVoiceOver({
  script,
  voiceName = DEFAULT_VOICE,
  voiceStyle = DEFAULT_VOICE_STYLE,
  language = DEFAULT_LANGUAGE,
  model = DEFAULT_MODEL,
  reelPolish = true,
  autoFallback = true,
  bypassCache = false,
  apiKey = process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY || '',
  client,
}) {
  const startedAt = Date.now();
  const parsed = parseScript(script, { language, voiceStyle });

  const selectedVoice = isValidVoiceId(voiceName)
    ? voiceName.trim()
    : DEFAULT_VOICE;
  const selectedStyle = getVoiceStyle(voiceStyle).id;
  const resolvedLang = parsed.language;
  let activeModel = ALLOWED_MODEL_IDS.has(model) ? model : DEFAULT_MODEL;
  const usePolish = reelPolish !== false;

  const cacheKey = `${activeModel}|${resolvedLang.code}|${selectedVoice}|${selectedStyle}|${usePolish}|${script.trim()}`;
  if (!client && !bypassCache) {
    const cached = getCachedAudio(cacheKey);
    if (cached) {
      return {
        ...cached,
        cached: true,
        latencyMs: Date.now() - startedAt,
      };
    }
  }

  const trimmedKey = String(apiKey || '').trim();
  if (!client && !trimmedKey) {
    throw new TtsServiceError(
      'Server is missing GEMINI_API_KEY. Add GEMINI_API_KEY to your .env file on the server and restart.',
      { statusCode: 503, code: 'MISSING_API_KEY', retryable: true }
    );
  }

  const ai = client || createGeminiClient(trimmedKey);
  let fallbackUsed = false;
  let response;

  try {
    response = await runGenerateWithModel(ai, parsed, {
      voiceName: selectedVoice,
      voiceStyle: selectedStyle,
      model: activeModel,
    });
  } catch (err) {
    if (
      autoFallback &&
      activeModel === DEFAULT_MODEL &&
      isQuotaError(err)
    ) {
      try {
        activeModel = FALLBACK_LITE_MODEL;
        fallbackUsed = true;
        response = await runGenerateWithModel(ai, parsed, {
          voiceName: selectedVoice,
          voiceStyle: selectedStyle,
          model: activeModel,
        });
      } catch (liteErr) {
        throw mapGeminiError(liteErr);
      }
    } else {
      throw mapGeminiError(err);
    }
  }

  const audioChunks = extractAudioChunks(response);
  if (audioChunks.length === 0) {
    const blockReason = response?.candidates?.[0]?.finishReason;
    throw new TtsServiceError(
      blockReason
        ? `Gemini did not return audio (finish reason: ${blockReason}). Please try adjusting the script or retrying.`
        : 'Gemini did not return any audio data. Please retry.',
      { statusCode: 502, code: 'EMPTY_AUDIO', retryable: true }
    );
  }

  const normalized = normalizeChunksToWav(audioChunks, {
    reelPolish: usePolish,
  });

  const result = {
    ...normalized,
    voiceName: selectedVoice,
    voiceStyle: selectedStyle,
    language: resolvedLang.code,
    languageLabel: resolvedLang.label,
    model: activeModel,
    fallbackUsed,
    cached: false,
    latencyMs: Date.now() - startedAt,
    segments: parsed.segments,
    spokenText: parsed.spokenText,
  };

  if (!client) {
    setCachedAudio(cacheKey, result);
  }

  return result;
}

/**
 * Use Gemini Flash to suggest acting cues in [square brackets] for a
 * Malayalam storytelling script without modifying a single Malayalam word
 * or name.
 *
 * @param {{
 *   script: string,
 *   voiceStyle?: string,
 *   apiKey?: string,
 *   client?: { models: { generateContent: Function } }
 * }} params
 */
async function suggestActingCues({
  script,
  voiceStyle = DEFAULT_VOICE_STYLE,
  language = DEFAULT_LANGUAGE,
  apiKey = process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY || '',
  client,
}) {
  const parsed = parseScript(script, { language, voiceStyle });
  const stylePreset = getVoiceStyle(voiceStyle);
  const resolvedLang = parsed.language;

  const trimmedKey = String(apiKey || '').trim();
  if (!client && !trimmedKey) {
    throw new TtsServiceError(
      'Server is missing GEMINI_API_KEY. Add GEMINI_API_KEY to your .env file on the server.',
      { statusCode: 503, code: 'MISSING_API_KEY', retryable: true }
    );
  }

  const ai = client || createGeminiClient(trimmedKey);
  const cleanOriginal = parsed.spokenText;
  const langName = resolvedLang.isEnglish ? 'English' : 'Malayalam';

  const prompt = [
    `You are an experienced ${langName} storytelling reel voice director.`,
    `Target overall mood: ${stylePreset.label} — ${stylePreset.direction}`,
    `Insert concise English acting cues in [square brackets] (such as [softly, nostalgic], [pause], [hesitant, softly], [rising conviction], [quietly]) into the ${langName} script below to shape pacing and emotion.`,
    'CRITICAL RULES:',
    `1. Copy every single ${langName} word, name, and punctuation mark VERBATIM in the exact original order.`,
    '2. Do NOT translate, rewrite, correct spelling, or add/remove any spoken words.',
    '3. Keep cues subtle and natural (2-5 cues total for short reels).',
    '4. Output ONLY the annotated script text, with no quotes, markdown, or explanation.',
    '',
    `Original ${langName} script:`,
    cleanOriginal,
  ].join('\n');

  let response;
  try {
    response = await ai.models.generateContent({
      model: DIRECTOR_MODEL,
      contents: prompt,
      config: { temperature: 0.3 },
    });
  } catch (err) {
    throw mapGeminiError(err);
  }

  const annotated = String(
    response?.text ||
      response?.candidates?.[0]?.content?.parts?.[0]?.text ||
      ''
  ).trim();

  if (!annotated) {
    throw new TtsServiceError(
      'Auto-director did not return a script suggestion. Please try again.',
      { statusCode: 502, code: 'EMPTY_DIRECTIVE', retryable: true }
    );
  }

  // Verify the LLM preserved every spoken character verbatim.
  const normalizeSpoken = (str) =>
    str
      .replace(/\[[^\[\]]*\]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();

  if (normalizeSpoken(annotated) !== normalizeSpoken(cleanOriginal)) {
    throw new TtsServiceError(
      'Auto-director altered the script wording, so the suggestion was discarded to protect your script. Please retry.',
      { statusCode: 422, code: 'SCRIPT_MISMATCH', retryable: true }
    );
  }

  const reParsed = parseScript(annotated, { language, voiceStyle });
  return {
    annotatedScript: annotated,
    segments: reParsed.segments,
    estimatedTotalSeconds: reParsed.estimatedTotalSeconds,
    language: reParsed.language.code,
  };
}

/**
 * Generate (or return from disk cache) a short storytelling demo WAV
 * for a given prebuilt Gemini TTS voice in Malayalam or English.
 *
 * @param {{
 *   voiceName: string,
 *   language?: string,
 *   model?: string,
 *   demoDir?: string,
 *   apiKey?: string,
 *   client?: { models: { generateContent: Function } }
 * }} params
 */
async function generateVoiceDemo({
  voiceName,
  language = DEFAULT_LANGUAGE,
  model = DEFAULT_MODEL,
  demoDir = DEMO_CACHE_DIR,
  apiKey = process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY || '',
  client,
}) {
  if (!isValidVoiceId(voiceName)) {
    throw new TtsServiceError(`Unknown narrator voice: ${voiceName}`, {
      statusCode: 404,
      code: 'UNKNOWN_VOICE',
      retryable: false,
    });
  }

  const isEnglishDemo = String(language || '').startsWith('en-');
  const demoScript = isEnglishDemo ? ENGLISH_DEMO_SCRIPT : VOICE_DEMO_SCRIPT;
  const demoLangCode = isEnglishDemo ? language : 'ml-IN';
  const scriptHash = crypto
    .createHash('sha1')
    .update(`${demoLangCode}|${demoScript}`)
    .digest('hex')
    .slice(0, 8);

  const safeFileKey = crypto
    .createHash('sha1')
    .update(voiceName)
    .digest('hex')
    .slice(0, 10);
  const demoFilePrefix = isCustomVoiceId(voiceName)
    ? `custom-${safeFileKey}`
    : voiceName;
  const demoPath = path.join(
    demoDir,
    `${demoFilePrefix}-${demoLangCode}-${scriptHash}.wav`
  );
  if (!client) {
    try {
      const existing = await fs.readFile(demoPath);
      if (existing.length > 44) {
        return {
          wavBuffer: existing,
          voiceName,
          language: demoLangCode,
          cached: true,
        };
      }
    } catch {
      // Cache miss — synthesize below.
    }
  }

  const result = await synthesizeVoiceOver({
    script: demoScript,
    voiceName,
    voiceStyle: DEFAULT_VOICE_STYLE,
    language: demoLangCode,
    model,
    reelPolish: true,
    autoFallback: true,
    apiKey,
    client,
  });

  if (demoDir) {
    try {
      await fs.mkdir(demoDir, { recursive: true });
      await fs.writeFile(demoPath, result.wavBuffer);
    } catch {
      // Ignore read-only filesystem errors on serverless hosts; audio is still returned.
    }
  }

  return {
    wavBuffer: result.wavBuffer,
    voiceName,
    language: demoLangCode,
    cached: false,
    model: result.model,
  };
}

function validateCloneWavBuffer(base64Data, label) {
  if (typeof base64Data !== 'string' || !base64Data.trim()) {
    throw new TtsServiceError(`${label} audio is required.`, {
      statusCode: 400,
      code: 'INVALID_CLONE_AUDIO',
      retryable: false,
    });
  }

  const cleanBase64 = base64Data.replace(/^data:[^;]+;base64,/, '').trim();
  const buf = Buffer.from(cleanBase64, 'base64');
  if (buf.length < 44) {
    throw new TtsServiceError(`${label} audio is too short or empty.`, {
      statusCode: 400,
      code: 'INVALID_CLONE_AUDIO',
      retryable: false,
    });
  }
  if (buf.length > MAX_CLONE_AUDIO_BYTES) {
    throw new TtsServiceError(
      `${label} exceeds 2 MB limit. Keep clips under ~35 seconds (24 kHz mono WAV).`,
      { statusCode: 413, code: 'CLONE_AUDIO_TOO_LARGE', retryable: false }
    );
  }
  if (
    buf.toString('ascii', 0, 4) !== 'RIFF' ||
    buf.toString('ascii', 8, 12) !== 'WAVE'
  ) {
    throw new TtsServiceError(
      `${label} must be a valid WAV file (audio/wav, 24 kHz 16-bit mono).`,
      { statusCode: 400, code: 'INVALID_CLONE_AUDIO', retryable: false }
    );
  }

  return cleanBase64;
}

function formatVoiceOutput(voiceOutput, fallbackDisplayName) {
  const voiceId = voiceOutput?.id || voiceOutput?.key || '';
  return {
    id: voiceId,
    displayName: voiceOutput?.display_name || fallbackDisplayName || voiceId,
    type: voiceOutput?.type || (voiceOutput?.key ? 'replicated' : 'custom'),
    stored: Boolean(voiceOutput?.id),
    languageCode: voiceOutput?.language_code || '',
    expireTime: voiceOutput?.expire_time || null,
    description:
      voiceOutput?.description ||
      (voiceOutput?.type === 'prompted'
        ? voiceOutput?.prompted?.input || 'Prompted custom voice'
        : 'Cloned narrator voice'),
  };
}

/**
 * Create a cloned (replicated) custom voice via Gemini Voices API using a
 * reference sample and mandatory spoken consent recording.
 *
 * @param {{
 *   displayName: string,
 *   sourceAudioBase64: string,
 *   consentAudioBase64: string,
 *   languageCode?: string,
 *   store?: boolean,
 *   apiKey?: string,
 *   client?: { voices: { create: Function } }
 * }} params
 */
async function createClonedVoice({
  displayName,
  sourceAudioBase64,
  consentAudioBase64,
  languageCode = 'ml-IN',
  store = true,
  apiKey = process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY || '',
  client,
}) {
  const cleanName = String(displayName || '').trim();
  if (!cleanName) {
    throw new TtsServiceError('Please enter a name for your cloned voice.', {
      statusCode: 400,
      code: 'INVALID_VOICE_NAME',
      retryable: false,
    });
  }

  const sourceData = validateCloneWavBuffer(sourceAudioBase64, 'Reference voice');
  const consentData = validateCloneWavBuffer(consentAudioBase64, 'Consent');

  const trimmedKey = String(apiKey || '').trim();
  if (!client && !trimmedKey) {
    throw new TtsServiceError(
      'Server is missing GEMINI_API_KEY. Add GEMINI_API_KEY to your .env file on the server.',
      { statusCode: 503, code: 'MISSING_API_KEY', retryable: true }
    );
  }

  const ai = client || createGeminiClient(trimmedKey);
  try {
    const voice = await ai.voices.create({
      store: Boolean(store),
      voice: {
        type: 'replicated',
        model: DEFAULT_MODEL,
        display_name: cleanName.slice(0, 64),
        language_code: languageCode,
        replicated: {
          source_audio: {
            mime_type: 'audio/wav',
            data: sourceData,
          },
          consent_audio: {
            mime_type: 'audio/wav',
            data: consentData,
          },
        },
      },
    });
    return formatVoiceOutput(voice, cleanName);
  } catch (err) {
    throw mapVoiceApiError(err, 'Voice cloning');
  }
}

/**
 * Design a custom voice from a natural-language description via Gemini Voices API.
 *
 * @param {{
 *   displayName: string,
 *   description: string,
 *   baseVoice?: string,
 *   languageCode?: string,
 *   apiKey?: string,
 *   client?: { voices: { create: Function } }
 * }} params
 */
async function createPromptedVoice({
  displayName,
  description,
  baseVoice,
  languageCode = 'ml-IN',
  apiKey = process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY || '',
  client,
}) {
  const cleanName = String(displayName || '').trim();
  const cleanPrompt = String(description || '').trim();
  if (!cleanName || !cleanPrompt) {
    throw new TtsServiceError(
      'Both a voice name and a natural-language voice description are required.',
      { statusCode: 400, code: 'INVALID_VOICE_PROMPT', retryable: false }
    );
  }

  const trimmedKey = String(apiKey || '').trim();
  if (!client && !trimmedKey) {
    throw new TtsServiceError(
      'Server is missing GEMINI_API_KEY. Add GEMINI_API_KEY to your .env file on the server.',
      { statusCode: 503, code: 'MISSING_API_KEY', retryable: true }
    );
  }

  const ai = client || createGeminiClient(trimmedKey);
  try {
    const prompted = { input: cleanPrompt };
    if (baseVoice && isValidVoiceId(baseVoice)) {
      prompted.base_voice = baseVoice;
    }
    const voice = await ai.voices.create({
      store: true,
      voice: {
        type: 'prompted',
        model: DEFAULT_MODEL,
        display_name: cleanName.slice(0, 64),
        description: cleanPrompt.slice(0, 240),
        language_code: languageCode,
        prompted,
      },
    });
    return formatVoiceOutput(voice, cleanName);
  } catch (err) {
    throw mapVoiceApiError(err, 'Custom voice design');
  }
}

/**
 * List stored custom voices owned by the current Gemini API project.
 *
 * @param {{ apiKey?: string, client?: { voices: { list: Function } } }} [params]
 */
async function listCustomVoices({
  apiKey = process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY || '',
  client,
} = {}) {
  const trimmedKey = String(apiKey || '').trim();
  if (!client && !trimmedKey) {
    return [];
  }
  const ai = client || createGeminiClient(trimmedKey);
  try {
    const res = await ai.voices.list();
    const list = Array.isArray(res?.voices) ? res.voices : [];
    return list
      .filter((v) => v && v.type !== 'prebuilt' && (v.id || v.key))
      .map((v) => formatVoiceOutput(v));
  } catch {
    return [];
  }
}

/**
 * Delete a stored custom voice by ID (`voice_...`).
 *
 * @param {{ voiceId: string, apiKey?: string, client?: { voices: { delete: Function } } }} params
 */
async function deleteCustomVoice({
  voiceId,
  apiKey = process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY || '',
  client,
}) {
  if (!isCustomVoiceId(voiceId) || voiceId.startsWith('voicekey_')) {
    throw new TtsServiceError(
      'Only stored project voices (voice_...) can be deleted from the server.',
      { statusCode: 400, code: 'INVALID_VOICE_ID', retryable: false }
    );
  }
  const trimmedKey = String(apiKey || '').trim();
  if (!client && !trimmedKey) {
    throw new TtsServiceError(
      'Server is missing GEMINI_API_KEY.',
      { statusCode: 503, code: 'MISSING_API_KEY', retryable: true }
    );
  }
  const ai = client || createGeminiClient(trimmedKey);
  try {
    await ai.voices.delete(voiceId);
    return { deleted: true, voiceId };
  } catch (err) {
    throw mapVoiceApiError(err, 'Delete custom voice');
  }
}

function mapVoiceApiError(err, actionLabel) {
  if (err instanceof TtsServiceError) return err;
  const base = mapGeminiError(err);
  const raw = String(err?.message || '');
  if (/consent/i.test(raw)) {
    return new TtsServiceError(
      'Voice consent check failed: make sure the consent clip clearly speaks the exact consent statement in the same voice as the reference sample.',
      { statusCode: 400, code: 'CONSENT_VERIFICATION_FAILED', retryable: true }
    );
  }
  if (/permission|not enabled|allowlist|unsupported|FAILED_PRECONDITION/i.test(raw)) {
    return new TtsServiceError(
      `${actionLabel} is not enabled on this Gemini API key/project tier yet (${base.message}). You can still try "Design Custom Voice" or prebuilt voices.`,
      { statusCode: 403, code: 'VOICE_FEATURE_UNAVAILABLE', retryable: false }
    );
  }
  return base;
}

/**
 * Translate raw SDK / HTTP errors into safe, actionable errors for the client.
 *
 * @param {any} err
 * @returns {TtsServiceError}
 */
function mapGeminiError(err) {
  if (err instanceof TtsServiceError) {
    return err;
  }
  if (err instanceof ScriptValidationError) {
    return err;
  }

  const status = Number(err?.status || err?.statusCode || 0);
  const rawMessage = String(err?.message || 'Voice synthesis failed.');
  const safeMessage = rawMessage.replace(/AIza[0-9A-Za-z_-]{20,}/g, '[REDACTED]');

  if (
    status === 401 ||
    status === 403 ||
    /API_KEY_INVALID|permission denied/i.test(safeMessage)
  ) {
    return new TtsServiceError(
      'Server GEMINI_API_KEY was rejected by Google AI. Verify the key in your server .env file.',
      { statusCode: 401, code: 'AUTH_ERROR', retryable: false }
    );
  }

  if (isQuotaError(err)) {
    return new TtsServiceError(
      'Gemini TTS rate limit or free daily quota reached. Wait a moment to retry, or switch to Gemini 3.8 Flash-Lite TTS.',
      { statusCode: 429, code: 'RATE_LIMITED', retryable: true }
    );
  }

  if (status === 404 || /not found|not supported/i.test(safeMessage)) {
    return new TtsServiceError(
      `Selected TTS model is unavailable (${safeMessage}). Try switching the model and retrying.`,
      { statusCode: 502, code: 'MODEL_UNAVAILABLE', retryable: true }
    );
  }

  return new TtsServiceError(
    `Voice generation failed: ${safeMessage}`,
    { statusCode: 502, code: 'SYNTHESIS_FAILED', retryable: true }
  );
}

class TtsServiceError extends Error {
  constructor(
    message,
    { statusCode = 500, code = 'TTS_ERROR', retryable = true } = {}
  ) {
    super(message);
    this.name = 'TtsServiceError';
    this.statusCode = statusCode;
    this.code = code;
    this.retryable = retryable;
  }
}

module.exports = {
  DEFAULT_MODEL,
  FALLBACK_LITE_MODEL,
  DIRECTOR_MODEL,
  DEFAULT_VOICE,
  DEFAULT_VOICE_STYLE,
  DEFAULT_LANGUAGE,
  DEMO_CACHE_DIR,
  VOICE_DEMO_SCRIPT,
  ENGLISH_DEMO_SCRIPT,
  CONSENT_PHRASE_EN,
  AVAILABLE_VOICES,
  AVAILABLE_VOICE_STYLES,
  AVAILABLE_LANGUAGES,
  AVAILABLE_MODELS,
  isCustomVoiceId,
  createGeminiClient,
  buildTtsRequest,
  extractAudioChunks,
  synthesizeVoiceOver,
  suggestActingCues,
  generateVoiceDemo,
  createClonedVoice,
  createPromptedVoice,
  listCustomVoices,
  deleteCustomVoice,
  clearAudioCache,
  mapGeminiError,
  TtsServiceError,
};
