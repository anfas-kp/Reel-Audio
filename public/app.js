const DEFAULT_SCRIPT =
  '[softly, nostalgic] എല്ലാവരും ചിരിച്ചു... പക്ഷേ റഷീദ് ചിരിച്ചില്ല.';
const ACCEPTANCE_SCRIPT =
  '[cheerful] അവൻ വാതിൽ തുറന്നു. [hesitant, softly] അകത്ത് ആരെങ്കിലും ഉണ്ടോ?';
const STORY_ARC_SCRIPT =
  '[warm, reflective] ആ പഴയ ബസ് സ്റ്റോപ്പിൽ അവൻ വീണ്ടും വന്നു. [suspense, quieter] മഴ പെയ്യുന്നുണ്ടായിരുന്നു... പക്ഷേ ആരും കണ്ടില്ല. [softly, bittersweet] ചില ഓർമ്മകൾ അങ്ങനെയാണ് — തിരിച്ചു വരാറില്ല, എന്നാലും വിട്ടുപോവുകയുമില്ല.';
const ENGLISH_SCRIPT =
  "[softly, nostalgic] Everyone laughed... [pause] but Rasheed didn't.";

const VOICE_STYLE_META = {
  calm: {
    label: 'Calm Narration',
    wps: 1.9,
    description:
      'Warm, unhurried, intimate delivery like sharing a quiet memory with a friend.',
  },
  emotional: {
    label: 'Emotional Narration',
    wps: 1.75,
    description:
      'Tender, heartfelt, vulnerable tone with subtle breath pauses and aching warmth.',
  },
  inspirational: {
    label: 'Inspirational',
    wps: 2.15,
    description:
      'Uplifting, hopeful, steady conviction that builds motivation and clarity.',
  },
  goosebump: {
    label: 'Goosebump / Dramatic',
    wps: 1.85,
    description:
      'Spine-tingling, cinematic build-up with hushed tension and dramatic reveal pauses.',
  },
  speech: {
    label: 'Speech / Orator',
    wps: 2.2,
    description:
      'Commanding, resonant public-speaking delivery with bold projection and crisp cadence.',
  },
  conversational: {
    label: 'Conversational Reel',
    wps: 2.35,
    description:
      'Natural, friendly everyday Kerala Malayalam tone for casual story reels.',
  },
  poetic: {
    label: 'Poetic / Nostalgic',
    wps: 1.7,
    description:
      'Soft, lyrical, rainy-evening monologue cadence for memories and reflective reels.',
  },
  suspense: {
    label: 'Mystery / Suspense',
    wps: 1.8,
    description:
      'Low, hushed, eerie late-night pacing with tense pauses for thriller reels.',
  },
  witty: {
    label: 'Witty / Sarcastic',
    wps: 2.4,
    description:
      'Crisp, expressive, dry-humor Kerala commentary for playful or sarcastic reels.',
  },
  punchy: {
    label: 'Fast Hook / Punchy',
    wps: 2.65,
    description:
      'High-energy, crisp, upbeat pacing built for 3-second reel hooks and fast explainers.',
  },
};

const INLINE_VOCAL_TAGS = new Set([
  'pause',
  'beat',
  'short pause',
  'long pause',
  'sigh',
  'breath',
  'breathe',
  'chuckle',
  'laugh',
]);

const ARC_LABELS = {
  single: 'Single beat',
  setup: 'Setup beat',
  turn: 'Turn beat',
  closing: 'Closing beat',
};

const DEFAULT_VOICES = [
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

const scriptInput = document.getElementById('script-input');
const parsedSegmentsEl = document.getElementById('parsed-segments');
const segmentCountEl = document.getElementById('segment-count');
const styleSelect = document.getElementById('style-select');
const styleHint = document.getElementById('style-hint');
const languageSelect = document.getElementById('language-select');
const voiceSelect = document.getElementById('voice-select');
const modelSelect = document.getElementById('model-select');
const toggleVoiceListBtn = document.getElementById('toggle-voice-list-btn');
const voiceListDrawer = document.getElementById('voice-list-drawer');
const voiceListEl = document.getElementById('voice-list');
const activeVoiceNameEl = document.getElementById('active-voice-name');
const activeVoiceDescEl = document.getElementById('active-voice-desc');
const activeVoiceDemoBtn = document.getElementById('active-voice-demo-btn');
const demoErrorBox = document.getElementById('demo-error-box');
const demoErrorMsg = document.getElementById('demo-error-msg');
const demoRetryBtn = document.getElementById('demo-retry-btn');
const demoAudioEl = document.getElementById('demo-audio-element');
const polishToggle = document.getElementById('polish-toggle');
const autoDirectBtn = document.getElementById('auto-direct-btn');
const generateBtn = document.getElementById('generate-btn');
const generateBtnLabel = document.getElementById('generate-btn-label');
const progressBox = document.getElementById('progress-box');
const progressStage = document.getElementById('progress-stage');
const progressPercent = document.getElementById('progress-percent');
const progressFill = document.getElementById('progress-fill');
const errorBox = document.getElementById('error-box');
const errorMessage = document.getElementById('error-message');
const retryBtn = document.getElementById('retry-btn');
const serverStatusEl = document.getElementById('server-status');

const playerPanel = document.getElementById('player-panel');
const playerMeta = document.getElementById('player-meta');
const durationBadge = document.getElementById('duration-badge');
const waveformBarsEl = document.getElementById('waveform-bars');
const currentTimeEl = document.getElementById('current-time');
const totalTimeEl = document.getElementById('total-time');
const seekSlider = document.getElementById('seek-slider');
const playPauseBtn = document.getElementById('play-pause-btn');
const replayBtn = document.getElementById('replay-btn');
const downloadBtn = document.getElementById('download-btn');
const takesHistoryEl = document.getElementById('takes-history');
const takesListEl = document.getElementById('takes-list');
const audioEl = document.getElementById('audio-element');

let currentTake = null;
const takeHistory = [];
let progressTimer = null;
const CUSTOM_VOICES_STORAGE_KEY = 'kathavoice_custom_voices_v1';
let customVoices = loadLocalCustomVoices();
let availableVoices = mergeVoices(customVoices, DEFAULT_VOICES);
const demoUrlCache = new Map();
let activeDemoVoice = null;
let loadingDemoVoice = null;
let lastFailedDemoVoice = null;

function loadLocalCustomVoices() {
  try {
    const raw = localStorage.getItem(CUSTOM_VOICES_STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveLocalCustomVoices(list) {
  try {
    localStorage.setItem(CUSTOM_VOICES_STORAGE_KEY, JSON.stringify(list));
  } catch {
    // Ignore storage quota errors
  }
}

function mergeVoices(customList, prebuiltList) {
  const customFormatted = (customList || []).map((c) => ({
    id: c.id,
    label: `${c.displayName} (Custom)`,
    description: c.description || 'Your custom cloned/designed voice',
    isCustom: true,
    stored: Boolean(c.stored),
    type: c.type || 'replicated',
    expireTime: c.expireTime || null,
  }));
  return [...customFormatted, ...prebuiltList];
}

function estimateSeconds(text, styleId) {
  const wps = VOICE_STYLE_META[styleId]?.wps || 2.0;
  const words = text.trim().split(/\s+/).filter(Boolean).length;
  const ellipsisCount = (text.match(/\.\.\.|…/g) || []).length;
  const breaks = (text.match(/[?.!—]/g) || []).length;
  return Number(Math.max(0.8, words / wps + ellipsisCount * 0.55 + breaks * 0.25).toFixed(1));
}

function parseScriptPreview(raw) {
  const normalized = (raw || '').replace(/\r\n/g, '\n').trim();
  if (!normalized) {
    return { segments: [], error: 'Add Malayalam lines to preview beats.' };
  }

  const tokenRegex = /\[([^\[\]]*)\]/g;
  const rawSegments = [];
  let activeCue = null;
  let lastIndex = 0;
  let match;

  while ((match = tokenRegex.exec(normalized)) !== null) {
    const chunk = normalized.slice(lastIndex, match.index);
    const cleaned = chunk
      .split('\n')
      .map((l) => l.trim())
      .filter(Boolean)
      .join('\n');

    const rawCue = match[1].replace(/\s+/g, ' ').trim();
    const isVocalTag = INLINE_VOCAL_TAGS.has(rawCue.toLowerCase());

    if (cleaned) {
      const prev = rawSegments[rawSegments.length - 1];
      if (prev && prev.cue === activeCue && prev.mergeNext) {
        prev.text = `${prev.text} ${cleaned}`.trim();
        prev.mergeNext = false;
      } else {
        rawSegments.push({ cue: activeCue, text: cleaned, mergeNext: false });
      }
    }

    if (isVocalTag) {
      const prev = rawSegments[rawSegments.length - 1];
      if (prev && prev.cue === activeCue) {
        prev.text = `${prev.text} [${rawCue}]`;
        prev.mergeNext = true;
      }
    } else if (rawCue) {
      const between = normalized.slice(lastIndex, match.index).trim();
      if (
        activeCue &&
        !between &&
        (rawSegments.length === 0 || (lastIndex > 0 && normalized[lastIndex - 1] === ']'))
      ) {
        activeCue = `${activeCue}, ${rawCue}`;
      } else {
        activeCue = rawCue;
      }
    }

    lastIndex = tokenRegex.lastIndex;
  }

  const trailing = normalized
    .slice(lastIndex)
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean)
    .join('\n');
  if (trailing) {
    const prev = rawSegments[rawSegments.length - 1];
    if (prev && prev.cue === activeCue && prev.mergeNext) {
      prev.text = `${prev.text} ${trailing}`.trim();
      prev.mergeNext = false;
    } else {
      rawSegments.push({ cue: activeCue, text: trailing, mergeNext: false });
    }
  }

  if (rawSegments.length === 0) {
    return {
      segments: [],
      error: 'Add spoken Malayalam words after your [acting cue].',
    };
  }

  const total = rawSegments.length;
  const segments = rawSegments.map((seg, idx) => {
    let arcRole = 'single';
    if (total > 1) {
      if (idx === 0) arcRole = 'setup';
      else if (idx === total - 1) arcRole = 'closing';
      else arcRole = 'turn';
    }
    return {
      cue: seg.cue,
      text: seg.text,
      arcRole,
      estSeconds: estimateSeconds(seg.text, styleSelect.value),
    };
  });

  const totalEst = Number(
    segments.reduce((acc, s) => acc + s.estSeconds, 0).toFixed(1)
  );
  return { segments, totalEst, error: null };
}

function resolvePreviewLanguage(text) {
  const chosen = languageSelect.value || 'auto';
  if (chosen !== 'auto') return chosen;
  return /[\u0D00-\u0D7F]/.test(text) || !text.trim() ? 'ml-IN' : 'en-US';
}

function renderParsedPreview() {
  const { segments, totalEst, error } = parseScriptPreview(scriptInput.value);
  parsedSegmentsEl.innerHTML = '';

  if (error) {
    segmentCountEl.textContent = '0 beats';
    const note = document.createElement('p');
    note.className = 'segment-empty-note';
    note.textContent = error;
    parsedSegmentsEl.appendChild(note);
    return;
  }

  const detectedLang = resolvePreviewLanguage(
    segments.map((s) => s.text).join(' ')
  );
  segmentCountEl.textContent = `${segments.length} ${
    segments.length === 1 ? 'beat' : 'beats'
  } · ~${totalEst}s · ${detectedLang}`;

  const styleLabel =
    VOICE_STYLE_META[styleSelect.value]?.label || 'Calm Narration';

  for (const seg of segments) {
    const card = document.createElement('div');
    card.className = `segment-item${seg.cue ? '' : ' untagged'}`;

    const metaRow = document.createElement('div');
    metaRow.className = 'segment-meta';

    const cueEl = document.createElement('div');
    cueEl.className = 'segment-cue';
    cueEl.textContent = seg.cue
      ? `Direction (silent): [${seg.cue}] · Base: ${styleLabel}`
      : `Direction: ${styleLabel} (default)`;

    const badgeEl = document.createElement('span');
    badgeEl.className = 'segment-badge';
    badgeEl.textContent = `${ARC_LABELS[seg.arcRole]} · ~${seg.estSeconds}s`;

    metaRow.appendChild(cueEl);
    metaRow.appendChild(badgeEl);

    const textEl = document.createElement('div');
    textEl.className = 'segment-text';
    textEl.textContent = seg.text;

    card.appendChild(metaRow);
    card.appendChild(textEl);
    parsedSegmentsEl.appendChild(card);
  }
}

function updateStyleHint() {
  const meta = VOICE_STYLE_META[styleSelect.value] || VOICE_STYLE_META.calm;
  styleHint.textContent = meta.description;
  renderParsedPreview();
}

function insertCueAtCursor(cueText) {
  const start = scriptInput.selectionStart ?? scriptInput.value.length;
  const end = scriptInput.selectionEnd ?? scriptInput.value.length;
  const before = scriptInput.value.slice(0, start);
  const after = scriptInput.value.slice(end);
  const needsLeadingSpace = before.length > 0 && !/\s$/.test(before);
  const needsTrailingSpace = after.length > 0 && !/^\s/.test(after);

  const insertion =
    (needsLeadingSpace ? ' ' : '') + cueText + (needsTrailingSpace ? ' ' : ' ');

  scriptInput.value = before + insertion + after;
  const nextCaret = before.length + insertion.length;
  scriptInput.focus();
  scriptInput.setSelectionRange(nextCaret, nextCaret);
  renderParsedPreview();
}

function formatTime(seconds) {
  if (!Number.isFinite(seconds) || seconds < 0) return '00:00';
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

function base64ToBlob(base64, mimeType) {
  const binary = atob(base64);
  const len = binary.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new Blob([bytes], { type: mimeType });
}

function buildWaveformFromWav(blob) {
  waveformBarsEl.innerHTML = '';
  const barCount = 42;

  blob
    .arrayBuffer()
    .then((buf) => {
      const view = new DataView(buf);
      const dataStart = buf.byteLength > 44 ? 44 : 0;
      const sampleCount = Math.floor((buf.byteLength - dataStart) / 2);
      const step = Math.max(1, Math.floor(sampleCount / barCount));

      for (let i = 0; i < barCount; i += 1) {
        let peak = 0;
        const base = dataStart + i * step * 2;
        const limit = Math.min(buf.byteLength - 2, base + step * 2);
        for (let offset = base; offset < limit; offset += 8) {
          const val = Math.abs(view.getInt16(offset, true)) / 32768;
          if (val > peak) peak = val;
        }
        const heightPct = Math.max(16, Math.min(100, Math.round(peak * 115)));
        const bar = document.createElement('span');
        bar.className = 'wave-bar';
        bar.style.height = `${heightPct}%`;
        waveformBarsEl.appendChild(bar);
      }
    })
    .catch(() => {
      for (let i = 0; i < barCount; i += 1) {
        const bar = document.createElement('span');
        bar.className = 'wave-bar';
        bar.style.height = '40%';
        waveformBarsEl.appendChild(bar);
      }
    });
}

function syncWaveformProgress(ratio) {
  const bars = waveformBarsEl.querySelectorAll('.wave-bar');
  const activeCount = Math.round(ratio * bars.length);
  bars.forEach((bar, index) => {
    bar.classList.toggle('played', index < activeCount);
  });
}

function activateTake(take, autoPlay = false) {
  currentTake = take;
  audioEl.src = take.url;
  audioEl.load();

  buildWaveformFromWav(take.blob);
  syncWaveformProgress(0);
  seekSlider.value = '0';
  currentTimeEl.textContent = '00:00';

  const durLabel = formatTime(take.durationSeconds || 0);
  totalTimeEl.textContent = durLabel;
  durationBadge.textContent = durLabel;

  const extras = [];
  if (take.polished) extras.push('Loudness polished');
  if (take.fallbackUsed) extras.push('Lite fallback');
  if (take.cached) extras.push('Cached');

  playerMeta.textContent = `${take.voiceName} · ${take.styleLabel} · ${
    take.language || 'ml-IN'
  } · ${take.sampleRate / 1000} kHz WAV · ${take.beatCount} ${
    take.beatCount === 1 ? 'beat' : 'beats'
  }${extras.length ? ` · ${extras.join(' · ')}` : ''}`;

  playerPanel.classList.remove('hidden');
  renderTakeHistory();

  if (autoPlay) {
    audioEl.play().catch(() => {});
  }
}

function renderTakeHistory() {
  if (takeHistory.length <= 1) {
    takesHistoryEl.classList.add('hidden');
    return;
  }
  takesHistoryEl.classList.remove('hidden');
  takesListEl.innerHTML = '';

  takeHistory.forEach((take, index) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `take-pill${currentTake && currentTake.id === take.id ? ' active' : ''}`;
    btn.textContent = `#${takeHistory.length - index} ${take.voiceName} · ${take.styleLabel} (${formatTime(
      take.durationSeconds
    )})`;
    btn.addEventListener('click', () => activateTake(take, true));
    takesListEl.appendChild(btn);
  });
}

function startProgressUI() {
  hideError();
  progressBox.classList.remove('hidden');
  generateBtn.disabled = true;
  generateBtnLabel.textContent = 'Generating voice…';

  const stages = [
    { pct: 18, text: 'Mapping narrative beats & acting cues…' },
    { pct: 46, text: 'Directing warm Kerala Malayalam narrator…' },
    { pct: 78, text: 'Synthesizing continuous audio take…' },
    { pct: 92, text: 'Mastering & encoding 24 kHz WAV…' },
  ];

  let idx = 0;
  const applyStage = (stage) => {
    progressStage.textContent = stage.text;
    progressPercent.textContent = `${stage.pct}%`;
    progressFill.style.width = `${stage.pct}%`;
  };

  applyStage(stages[0]);
  clearInterval(progressTimer);
  progressTimer = setInterval(() => {
    if (idx < stages.length - 1) {
      idx += 1;
      applyStage(stages[idx]);
    }
  }, 1100);
}

function stopProgressUI(success) {
  clearInterval(progressTimer);
  progressTimer = null;
  generateBtn.disabled = false;
  generateBtnLabel.textContent = 'Generate voice';

  if (success) {
    progressStage.textContent = 'Voice-over ready';
    progressPercent.textContent = '100%';
    progressFill.style.width = '100%';
    setTimeout(() => {
      progressBox.classList.add('hidden');
    }, 650);
  } else {
    progressBox.classList.add('hidden');
  }
}

function showError(message) {
  errorMessage.textContent = message;
  errorBox.classList.remove('hidden');
}

function hideError() {
  errorBox.classList.add('hidden');
  errorMessage.textContent = '';
}

async function autoDirectCues() {
  const { error: validationError } = parseScriptPreview(scriptInput.value);
  if (validationError) {
    showError(validationError);
    return;
  }

  hideError();
  autoDirectBtn.disabled = true;
  const origText = autoDirectBtn.textContent;
  autoDirectBtn.textContent = 'Directing…';

  try {
    const res = await fetch('/api/direct', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        script: scriptInput.value,
        voiceStyle: styleSelect.value,
        language: languageSelect.value,
      }),
    });
    const payload = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(payload.error || 'Could not auto-direct cues right now.');
    }
    if (payload.annotatedScript) {
      scriptInput.value = payload.annotatedScript;
      renderParsedPreview();
    }
  } catch (err) {
    showError(err?.message || 'Unable to auto-direct cues. Please retry.');
  } finally {
    autoDirectBtn.disabled = false;
    autoDirectBtn.textContent = origText;
  }
}

async function generateVoice() {
  const { error: validationError } = parseScriptPreview(scriptInput.value);
  if (validationError) {
    showError(validationError);
    return;
  }

  startProgressUI();

  try {
    const res = await fetch('/api/generate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        script: scriptInput.value,
        voiceName: voiceSelect.value,
        voiceStyle: styleSelect.value,
        language: languageSelect.value,
        model: modelSelect.value,
        reelPolish: polishToggle.checked,
      }),
    });

    const payload = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(
        payload.error || `Synthesis failed with status ${res.status}.`
      );
    }

    if (!payload.audioBase64) {
      throw new Error('Server returned no audio data. Please retry.');
    }

    const blob = base64ToBlob(payload.audioBase64, 'audio/wav');
    const url = URL.createObjectURL(blob);
    const styleLabel =
      VOICE_STYLE_META[payload.voiceStyle || styleSelect.value]?.label ||
      'Calm Narration';

    const take = {
      id: `${Date.now()}-${Math.random().toString(16).slice(2, 6)}`,
      blob,
      url,
      filename: payload.filename || 'voiceover-reel.wav',
      durationSeconds: payload.durationSeconds || 0,
      sampleRate: payload.sampleRate || 24000,
      voiceName: payload.voiceName || voiceSelect.value,
      styleLabel,
      language: payload.language || resolvePreviewLanguage(scriptInput.value),
      beatCount: Array.isArray(payload.segments) ? payload.segments.length : 1,
      polished: Boolean(payload.polished),
      fallbackUsed: Boolean(payload.fallbackUsed),
      cached: Boolean(payload.cached),
    };

    takeHistory.unshift(take);
    while (takeHistory.length > 4) {
      const dropped = takeHistory.pop();
      if (dropped?.url) URL.revokeObjectURL(dropped.url);
    }

    stopProgressUI(true);
    activateTake(take, true);
  } catch (err) {
    stopProgressUI(false);
    showError(
      err?.message || 'Unable to generate voice right now. Please retry.'
    );
  }
}

function stopDemoPlayback() {
  demoAudioEl.pause();
  demoAudioEl.currentTime = 0;
  activeDemoVoice = null;
  renderVoicePicker();
}

function hideDemoError() {
  demoErrorBox.classList.add('hidden');
  demoErrorMsg.textContent = '';
  lastFailedDemoVoice = null;
}

function showDemoError(voiceId, message) {
  lastFailedDemoVoice = voiceId;
  demoErrorMsg.textContent = message;
  demoErrorBox.classList.remove('hidden');
}

function selectNarratorVoice(voiceId) {
  voiceSelect.value = voiceId;
  renderVoicePicker();
}

function renderVoicePicker() {
  const currentVoice =
    availableVoices.find((v) => v.id === voiceSelect.value) || availableVoices[0];
  if (currentVoice) {
    voiceSelect.value = currentVoice.id;
    activeVoiceNameEl.textContent = currentVoice.label;
    activeVoiceDescEl.textContent = currentVoice.description;
    activeVoiceDemoBtn.dataset.voice = currentVoice.id;
    const isPlaying = activeDemoVoice === currentVoice.id;
    const isLoading = loadingDemoVoice === currentVoice.id;
    activeVoiceDemoBtn.disabled = isLoading;
    activeVoiceDemoBtn.classList.toggle('playing', isPlaying);
    activeVoiceDemoBtn.textContent = isLoading
      ? 'Loading…'
      : isPlaying
        ? '■ Stop'
        : '▶ Demo';
  }

  voiceListEl.innerHTML = '';
  for (const voice of availableVoices) {
    const isSelected = voice.id === voiceSelect.value;
    const isPlaying = activeDemoVoice === voice.id;
    const isLoading = loadingDemoVoice === voice.id;

    const row = document.createElement('div');
    row.className = `voice-row${isSelected ? ' selected' : ''}`;
    row.setAttribute('role', 'radio');
    row.setAttribute('aria-checked', String(isSelected));
    row.tabIndex = 0;

    row.addEventListener('click', () => selectNarratorVoice(voice.id));
    row.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        selectNarratorVoice(voice.id);
      }
    });

    const main = document.createElement('div');
    main.className = 'voice-row-main';

    const title = document.createElement('span');
    title.className = 'voice-row-title';
    title.textContent = voice.label;
    if (voice.isCustom) {
      const badge = document.createElement('span');
      badge.className = 'voice-custom-tag';
      badge.textContent = voice.type === 'prompted' ? 'Designed' : 'Cloned';
      title.appendChild(badge);
    }

    const desc = document.createElement('span');
    desc.className = 'voice-row-desc';
    desc.textContent = voice.description;

    main.appendChild(title);
    main.appendChild(desc);

    const demoBtn = document.createElement('button');
    demoBtn.type = 'button';
    demoBtn.className = `demo-btn${isPlaying ? ' playing' : ''}`;
    demoBtn.disabled = isLoading;
    demoBtn.textContent = isLoading
      ? 'Loading…'
      : isPlaying
        ? '■ Stop'
        : '▶ Demo';
    demoBtn.setAttribute('aria-label', `Play demo for ${voice.label}`);
    demoBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      playVoiceDemo(voice.id);
    });

    row.appendChild(main);
    row.appendChild(demoBtn);
    voiceListEl.appendChild(row);
  }
  if (typeof customVoicesListEl !== 'undefined' && customVoicesListEl) {
    renderCustomVoicesList();
  }
}

async function playVoiceDemo(voiceId) {
  hideDemoError();

  if (activeDemoVoice === voiceId) {
    stopDemoPlayback();
    return;
  }

  // Pause main player so demo and main take never overlap.
  if (!audioEl.paused) {
    audioEl.pause();
  }

  const demoLang = resolvePreviewLanguage(scriptInput.value);
  const demoCacheKey = `${voiceId}|${demoLang}`;

  if (demoUrlCache.has(demoCacheKey)) {
    demoAudioEl.src = demoUrlCache.get(demoCacheKey);
    activeDemoVoice = voiceId;
    renderVoicePicker();
    demoAudioEl.play().catch(() => {
      stopDemoPlayback();
    });
    return;
  }

  loadingDemoVoice = voiceId;
  activeDemoVoice = null;
  renderVoicePicker();

  try {
    const model = encodeURIComponent(modelSelect.value);
    const res = await fetch(
      `/api/voices/${encodeURIComponent(voiceId)}/demo?model=${model}&language=${encodeURIComponent(demoLang)}`
    );
    if (!res.ok) {
      const contentType = res.headers.get('content-type') || '';
      if (contentType.includes('application/json')) {
        const payload = await res.json().catch(() => ({}));
        throw new Error(
          payload.error || `Could not load demo for ${voiceId}.`
        );
      }
      if (res.status === 404) {
        throw new Error(
          'Demo endpoint is not active on the running server. Stop and restart `npm start`, then click Retry demo.'
        );
      }
      throw new Error(`Could not load demo for ${voiceId} (HTTP ${res.status}).`);
    }

    const wavBlob = await res.blob();
    const url = URL.createObjectURL(wavBlob);
    demoUrlCache.set(demoCacheKey, url);

    loadingDemoVoice = null;
    activeDemoVoice = voiceId;
    renderVoicePicker();

    demoAudioEl.src = url;
    await demoAudioEl.play();
  } catch (err) {
    loadingDemoVoice = null;
    activeDemoVoice = null;
    renderVoicePicker();
    showDemoError(
      voiceId,
      err?.message || `Unable to play demo for ${voiceId}.`
    );
  }
}

async function checkServerHealth() {
  try {
    const res = await fetch('/api/health');
    const data = await res.json();
    if (data.consentPhrase) {
      const phraseEl = document.getElementById('consent-phrase-text');
      if (phraseEl) phraseEl.textContent = `"${data.consentPhrase}"`;
    }
    if (Array.isArray(data.voices) && data.voices.length > 0) {
      availableVoices = mergeVoices(customVoices, data.voices);
      renderVoicePicker();
    }
    if (data.apiKeyConfigured) {
      serverStatusEl.textContent = 'Gemini TTS ready';
      serverStatusEl.className = 'status-pill ready';
    } else {
      serverStatusEl.textContent = 'Set GEMINI_API_KEY in .env';
      serverStatusEl.className = 'status-pill warn';
    }
  } catch {
    serverStatusEl.textContent = 'Server offline';
    serverStatusEl.className = 'status-pill warn';
  }
}

scriptInput.addEventListener('input', renderParsedPreview);
styleSelect.addEventListener('change', updateStyleHint);
languageSelect.addEventListener('change', renderParsedPreview);

document.querySelectorAll('.cue-chip').forEach((btn) => {
  btn.addEventListener('click', () => {
    insertCueAtCursor(btn.dataset.cue);
  });
});

document.getElementById('load-default-btn').addEventListener('click', () => {
  scriptInput.value = DEFAULT_SCRIPT;
  renderParsedPreview();
});

document.getElementById('load-acceptance-btn').addEventListener('click', () => {
  scriptInput.value = ACCEPTANCE_SCRIPT;
  renderParsedPreview();
});

document.getElementById('load-arc-btn').addEventListener('click', () => {
  scriptInput.value = STORY_ARC_SCRIPT;
  renderParsedPreview();
});

document.getElementById('load-english-btn').addEventListener('click', () => {
  scriptInput.value = ENGLISH_SCRIPT;
  renderParsedPreview();
});

autoDirectBtn.addEventListener('click', autoDirectCues);
generateBtn.addEventListener('click', generateVoice);
retryBtn.addEventListener('click', generateVoice);

toggleVoiceListBtn.addEventListener('click', () => {
  const isHidden = voiceListDrawer.classList.toggle('hidden');
  toggleVoiceListBtn.setAttribute('aria-expanded', String(!isHidden));
  toggleVoiceListBtn.textContent = isHidden
    ? `Browse & demo all ${availableVoices.length} voices ▾`
    : `Hide voice list ▴`;
});

activeVoiceDemoBtn.addEventListener('click', () => {
  playVoiceDemo(voiceSelect.value);
});

demoRetryBtn.addEventListener('click', () => {
  if (lastFailedDemoVoice) {
    playVoiceDemo(lastFailedDemoVoice);
  }
});

demoAudioEl.addEventListener('ended', () => {
  activeDemoVoice = null;
  renderVoicePicker();
});

playPauseBtn.addEventListener('click', () => {
  if (!currentTake) return;
  if (audioEl.paused) {
    if (!demoAudioEl.paused) stopDemoPlayback();
    audioEl.play().catch(() => {});
  } else {
    audioEl.pause();
  }
});

replayBtn.addEventListener('click', () => {
  if (!currentTake) return;
  audioEl.currentTime = 0;
  audioEl.play().catch(() => {});
});

downloadBtn.addEventListener('click', () => {
  if (!currentTake) return;
  const link = document.createElement('a');
  link.href = currentTake.url;
  link.download = currentTake.filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
});

audioEl.addEventListener('loadedmetadata', () => {
  if (Number.isFinite(audioEl.duration) && audioEl.duration > 0) {
    seekSlider.max = String(audioEl.duration);
    totalTimeEl.textContent = formatTime(audioEl.duration);
    durationBadge.textContent = formatTime(audioEl.duration);
  }
});

audioEl.addEventListener('timeupdate', () => {
  const duration = audioEl.duration || 0;
  currentTimeEl.textContent = formatTime(audioEl.currentTime);
  if (duration > 0) {
    seekSlider.max = String(duration);
    seekSlider.value = String(audioEl.currentTime);
    syncWaveformProgress(audioEl.currentTime / duration);
  }
});

audioEl.addEventListener('play', () => {
  playPauseBtn.textContent = 'Pause';
});

audioEl.addEventListener('pause', () => {
  playPauseBtn.textContent = 'Play';
});

audioEl.addEventListener('ended', () => {
  playPauseBtn.textContent = 'Play';
  syncWaveformProgress(1);
});

seekSlider.addEventListener('input', () => {
  const next = Number(seekSlider.value);
  if (Number.isFinite(next)) {
    audioEl.currentTime = next;
  }
});

// --- Voice Cloning Lab Session ---
const tabStudioBtn = document.getElementById('tab-studio');
const tabCloneBtn = document.getElementById('tab-clone');
const studioSessionEl = document.getElementById('studio-session');
const cloningSessionEl = document.getElementById('cloning-session');
const backToStudioBtn = document.getElementById('back-to-studio-btn');
const customVoiceCountEl = document.getElementById('custom-voice-count');

const modeReplicateBtn = document.getElementById('mode-replicate-btn');
const modeDesignBtn = document.getElementById('mode-design-btn');
const cloneReplicateForm = document.getElementById('clone-replicate-form');
const cloneDesignForm = document.getElementById('clone-design-form');

const cloneNameInput = document.getElementById('clone-name');
const cloneLanguageSelect = document.getElementById('clone-language');
const cloneStoreCheckbox = document.getElementById('clone-store');
const recSourceBtn = document.getElementById('rec-source-btn');
const fileSourceInput = document.getElementById('file-source-input');
const sourceClipBadge = document.getElementById('source-clip-badge');
const sourcePreviewAudio = document.getElementById('source-preview-audio');

const recConsentBtn = document.getElementById('rec-consent-btn');
const fileConsentInput = document.getElementById('file-consent-input');
const consentClipBadge = document.getElementById('consent-clip-badge');
const consentPreviewAudio = document.getElementById('consent-preview-audio');

const createCloneBtn = document.getElementById('create-clone-btn');
const designNameInput = document.getElementById('design-name');
const designLanguageSelect = document.getElementById('design-language');
const designBaseVoiceSelect = document.getElementById('design-base-voice');
const designPromptInput = document.getElementById('design-prompt');
const createDesignBtn = document.getElementById('create-design-btn');

const cloneStatusBox = document.getElementById('clone-status-box');
const cloneStatusText = document.getElementById('clone-status-text');
const cloneErrorBox = document.getElementById('clone-error-box');
const cloneErrorMsg = document.getElementById('clone-error-msg');
const customVoicesListEl = document.getElementById('custom-voices-list');
const refreshCustomVoicesBtn = document.getElementById('refresh-custom-voices-btn');

const cloneClips = {
  source: null,
  consent: null,
};
let activeRecorder = null;

function switchSession(session) {
  const isClone = session === 'clone';
  studioSessionEl.classList.toggle('hidden', isClone);
  cloningSessionEl.classList.toggle('hidden', !isClone);
  tabStudioBtn.classList.toggle('active', !isClone);
  tabCloneBtn.classList.toggle('active', isClone);
  tabStudioBtn.setAttribute('aria-selected', String(!isClone));
  tabCloneBtn.setAttribute('aria-selected', String(isClone));
}

function showCloneError(msg) {
  cloneErrorMsg.textContent = msg;
  cloneErrorBox.classList.remove('hidden');
}

function hideCloneError() {
  cloneErrorBox.classList.add('hidden');
  cloneErrorMsg.textContent = '';
}

function setCloneStatus(visible, text = '') {
  cloneStatusBox.classList.toggle('hidden', !visible);
  if (text) cloneStatusText.textContent = text;
}

function arrayBufferToBase64(buffer) {
  const bytes = new Uint8Array(buffer);
  let binary = '';
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
  }
  return btoa(binary);
}

function encodeFloat32ToWav24k(samples, sampleRate = 24000) {
  const dataLength = samples.length * 2;
  const buf = new ArrayBuffer(44 + dataLength);
  const view = new DataView(buf);
  const writeAscii = (offset, str) => {
    for (let i = 0; i < str.length; i += 1) {
      view.setUint8(offset + i, str.charCodeAt(i));
    }
  };
  writeAscii(0, 'RIFF');
  view.setUint32(4, 36 + dataLength, true);
  writeAscii(8, 'WAVE');
  writeAscii(12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 1, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  writeAscii(36, 'data');
  view.setUint32(40, dataLength, true);

  let offset = 44;
  for (let i = 0; i < samples.length; i += 1) {
    const s = Math.max(-1, Math.min(1, samples[i]));
    view.setInt16(offset, s < 0 ? s * 0x8000 : s * 0x7fff, true);
    offset += 2;
  }
  return buf;
}

async function decodeTo24kMonoWav(blobOrFile) {
  const AudioCtx = window.AudioContext || window.webkitAudioContext;
  if (!AudioCtx) {
    throw new Error('Web Audio API is not supported in this browser.');
  }
  const ctx = new AudioCtx();
  try {
    const rawBuffer = await blobOrFile.arrayBuffer();
    const decoded = await ctx.decodeAudioData(rawBuffer.slice(0));
    const duration = decoded.duration;
    if (!Number.isFinite(duration) || duration < 1.5) {
      throw new Error('Recording is too short. Please provide at least 2 seconds of clear speech.');
    }
    if (duration > 35) {
      throw new Error('Clip is longer than 35 seconds. Keep voice samples between 10–25 seconds.');
    }

    const targetRate = 24000;
    const frameCount = Math.ceil(duration * targetRate);
    const offline = new OfflineAudioContext(1, frameCount, targetRate);
    const source = offline.createBufferSource();
    source.buffer = decoded;
    source.connect(offline.destination);
    source.start(0);
    const rendered = await offline.startRendering();
    const monoSamples = rendered.getChannelData(0);

    let sumSq = 0;
    for (let i = 0; i < monoSamples.length; i += 1) {
      sumSq += monoSamples[i] * monoSamples[i];
    }
    const rms = Math.sqrt(sumSq / monoSamples.length);
    if (rms < 0.002) {
      throw new Error('Clip appears silent. Check your microphone input level and try again.');
    }

    const wavBuffer = encodeFloat32ToWav24k(monoSamples, targetRate);
    const wavBlob = new Blob([wavBuffer], { type: 'audio/wav' });
    return {
      base64: arrayBufferToBase64(wavBuffer),
      url: URL.createObjectURL(wavBlob),
      durationSeconds: Number(duration.toFixed(1)),
    };
  } finally {
    await ctx.close().catch(() => {});
  }
}

async function setClipFromBlob(kind, blobOrFile) {
  hideCloneError();
  const badge = kind === 'source' ? sourceClipBadge : consentClipBadge;
  const audio = kind === 'source' ? sourcePreviewAudio : consentPreviewAudio;
  badge.textContent = 'Processing WAV…';

  try {
    const processed = await decodeTo24kMonoWav(blobOrFile);
    if (cloneClips[kind]?.url) {
      URL.revokeObjectURL(cloneClips[kind].url);
    }
    cloneClips[kind] = processed;
    audio.src = processed.url;
    audio.classList.remove('hidden');
    badge.textContent = `24 kHz WAV · ${processed.durationSeconds}s`;
  } catch (err) {
    badge.textContent = 'Invalid clip';
    showCloneError(err?.message || 'Could not process audio clip.');
  }
}

async function toggleMicRecording(kind, btn) {
  hideCloneError();
  if (activeRecorder) {
    const { recorder, kind: currentKind, btn: currentBtn } = activeRecorder;
    activeRecorder = null;
    currentBtn.classList.remove('recording');
    currentBtn.textContent =
      currentKind === 'source' ? 'Record Mic' : 'Record Consent';
    recorder.stop();
    if (currentKind === kind) return;
  }

  if (!navigator.mediaDevices?.getUserMedia || !window.MediaRecorder) {
    showCloneError('Microphone recording is unavailable in this browser. Upload an audio file instead.');
    return;
  }

  try {
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    const chunks = [];
    const recorder = new MediaRecorder(stream);
    const startedAt = Date.now();

    const timer = setInterval(() => {
      const secs = Math.floor((Date.now() - startedAt) / 1000);
      btn.textContent = `■ Stop (${secs}s)`;
    }, 300);

    recorder.ondataavailable = (e) => {
      if (e.data && e.data.size > 0) chunks.push(e.data);
    };

    recorder.onstop = async () => {
      clearInterval(timer);
      stream.getTracks().forEach((t) => t.stop());
      btn.classList.remove('recording');
      btn.textContent = kind === 'source' ? 'Record Mic' : 'Record Consent';
      const recordedBlob = new Blob(chunks, {
        type: recorder.mimeType || 'audio/webm',
      });
      if (recordedBlob.size > 0) {
        await setClipFromBlob(kind, recordedBlob);
      }
    };

    activeRecorder = { recorder, kind, btn };
    btn.classList.add('recording');
    btn.textContent = '■ Stop (0s)';
    recorder.start();
  } catch (err) {
    showCloneError(
      err?.message || 'Microphone access was denied. Allow mic permission or upload an audio file.'
    );
  }
}

function updateCustomVoicesState(nextList) {
  customVoices = nextList;
  saveLocalCustomVoices(customVoices);
  const prebuiltOnly = availableVoices.filter((v) => !v.isCustom);
  availableVoices = mergeVoices(customVoices, prebuiltOnly);
  renderVoicePicker();
  renderCustomVoicesList();

  customVoiceCountEl.textContent = String(customVoices.length);
  customVoiceCountEl.classList.toggle('hidden', customVoices.length === 0);
}

function renderCustomVoicesList() {
  customVoicesListEl.innerHTML = '';
  if (customVoices.length === 0) {
    const empty = document.createElement('p');
    empty.className = 'clone-subtitle';
    empty.textContent =
      'No custom voices created yet. Clone your voice or design one above.';
    customVoicesListEl.appendChild(empty);
    return;
  }

  for (const voice of customVoices) {
    const card = document.createElement('div');
    card.className = 'custom-voice-card';

    const info = document.createElement('div');
    info.className = 'voice-row-main';
    const title = document.createElement('span');
    title.className = 'voice-row-title';
    title.textContent = voice.displayName;
    const tag = document.createElement('span');
    tag.className = 'voice-custom-tag';
    tag.textContent = voice.type === 'prompted' ? 'Designed' : 'Cloned';
    title.appendChild(tag);

    const desc = document.createElement('span');
    desc.className = 'voice-row-desc';
    desc.textContent = `${voice.languageCode || 'ml-IN'} · ${
      voice.stored ? 'Saved on project' : '7-day private key'
    }`;

    info.appendChild(title);
    info.appendChild(desc);

    const actions = document.createElement('div');
    actions.className = 'custom-voice-actions';

    const demoBtn = document.createElement('button');
    demoBtn.type = 'button';
    demoBtn.className = 'demo-btn';
    demoBtn.textContent = activeDemoVoice === voice.id ? '■ Stop' : '▶ Demo';
    demoBtn.addEventListener('click', () => playVoiceDemo(voice.id));

    const useBtn = document.createElement('button');
    useBtn.type = 'button';
    useBtn.className = 'text-btn accent-text-btn';
    useBtn.textContent = 'Use in Studio →';
    useBtn.addEventListener('click', () => {
      selectNarratorVoice(voice.id);
      switchSession('studio');
    });

    const delBtn = document.createElement('button');
    delBtn.type = 'button';
    delBtn.className = 'text-btn';
    delBtn.textContent = 'Remove';
    delBtn.addEventListener('click', () => removeCustomVoice(voice));

    actions.appendChild(demoBtn);
    actions.appendChild(useBtn);
    actions.appendChild(delBtn);

    card.appendChild(info);
    card.appendChild(actions);
    customVoicesListEl.appendChild(card);
  }
}

async function fetchStoredCustomVoices() {
  try {
    const res = await fetch('/api/voices/custom');
    const data = await res.json();
    if (!Array.isArray(data.voices)) return;
    const byId = new Map();
    for (const v of customVoices) {
      if (v && v.id) byId.set(v.id, v);
    }
    for (const v of data.voices) {
      if (v && v.id) byId.set(v.id, v);
    }
    updateCustomVoicesState(Array.from(byId.values()));
  } catch {
    renderCustomVoicesList();
  }
}

async function removeCustomVoice(voice) {
  hideCloneError();
  if (voice.stored && String(voice.id).startsWith('voice_')) {
    try {
      await fetch(`/api/voices/${encodeURIComponent(voice.id)}`, {
        method: 'DELETE',
      });
    } catch {
      // Remove locally even if server delete fails
    }
  }
  const next = customVoices.filter((v) => v.id !== voice.id);
  if (voiceSelect.value === voice.id) {
    voiceSelect.value = 'Charon';
  }
  updateCustomVoicesState(next);
}

async function submitCloneVoice() {
  hideCloneError();
  const displayName = cloneNameInput.value.trim();
  if (!displayName) {
    showCloneError('Enter a name for your cloned voice first.');
    return;
  }
  if (!cloneClips.source || !cloneClips.consent) {
    showCloneError('Both a reference voice clip and a spoken consent clip are required.');
    return;
  }

  createCloneBtn.disabled = true;
  setCloneStatus(true, 'Verifying consent & cloning voice with Gemini…');
  try {
    const res = await fetch('/api/voices/clone', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        displayName,
        sourceAudioBase64: cloneClips.source.base64,
        consentAudioBase64: cloneClips.consent.base64,
        languageCode: cloneLanguageSelect.value,
        store: cloneStoreCheckbox.checked,
      }),
    });
    const payload = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(payload.error || 'Voice cloning failed.');
    }
    updateCustomVoicesState([payload.voice, ...customVoices]);
    selectNarratorVoice(payload.voice.id);
    setCloneStatus(true, `Created "${payload.voice.displayName}" — ready in Story Studio!`);
    setTimeout(() => setCloneStatus(false), 2500);
  } catch (err) {
    setCloneStatus(false);
    showCloneError(err?.message || 'Unable to clone voice.');
  } finally {
    createCloneBtn.disabled = false;
  }
}

async function submitDesignVoice() {
  hideCloneError();
  const displayName = designNameInput.value.trim();
  const description = designPromptInput.value.trim();
  if (!displayName || !description) {
    showCloneError('Enter both a custom voice name and a voice description.');
    return;
  }

  createDesignBtn.disabled = true;
  setCloneStatus(true, 'Designing custom voice with Gemini…');
  try {
    const res = await fetch('/api/voices/design', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        displayName,
        description,
        baseVoice: designBaseVoiceSelect.value || undefined,
        languageCode: designLanguageSelect.value,
      }),
    });
    const payload = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(payload.error || 'Custom voice design failed.');
    }
    updateCustomVoicesState([payload.voice, ...customVoices]);
    selectNarratorVoice(payload.voice.id);
    setCloneStatus(true, `Designed "${payload.voice.displayName}" — ready in Story Studio!`);
    setTimeout(() => setCloneStatus(false), 2500);
  } catch (err) {
    setCloneStatus(false);
    showCloneError(err?.message || 'Unable to design custom voice.');
  } finally {
    createDesignBtn.disabled = false;
  }
}

tabStudioBtn.addEventListener('click', () => switchSession('studio'));
tabCloneBtn.addEventListener('click', () => switchSession('clone'));
backToStudioBtn.addEventListener('click', () => switchSession('studio'));

modeReplicateBtn.addEventListener('click', () => {
  modeReplicateBtn.classList.add('active');
  modeDesignBtn.classList.remove('active');
  cloneReplicateForm.classList.remove('hidden');
  cloneDesignForm.classList.add('hidden');
});

modeDesignBtn.addEventListener('click', () => {
  modeDesignBtn.classList.add('active');
  modeReplicateBtn.classList.remove('active');
  cloneDesignForm.classList.remove('hidden');
  cloneReplicateForm.classList.add('hidden');
});

recSourceBtn.addEventListener('click', () =>
  toggleMicRecording('source', recSourceBtn)
);
recConsentBtn.addEventListener('click', () =>
  toggleMicRecording('consent', recConsentBtn)
);
fileSourceInput.addEventListener('change', (e) => {
  if (e.target.files?.[0]) setClipFromBlob('source', e.target.files[0]);
});
fileConsentInput.addEventListener('change', (e) => {
  if (e.target.files?.[0]) setClipFromBlob('consent', e.target.files[0]);
});

createCloneBtn.addEventListener('click', submitCloneVoice);
createDesignBtn.addEventListener('click', submitDesignVoice);
refreshCustomVoicesBtn.addEventListener('click', fetchStoredCustomVoices);

renderVoicePicker();
renderCustomVoicesList();
updateCustomVoicesState(customVoices);
updateStyleHint();
checkServerHealth();
fetchStoredCustomVoices();
