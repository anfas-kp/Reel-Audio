const test = require('node:test');
const assert = require('node:assert/strict');
const {
  DEFAULT_SCRIPT,
  ACCEPTANCE_TEST_SCRIPT,
  STORY_ARC_SAMPLE_SCRIPT,
  ENGLISH_SAMPLE_SCRIPT,
  resolveLanguage,
  parseScript,
  buildSegmentStyle,
  ScriptValidationError,
} = require('../src/parser');

test('parses the default storytelling line preserving Malayalam verbatim', () => {
  const parsed = parseScript(DEFAULT_SCRIPT);
  assert.equal(parsed.hasCues, true);
  assert.equal(parsed.segments.length, 1);
  assert.deepEqual(parsed.segments[0], {
    id: 1,
    cue: 'softly, nostalgic',
    text: 'എല്ലാവരും ചിരിച്ചു... പക്ഷേ റഷീദ് ചിരിച്ചില്ല.',
    ttsText: 'എല്ലാവരും ചിരിച്ചു... പക്ഷേ റഷീദ് ചിരിച്ചില്ല.',
    arcRole: 'single',
    estimatedSeconds: 4.2,
  });

  const style = buildSegmentStyle(
    parsed.segments[0].cue,
    parsed.segments[0].text
  );
  assert.match(style, /softly, nostalgic/i);
  assert.match(style, /ellipsis/i);
  assert.match(style, /Kerala Malayalam/i);
});

test('parses the acceptance test script into two ordered segments with silent cues', () => {
  const parsed = parseScript(ACCEPTANCE_TEST_SCRIPT);
  assert.equal(parsed.hasCues, true);
  assert.equal(parsed.segments.length, 2);

  assert.deepEqual(parsed.segments[0], {
    id: 1,
    cue: 'cheerful',
    text: 'അവൻ വാതിൽ തുറന്നു.',
    ttsText: 'അവൻ വാതിൽ തുറന്നു.',
    arcRole: 'setup',
    estimatedSeconds: 1.8,
  });

  assert.deepEqual(parsed.segments[1], {
    id: 2,
    cue: 'hesitant, softly',
    text: 'അകത്ത് ആരെങ്കിലും ഉണ്ടോ?',
    ttsText: 'അകത്ത് ആരെങ്കിലും ഉണ്ടോ?',
    arcRole: 'closing',
    estimatedSeconds: 1.8,
  });

  assert.equal(parsed.spokenText.includes('['), false);
  assert.equal(parsed.spokenText.includes('cheerful'), false);
  assert.equal(parsed.spokenText.includes('hesitant'), false);
});

test('supports mid-line cues and untagged leading text', () => {
  const parsed = parseScript(
    'അവൻ തിരിഞ്ഞു നോക്കി... [quietly, holding back tears] അവിടെ ആരുമില്ലായിരുന്നു.'
  );
  assert.equal(parsed.segments.length, 2);
  assert.equal(parsed.segments[0].cue, null);
  assert.equal(parsed.segments[0].text, 'അവൻ തിരിഞ്ഞു നോക്കി...');
  assert.equal(parsed.segments[1].cue, 'quietly, holding back tears');
  assert.equal(parsed.segments[1].text, 'അവിടെ ആരുമില്ലായിരുന്നു.');
});

test('handles untagged scripts with warm conversational or chosen voiceStyle delivery', () => {
  const raw = 'ഇതൊരു ചെറിയ കഥയാണ്.\nനമുക്ക് തുടങ്ങാം.';
  const parsed = parseScript(raw);
  assert.equal(parsed.hasCues, false);
  assert.equal(parsed.segments.length, 1);
  assert.equal(parsed.segments[0].cue, null);
  assert.equal(parsed.segments[0].text, raw);

  const calmStyle = buildSegmentStyle(null, parsed.segments[0].text);
  assert.match(calmStyle, /Calm Narration/i);

  const goosebumpStyle = buildSegmentStyle(null, parsed.segments[0].text, {
    voiceStyle: 'goosebump',
  });
  assert.match(goosebumpStyle, /Goosebump \/ Dramatic/i);

  const speechStyle = buildSegmentStyle(null, parsed.segments[0].text, {
    voiceStyle: 'speech',
  });
  assert.match(speechStyle, /Speech \/ Orator/i);

  const emotionalStyle = buildSegmentStyle(null, parsed.segments[0].text, {
    voiceStyle: 'emotional',
  });
  assert.match(emotionalStyle, /Emotional Narration/i);

  const inspirationalStyle = buildSegmentStyle(null, parsed.segments[0].text, {
    voiceStyle: 'inspirational',
  });
  assert.match(inspirationalStyle, /Inspirational/i);

  const poeticStyle = buildSegmentStyle(null, parsed.segments[0].text, {
    voiceStyle: 'poetic',
  });
  assert.match(poeticStyle, /Poetic \/ Nostalgic/i);

  const suspenseStyle = buildSegmentStyle(null, parsed.segments[0].text, {
    voiceStyle: 'suspense',
  });
  assert.match(suspenseStyle, /Mystery \/ Suspense/i);

  const wittyStyle = buildSegmentStyle(null, parsed.segments[0].text, {
    voiceStyle: 'witty',
  });
  assert.match(wittyStyle, /Witty \/ Sarcastic/i);

  const punchyStyle = buildSegmentStyle(null, parsed.segments[0].text, {
    voiceStyle: 'punchy',
  });
  assert.match(punchyStyle, /Fast Hook \/ Punchy/i);

  const survivalStyle = buildSegmentStyle(null, parsed.segments[0].text, {
    voiceStyle: 'survival',
  });
  assert.match(survivalStyle, /Survival Thriller \/ Diary/i);

  const comedyStyle = buildSegmentStyle(null, parsed.segments[0].text, {
    voiceStyle: 'comedy',
  });
  assert.match(comedyStyle, /Comedic \/ Kochi Roast/i);

  const docStyle = buildSegmentStyle(null, parsed.segments[0].text, {
    voiceStyle: 'documentary',
  });
  assert.match(docStyle, /True-Fact \/ Mini-Doc/i);

  const viralStyle = buildSegmentStyle(null, parsed.segments[0].text, {
    voiceStyle: 'viral-hook',
  });
  assert.match(viralStyle, /Viral High-Energy Story/i);

  const enComedy = buildSegmentStyle(null, 'Everyone is super busy.', {
    language: 'en-US',
    voiceStyle: 'comedy',
  });
  assert.equal(/Malayalam/i.test(enComedy), false);
});

test('merges consecutive bracket cues cleanly without empty segments', () => {
  const parsed = parseScript('[excited] [playful] നമ്മൾ ജയിച്ചു!');
  assert.equal(parsed.segments.length, 1);
  assert.equal(parsed.segments[0].cue, 'excited, playful');
  assert.equal(parsed.segments[0].text, 'നമ്മൾ ജയിച്ചു!');
});

test('rejects empty or cue-only scripts', () => {
  assert.throws(() => parseScript('   '), ScriptValidationError);
  assert.throws(() => parseScript('[softly, nostalgic]'), ScriptValidationError);
});

test('maps momentary [pause] and [sigh] cues to inline TTS tags without breaking active cue', () => {
  const parsed = parseScript(
    '[softly, nostalgic] എല്ലാവരും ചിരിച്ചു... [pause] പക്ഷേ റഷീദ് ചിരിച്ചില്ല. [sigh]'
  );
  assert.equal(parsed.segments.length, 1);
  assert.equal(parsed.segments[0].cue, 'softly, nostalgic');
  assert.equal(
    parsed.segments[0].text,
    'എല്ലാവരും ചിരിച്ചു... പക്ഷേ റഷീദ് ചിരിച്ചില്ല.'
  );
  assert.equal(
    parsed.segments[0].ttsText,
    'എല്ലാവരും ചിരിച്ചു... <short pause> പക്ഷേ റഷീദ് ചിരിച്ചില്ല. <sigh>'
  );
});

test('assigns setup, turn, and closing arc roles and Genette narrative distance', () => {
  const parsed = parseScript(STORY_ARC_SAMPLE_SCRIPT);
  assert.equal(parsed.segments.length, 3);
  assert.deepEqual(
    parsed.segments.map((s) => s.arcRole),
    ['setup', 'turn', 'closing']
  );
  assert.equal(parsed.estimatedTotalSeconds > 0, true);

  const openingStyle = buildSegmentStyle(
    parsed.segments[0].cue,
    parsed.segments[0].text,
    { voiceStyle: 'calm', segmentIndex: 0, totalSegments: 3 }
  );
  const closingStyle = buildSegmentStyle(
    parsed.segments[2].cue,
    parsed.segments[2].text,
    { voiceStyle: 'speech', segmentIndex: 2, totalSegments: 3 }
  );

  assert.match(openingStyle, /Opening beat/i);
  assert.match(openingStyle, /Intimate close-mic/i);
  assert.match(closingStyle, /Closing beat/i);
  assert.match(closingStyle, /Public stage address/i);
});

test('auto-detects English vs Malayalam and builds native English style directions', () => {
  const autoEn = resolveLanguage('auto', 'Hello world, this is a story.');
  assert.equal(autoEn.code, 'en-US');
  assert.equal(autoEn.isEnglish, true);

  const autoMl = resolveLanguage('auto', 'ഇത് Google AI Studio demo ആണ്.');
  assert.equal(autoMl.code, 'ml-IN');
  assert.equal(autoMl.isEnglish, false);

  const explicitEnIn = resolveLanguage('en-IN', 'Hello friend.');
  assert.equal(explicitEnIn.code, 'en-IN');
  assert.equal(explicitEnIn.isEnglish, true);

  const parsedEn = parseScript(ENGLISH_SAMPLE_SCRIPT, { language: 'en-IN' });
  assert.equal(parsedEn.language.code, 'en-IN');
  assert.equal(parsedEn.segments.length, 1);
  assert.equal(parsedEn.segments[0].cue, 'softly, nostalgic');
  assert.equal(
    parsedEn.segments[0].ttsText,
    "Everyone laughed... <short pause> but Rasheed didn't."
  );

  const enStyle = buildSegmentStyle(
    parsedEn.segments[0].cue,
    parsedEn.segments[0].text,
    { resolvedLanguage: parsedEn.language, voiceStyle: 'calm' }
  );
  assert.match(enStyle, /Indian English/i);
  assert.equal(/Malayalam/i.test(enStyle), false);
});
