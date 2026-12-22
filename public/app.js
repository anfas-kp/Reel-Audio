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
  survival: {
    label: 'Survival Thriller / Diary',
    wps: 1.8,
    description:
      'Raw, close-mic lone-survivor monologue with trembling whispers, heavy breaths, panic peaks, and exhausted pauses.',
  },
  comedy: {
    label: 'Comedic / Kochi Roast',
    wps: 2.6,
    description:
      'Fast-talking, cheeky Central Kerala buddy comedy with bright energy, micro-pauses before punchlines, and playful character shifts.',
  },
  documentary: {
    label: 'True-Fact / Mini-Doc',
    wps: 2.25,
    description:
      'Crisp, curiosity-driven mini-movie explainer pacing for true facts, history, and 3D story shorts.',
  },
  'viral-hook': {
    label: 'Viral High-Energy Story',
    wps: 2.75,
    description:
      'Fast, brighter, scroll-stopping pacing with tight pauses built to make mystery & drama reels instantly gripping.',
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
    id: 'Sadachbia',
    label: 'Sadachbia (Lively Comedy Male)',
    description: 'Lively, animated male voice for fast comedic & roast reels',
  },
  {
    id: 'Zubenelgenubi',
    label: 'Zubenelgenubi (Casual Buddy Male)',
    description: 'Relaxed, informal friend-talk male voice for sarcastic reel narration',
  },
  {
    id: 'Pulcherrima',
    label: 'Pulcherrima (Forward Hook Male)',
    description: 'Punchy, direct scroll-stopping male voice for high-energy reels',
  },
  {
    id: 'Rasalgethi',
    label: 'Rasalgethi (Diary Narrator Male)',
    description: 'Measured, informative male narrator for thriller logs & documentaries',
  },
  {
    id: 'Sadaltager',
    label: 'Sadaltager (Explainer Male)',
    description: 'Knowledgeable, clear male narrator for true-fact & mini-doc reels',
  },
  {
    id: 'Sulafat',
    label: 'Sulafat (Warm Female Narrator)',
    description: 'Warm, expressive female voice for heartfelt & intimate storytelling',
  },
  {
    id: 'Gacrux',
    label: 'Gacrux (Mature Female Narrator)',
    description: 'Grounded, composed female narrator for documentary & reflective reels',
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
  {
    id: 'Laomedeia',
    label: 'Laomedeia (Upbeat High-Pitch)',
    description: 'High-energy, bright, higher-pitched voice for viral hooks & fast reels',
  },
  {
    id: 'Leda',
    label: 'Leda (Youthful High-Pitch)',
    description: 'Youthful, lively, higher-pitched voice for engaging story shorts & young leads',
  },
  {
    id: 'Autonoe',
    label: 'Autonoe (Bright Engaging)',
    description: 'Crisp, vibrant, expressive voice that cuts cleanly over reel music',
  },
  {
    id: 'Achernar',
    label: 'Achernar (Soft High-Pitch)',
    description: 'Airy, delicate higher-pitched voice for emotional twists & soft whispers',
  },
  {
    id: 'Aoede',
    label: 'Aoede (Breezy Storyteller)',
    description: 'Effortless, upbeat creator-style voice for fast conversational reels',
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
const speedSelect = document.getElementById('speed-select');
const pitchLiftToggle = document.getElementById('pitch-lift-toggle');
const downloadBtn = document.getElementById('download-btn');
const takesHistoryEl = document.getElementById('takes-history');
const takesListEl = document.getElementById('takes-list');
const audioEl = document.getElementById('audio-element');

let currentTake = null;
const takeHistory = [];
let progressTimer = null;
let availableVoices = [...DEFAULT_VOICES];
const demoUrlCache = new Map();
let activeDemoVoice = null;
let loadingDemoVoice = null;
let lastFailedDemoVoice = null;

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

function applyPlaybackSettings() {
  const rate = Number(speedSelect?.value) || 1;
  const allowPitchLift = Boolean(pitchLiftToggle?.checked);
  const preservePitch = !allowPitchLift;
  audioEl.playbackRate = rate;
  audioEl.preservesPitch = preservePitch;
  if ('mozPreservesPitch' in audioEl) audioEl.mozPreservesPitch = preservePitch;
  if ('webkitPreservesPitch' in audioEl) audioEl.webkitPreservesPitch = preservePitch;
}

function activateTake(take, autoPlay = false) {
  currentTake = take;
  audioEl.src = take.url;
  audioEl.load();
  applyPlaybackSettings();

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
    if (Array.isArray(data.voices) && data.voices.length > 0) {
      availableVoices = data.voices;
      const isHidden = voiceListDrawer.classList.contains('hidden');
      if (isHidden) {
        toggleVoiceListBtn.textContent = `Browse & demo all ${availableVoices.length} voices ▾`;
      }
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
  applyPlaybackSettings();
  audioEl.play().catch(() => {});
});

if (speedSelect) {
  speedSelect.addEventListener('change', applyPlaybackSettings);
}
if (pitchLiftToggle) {
  pitchLiftToggle.addEventListener('change', applyPlaybackSettings);
}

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

renderVoicePicker();
updateStyleHint();
checkServerHealth();
