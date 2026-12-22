const DEFAULT_SCRIPT =
  '[softly, nostalgic] എല്ലാവരും ചിരിച്ചു... പക്ഷേ റഷീദ് ചിരിച്ചില്ല.';

const ACCEPTANCE_TEST_SCRIPT =
  '[cheerful] അവൻ വാതിൽ തുറന്നു. [hesitant, softly] അകത്ത് ആരെങ്കിലും ഉണ്ടോ?';

const STORY_ARC_SAMPLE_SCRIPT =
  '[warm, reflective] ആ പഴയ ബസ് സ്റ്റോപ്പിൽ അവൻ വീണ്ടും വന്നു. [suspense, quieter] മഴ പെയ്യുന്നുണ്ടായിരുന്നു... പക്ഷേ ആരും കണ്ടില്ല. [softly, bittersweet] ചില ഓർമ്മകൾ അങ്ങനെയാണ് — തിരിച്ചു വരാറില്ല, എന്നാലും വിട്ടുപോവുകയുമില്ല.';

const ENGLISH_SAMPLE_SCRIPT =
  "[softly, nostalgic] Everyone laughed... [pause] but Rasheed didn't.";

const DEFAULT_LANGUAGE = 'auto';

const AVAILABLE_LANGUAGES = [
  {
    id: 'auto',
    label: 'Auto-detect (Malayalam / English)',
    code: 'auto',
  },
  {
    id: 'ml-IN',
    label: 'Malayalam (Kerala · ml-IN)',
    code: 'ml-IN',
  },
  {
    id: 'en-IN',
    label: 'English (India · en-IN)',
    code: 'en-IN',
  },
  {
    id: 'en-US',
    label: 'English (US · en-US)',
    code: 'en-US',
  },
  {
    id: 'en-GB',
    label: 'English (UK · en-GB)',
    code: 'en-GB',
  },
];

const LANGUAGE_MAP = new Map(AVAILABLE_LANGUAGES.map((l) => [l.id, l]));
const MALAYALAM_CHAR_REGEX = /[\u0D00-\u0D7F]/;

const DEFAULT_VOICE_STYLE = 'calm';

const AVAILABLE_VOICE_STYLES = [
  {
    id: 'calm',
    label: 'Calm Narration (Default)',
    description:
      'Warm, unhurried, intimate delivery like sharing a quiet memory with a friend.',
    distance:
      'Intimate close-mic narration, as if telling a close friend about a moment you still remember.',
    direction:
      'Warm, calm, unhurried storytelling delivery. Gentle pacing, soft warmth, steady studio presence, subtle grounded emotion.',
    wordsPerSecond: 1.9,
  },
  {
    id: 'emotional',
    label: 'Emotional Narration',
    description:
      'Tender, heartfelt, vulnerable tone with subtle breath pauses and aching warmth.',
    distance:
      'Close, personal, unguarded narration speaking straight from the heart.',
    direction:
      'Deeply emotional, tender, heartfelt storytelling. Let subtle vulnerability and longing come through naturally with unhurried breath pauses, soft sentence endings, and grounded sincerity—never melodramatic.',
    wordsPerSecond: 1.75,
  },
  {
    id: 'inspirational',
    label: 'Inspirational',
    description:
      'Uplifting, hopeful, steady conviction that builds motivation and clarity.',
    distance:
      'Encouraging, direct mentor-like presence speaking clearly to the listener.',
    direction:
      'Uplifting, inspiring, hopeful narration with steady warmth and rising inner conviction. Emphasize turning points clearly, keep the cadence purposeful and encouraging.',
    wordsPerSecond: 2.15,
  },
  {
    id: 'goosebump',
    label: 'Goosebump / Dramatic',
    description:
      'Spine-tingling, cinematic build-up with hushed tension and dramatic reveal pauses.',
    distance:
      'Cinematic narrator commanding tension in a dark theater.',
    direction:
      'Cinematic, intense, goosebump-inducing storytelling. Build quiet suspense with rich vocal weight, deliberate pauses before key reveals, and controlled dramatic resonance.',
    wordsPerSecond: 1.85,
  },
  {
    id: 'speech',
    label: 'Speech / Orator',
    description:
      'Commanding, resonant public-speaking delivery with bold projection and crisp cadence.',
    distance:
      'Public stage address projecting confidently to an engaged audience.',
    direction:
      'Powerful, commanding stage-speech delivery. Crisp articulation, confident projection, rhythmic emphasis, and purposeful rhetorical pauses.',
    wordsPerSecond: 2.2,
  },
  {
    id: 'conversational',
    label: 'Conversational Reel',
    description:
      'Natural, friendly everyday Kerala Malayalam tone for casual story reels.',
    distance:
      'Casual creator talking naturally to a friend over tea.',
    direction:
      'Natural, lively, everyday conversational Kerala Malayalam delivery with authentic colloquial flow.',
    wordsPerSecond: 2.35,
  },
  {
    id: 'poetic',
    label: 'Poetic / Nostalgic',
    description:
      'Soft, lyrical, rainy-evening monologue cadence for memories and reflective reels.',
    distance:
      'Intimate, reflective inner-monologue proximity, unhurried and atmospheric.',
    direction:
      'Lyrical, unhurried, poetic Malayalam monologue delivery like reading a cherished memory on a quiet rainy evening. Soft rhythmic phrasing, gentle warmth, and lingering pauses.',
    wordsPerSecond: 1.7,
  },
  {
    id: 'suspense',
    label: 'Mystery / Suspense',
    description:
      'Low, hushed, eerie late-night pacing with tense pauses for thriller reels.',
    distance:
      'Near-mic conspiratorial whisper-adjacent storytelling in a quiet room.',
    direction:
      'Hushed, eerie, late-night mystery narration. Speak closer to the mic with restrained low-pitched tension, deliberate uneasy pauses, and a lingering sense of intrigue.',
    wordsPerSecond: 1.8,
  },
  {
    id: 'witty',
    label: 'Witty / Sarcastic',
    description:
      'Crisp, expressive, dry-humor Kerala commentary for playful or sarcastic reels.',
    distance:
      'Sharp creator commentary speaking directly to camera with a knowing smirk.',
    direction:
      'Crisp, expressive, witty colloquial Kerala Malayalam commentary with subtle dry sarcasm, clever comic timing, and steady radio-ready vocal energy.',
    wordsPerSecond: 2.4,
  },
  {
    id: 'punchy',
    label: 'Fast Hook / Punchy',
    description:
      'High-energy, crisp, upbeat pacing built for 3-second reel hooks and fast explainers.',
    distance:
      'Front-row direct-to-camera reel energy designed to stop scrolling immediately.',
    direction:
      'Fast, punchy, high-energy Kerala Malayalam hook delivery. Crisp articulation, upbeat momentum, and strong presence that cuts cleanly over background music.',
    wordsPerSecond: 2.65,
  },
  {
    id: 'survival',
    label: 'Survival Thriller / Diary',
    description:
      'Raw, close-mic lone-survivor monologue with trembling whispers, heavy breaths, panic peaks, and exhausted pauses.',
    distance:
      'Ultra close-mic audio-diary confession, like a lone survivor whispering their final recording into a handheld mic.',
    direction:
      'Gritty, weathered, deeply vulnerable survival-thriller storytelling in natural Kerala Malayalam. Start quiet and ominous, weave in heavy breaths, trembling whispers, and tense pauses before reveals, let brief panic spikes crack with urgency, then fall back to weary, somber resignation.',
    wordsPerSecond: 1.8,
  },
  {
    id: 'comedy',
    label: 'Comedic / Kochi Roast',
    description:
      'Fast-talking, cheeky Central Kerala buddy comedy with bright energy, micro-pauses before punchlines, and playful character shifts.',
    distance:
      'Close friend roasting people over tea in Kochi — energetic, quick-witted, and talking right to camera.',
    direction:
      'High-energy, bright, sarcastic colloquial Central Kerala Malayalam comedy reel narration. Keep the cadence snappy and bouncy with subtle vocal smiles, crisp micro-pauses right before punchlines, and playful pitch shifts for quick character impressions.',
    wordsPerSecond: 2.6,
  },
  {
    id: 'documentary',
    label: 'True-Fact / Mini-Doc',
    description:
      'Crisp, curiosity-driven mini-movie explainer pacing for true facts, history, and 3D story shorts.',
    distance:
      'Focused documentary narrator guiding the viewer through a surprising true story.',
    direction:
      'Crisp, intriguing, well-paced documentary storytelling in natural Kerala Malayalam. Lead with curiosity, articulate key facts and numbers clearly, place clean brief beats before twists, and keep authority warm and accessible.',
    wordsPerSecond: 2.25,
  },
  {
    id: 'viral-hook',
    label: 'Viral High-Energy Story',
    description:
      'Fast, brighter, scroll-stopping pacing with tight pauses built to make mystery & drama reels instantly gripping.',
    distance:
      'Energetic creator leaning into the mic, hooking the listener on the very first word.',
    direction:
      'Fast, bright, attractive, high-engagement storytelling in natural Kerala Malayalam. Use an energetic slightly lifted pitch, crisp articulation, tight punchy pauses before reveals, and lively momentum that holds attention from the first second to the final twist.',
    wordsPerSecond: 2.75,
  },
];

const VOICE_STYLE_MAP = new Map(AVAILABLE_VOICE_STYLES.map((s) => [s.id, s]));

// Momentary timing/vocal tags supported natively by Gemini 3.8 TTS (<tag>)
// without replacing the active acting cue for the segment.
const INLINE_VOCAL_TAGS = new Map([
  ['pause', '<short pause>'],
  ['beat', '<short pause>'],
  ['short pause', '<short pause>'],
  ['long pause', '<long pause>'],
  ['sigh', '<sigh>'],
  ['breath', '<breath>'],
  ['breathe', '<breath>'],
  ['chuckle', '<chuckle>'],
  ['laugh', '<laugh>'],
]);

const NARRATOR_ANCHOR =
  'Narrator with natural colloquial Kerala Malayalam pronunciation. Keep the exact same speaker voice and consistent mic presence throughout.';

/**
 * Resolve the target synthesis language ('ml-IN' or an English locale) from
 * an explicit selection or auto-detection on the spoken script text.
 *
 * @param {string | undefined} languageId
 * @param {string} [text]
 * @returns {{ id: string, code: string, label: string, isEnglish: boolean }}
 */
function resolveLanguage(languageId = DEFAULT_LANGUAGE, text = '') {
  const chosen = LANGUAGE_MAP.get(languageId);
  if (chosen && chosen.id !== 'auto') {
    return {
      ...chosen,
      isEnglish: chosen.code.startsWith('en-'),
    };
  }

  const hasMalayalam = MALAYALAM_CHAR_REGEX.test(text);
  if (hasMalayalam || !text.trim()) {
    const ml = LANGUAGE_MAP.get('ml-IN');
    return { ...ml, isEnglish: false };
  }

  const en = LANGUAGE_MAP.get('en-US');
  return { ...en, isEnglish: true };
}

/**
 * Build the narrator identity anchor matching the resolved language.
 *
 * @param {{ code: string, label: string, isEnglish: boolean }} lang
 * @returns {string}
 */
function buildNarratorAnchor(lang) {
  if (!lang.isEnglish) {
    return NARRATOR_ANCHOR;
  }
  const accentHint =
    lang.code === 'en-IN'
      ? 'natural warm Indian English pronunciation'
      : lang.code === 'en-GB'
        ? 'natural British English pronunciation'
        : 'natural conversational American English pronunciation';
  return `Narrator with ${accentHint}. Keep the exact same speaker voice and consistent mic presence throughout.`;
}

/**
 * Resolve a voice style preset by id, falling back to calm narration.
 *
 * @param {string | undefined} styleId
 */
function getVoiceStyle(styleId) {
  return VOICE_STYLE_MAP.get(styleId) || VOICE_STYLE_MAP.get(DEFAULT_VOICE_STYLE);
}

/**
 * Parse a script containing optional free-form [acting cues] and momentary
 * vocal/pause cues ([pause], [beat], [long pause], [sigh], [breath], [chuckle])
 * into sequential spoken segments.
 *
 * @param {string} rawScript
 * @param {{ language?: string, voiceStyle?: string }} [options]
 * @returns {{
 *   segments: Array<{
 *     id: number,
 *     cue: string | null,
 *     text: string,
 *     ttsText: string,
 *     arcRole: 'single' | 'setup' | 'turn' | 'closing',
 *     estimatedSeconds: number
 *   }>,
 *   spokenText: string,
 *   hasCues: boolean,
 *   estimatedTotalSeconds: number,
 *   language: { id: string, code: string, label: string, isEnglish: boolean }
 * }}
 */
function parseScript(rawScript, options = {}) {
  if (typeof rawScript !== 'string') {
    throw new ScriptValidationError('Script must be a text string.');
  }

  const normalized = rawScript.replace(/\r\n/g, '\n').trim();
  if (!normalized) {
    throw new ScriptValidationError(
      'Please paste or type a Malayalam script before generating voice.'
    );
  }

  const tokenRegex = /\[([^\[\]]*)\]/g;
  const rawSegments = [];
  let activeCue = null;
  let lastIndex = 0;
  let pendingVocalTags = [];
  let match;

  while ((match = tokenRegex.exec(normalized)) !== null) {
    const chunk = normalized.slice(lastIndex, match.index);
    const rawCue = match[1].replace(/\s+/g, ' ').trim();
    const inlineTag = INLINE_VOCAL_TAGS.get(rawCue.toLowerCase());

    const cleanedChunk = cleanSpokenChunk(chunk);
    if (cleanedChunk) {
      pushSegmentChunk(rawSegments, activeCue, cleanedChunk, pendingVocalTags);
      pendingVocalTags = [];
    }

    if (inlineTag) {
      const lastSeg = rawSegments[rawSegments.length - 1];
      if (lastSeg && lastSeg.cue === activeCue) {
        lastSeg.ttsParts.push(inlineTag);
        lastSeg.hasTrailingVocalTag = true;
      } else {
        pendingVocalTags.push(inlineTag);
      }
    } else if (rawCue) {
      const chunkBetweenCues = normalized.slice(lastIndex, match.index).trim();
      if (
        activeCue &&
        !chunkBetweenCues &&
        (rawSegments.length === 0 ||
          (lastIndex > 0 && normalized[lastIndex - 1] === ']'))
      ) {
        activeCue = `${activeCue}, ${rawCue}`;
      } else {
        activeCue = rawCue;
      }
    }

    lastIndex = tokenRegex.lastIndex;
  }

  const trailingChunk = normalized.slice(lastIndex);
  const cleanedTrailing = cleanSpokenChunk(trailingChunk);
  if (cleanedTrailing) {
    pushSegmentChunk(rawSegments, activeCue, cleanedTrailing, pendingVocalTags);
    pendingVocalTags = [];
  }

  if (rawSegments.length === 0) {
    throw new ScriptValidationError(
      'No spoken Malayalam words found. Acting cues in [square brackets] are silent directions — add spoken text after your cue.'
    );
  }

  const total = rawSegments.length;
  const segments = rawSegments.map((seg, index) => {
    const text = seg.textParts.join(' ').trim();
    const ttsText = seg.ttsParts.join(' ').trim();

    let arcRole = 'single';
    if (total > 1) {
      if (index === 0) arcRole = 'setup';
      else if (index === total - 1) arcRole = 'closing';
      else arcRole = 'turn';
    }

    return {
      id: index + 1,
      cue: seg.cue,
      text,
      ttsText,
      arcRole,
      estimatedSeconds: estimateSegmentSeconds(text, options.voiceStyle),
    };
  });

  const spokenText = segments.map((s) => s.text).join(' ');
  const hasCues = segments.some((s) => Boolean(s.cue));
  const estimatedTotalSeconds = Number(
    segments.reduce((sum, s) => sum + s.estimatedSeconds, 0).toFixed(1)
  );
  const language = resolveLanguage(options.language, spokenText);

  return {
    segments,
    spokenText,
    hasCues,
    estimatedTotalSeconds,
    language,
  };
}

function pushSegmentChunk(list, cue, text, prefixTags) {
  const prev = list[list.length - 1];
  if (prev && prev.cue === cue && prev.hasTrailingVocalTag) {
    prev.textParts.push(text);
    prev.ttsParts.push(...prefixTags, text);
    prev.hasTrailingVocalTag = false;
    return;
  }

  list.push({
    cue,
    textParts: [text],
    ttsParts: [...prefixTags, text],
    hasTrailingVocalTag: false,
  });
}

/**
 * Estimate spoken duration in seconds for a Malayalam segment based on word
 * count and punctuation pauses.
 *
 * @param {string} text
 * @param {string} [voiceStyle]
 * @returns {number}
 */
function estimateSegmentSeconds(text, voiceStyle = DEFAULT_VOICE_STYLE) {
  const style = getVoiceStyle(voiceStyle);
  const words = text.trim().split(/\s+/).filter(Boolean).length;
  const ellipsisCount = (text.match(/\.\.\.|…/g) || []).length;
  const sentenceBreaks = (text.match(/[?.!—]/g) || []).length;
  const base = words / (style.wordsPerSecond || 2.0);
  const pauses = ellipsisCount * 0.55 + sentenceBreaks * 0.25;
  return Number(Math.max(0.8, base + pauses).toFixed(1));
}

/**
 * Trim whitespace introduced around bracket boundaries while preserving
 * internal Malayalam wording, names, punctuation, and line breaks.
 *
 * @param {string} chunk
 * @returns {string}
 */
function cleanSpokenChunk(chunk) {
  return chunk
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => line.length > 0)
    .join('\n');
}

/**
 * Build a narratology-grounded, expressive speech_metadata style string for
 * a segment, incorporating Genette's narrative distance and arc-beat position.
 *
 * @param {string | null} cue
 * @param {string} text
 * @param {{
 *   narratorStyle?: string,
 *   voiceStyle?: string,
 *   segmentIndex?: number,
 *   totalSegments?: number
 * }} [options]
 * @returns {string}
 */
function buildSegmentStyle(cue, text, options = {}) {
  const lang = options.resolvedLanguage || resolveLanguage(options.language, text);
  const anchor = options.narratorStyle || buildNarratorAnchor(lang);
  const stylePreset = getVoiceStyle(options.voiceStyle);
  const hasEllipsis = text.includes('...') || text.includes('…');
  const hasQuestion = text.includes('?');
  const segmentIndex = Number.isInteger(options.segmentIndex) ? options.segmentIndex : 0;
  const totalSegments = Number.isInteger(options.totalSegments) ? options.totalSegments : 1;

  const styleDirection = lang.isEnglish
    ? stylePreset.direction.replace(
        /(?:(?:natural|colloquial)\s+)?(?:Central\s+)?Kerala Malayalam/gi,
        'storytelling English'
      )
    : stylePreset.direction;

  const notes = [
    anchor,
    `Narrative distance: ${stylePreset.distance}`,
    `Base style (${stylePreset.label}): ${styleDirection}`,
  ];

  if (totalSegments > 1) {
    if (segmentIndex === 0) {
      notes.push(
        'Opening beat: establish presence immediately so the listener leans in.'
      );
    } else if (segmentIndex === totalSegments - 1) {
      notes.push(
        'Closing beat: let the final phrase settle naturally with lingering resonance—do not rush or drop off.'
      );
    } else {
      notes.push(
        'Mid-story beat: pivot smoothly into the emotional shift while keeping the exact same narrator voice.'
      );
    }
  }

  if (cue) {
    notes.push(
      `Acting direction for this segment: ${cue}. Keep the emotion grounded and authentic to the base narrator.`
    );
  }

  if (hasEllipsis) {
    notes.push(
      'Pause naturally for a beat at the ellipsis and let any emotional shift after it land quietly.'
    );
  }

  if (hasQuestion) {
    notes.push(
      lang.isEnglish
        ? 'Let the question inflection rise gently and naturally.'
        : 'Let the question inflection rise gently and naturally in colloquial Malayalam.'
    );
  }

  notes.push(
    lang.isEnglish
      ? 'Pronounce all words and names naturally and accurately. Speak ONLY the exact text provided, with zero extra words or commentary.'
      : 'Pronounce all Malayalam words and names naturally and accurately. Speak ONLY the exact text provided, with zero extra words or commentary.'
  );

  return notes.join(' ');
}

class ScriptValidationError extends Error {
  constructor(message) {
    super(message);
    this.name = 'ScriptValidationError';
    this.statusCode = 400;
    this.code = 'INVALID_SCRIPT';
  }
}

module.exports = {
  DEFAULT_SCRIPT,
  ACCEPTANCE_TEST_SCRIPT,
  STORY_ARC_SAMPLE_SCRIPT,
  ENGLISH_SAMPLE_SCRIPT,
  DEFAULT_LANGUAGE,
  AVAILABLE_LANGUAGES,
  DEFAULT_VOICE_STYLE,
  AVAILABLE_VOICE_STYLES,
  INLINE_VOCAL_TAGS,
  NARRATOR_ANCHOR,
  resolveLanguage,
  buildNarratorAnchor,
  getVoiceStyle,
  parseScript,
  estimateSegmentSeconds,
  buildSegmentStyle,
  ScriptValidationError,
};
