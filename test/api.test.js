const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const os = require('node:os');
const path = require('node:path');
const { createApp } = require('../server');
const {
  ACCEPTANCE_TEST_SCRIPT,
  DEFAULT_SCRIPT,
  ENGLISH_SAMPLE_SCRIPT,
} = require('../src/parser');
const { buildWavBuffer } = require('../src/wav');
const {
  ENGLISH_DEMO_SCRIPT,
  synthesizeVoiceOver,
  suggestActingCues,
  generateVoiceDemo,
  createClonedVoice,
  createPromptedVoice,
  listCustomVoices,
  deleteCustomVoice,
  TtsServiceError,
} = require('../src/tts');

async function startTestServer(options) {
  const app = createApp(options);
  return new Promise((resolve) => {
    const server = app.listen(0, '127.0.0.1', () => {
      const { port } = server.address();
      resolve({
        server,
        baseUrl: `http://127.0.0.1:${port}`,
      });
    });
  });
}

test('GET /api/health returns default script, voice styles, and hides API key value', async () => {
  const { server, baseUrl } = await startTestServer();
  try {
    const res = await fetch(`${baseUrl}/api/health`);
    assert.equal(res.status, 200);
    const data = await res.json();
    assert.equal(data.ok, true);
    assert.equal(data.defaultScript, DEFAULT_SCRIPT);
    assert.equal(data.defaultVoice, 'Charon');
    assert.equal(
      ['Algieba', 'Enceladus', 'Umbriel', 'Algenib', 'Alnilam', 'Iapetus', 'Schedar', 'Achird']
        .every((id) => data.voices.some((v) => v.id === id)),
      true
    );
    assert.equal(data.defaultVoiceStyle, 'calm');
    assert.equal(Array.isArray(data.voiceStyles), true);
    assert.deepEqual(
      data.voiceStyles.map((s) => s.id),
      [
        'calm',
        'emotional',
        'inspirational',
        'goosebump',
        'speech',
        'conversational',
        'poetic',
        'suspense',
        'witty',
        'punchy',
      ]
    );
    assert.equal(typeof data.apiKeyConfigured, 'boolean');
    assert.equal('apiKey' in data, false);
  } finally {
    server.close();
  }
});

test('synthesizeVoiceOver sends single-take parts with silent speechMetadata for acceptance script', async () => {
  const capturedCalls = [];
  const fakeWav = buildWavBuffer(Buffer.alloc(4800), { sampleRate: 24000 });

  const mockClient = {
    models: {
      async generateContent(req) {
        capturedCalls.push(req);
        return {
          candidates: [
            {
              content: {
                parts: [
                  {
                    inlineData: {
                      mimeType: 'audio/wav',
                      data: fakeWav.toString('base64'),
                    },
                  },
                ],
              },
            },
          ],
        };
      },
    },
  };

  const result = await synthesizeVoiceOver({
    script: ACCEPTANCE_TEST_SCRIPT,
    voiceStyle: 'goosebump',
    client: mockClient,
  });

  assert.equal(capturedCalls.length, 1);
  const req = capturedCalls[0];
  assert.equal(req.model, 'gemini-3.8-flash-tts');
  assert.deepEqual(req.config.responseModalities, ['AUDIO']);
  assert.equal(req.config.speechConfig.languageCode, 'ml-IN');
  assert.equal(
    req.config.speechConfig.voiceConfig.prebuiltVoiceConfig.voiceName,
    'Charon'
  );

  const parts = req.contents[0].parts;
  assert.equal(parts.length, 2);
  assert.equal(parts[0].text, 'അവൻ വാതിൽ തുറന്നു.');
  assert.match(parts[0].speechMetadata.style, /Goosebump \/ Dramatic/i);
  assert.match(parts[0].speechMetadata.style, /cheerful/i);
  assert.equal(parts[1].text, 'അകത്ത് ആരെങ്കിലും ഉണ്ടോ?');
  assert.match(parts[1].speechMetadata.style, /hesitant, softly/i);

  assert.equal(result.voiceStyle, 'goosebump');
  assert.equal(result.wavBuffer.toString('ascii', 0, 4), 'RIFF');
  assert.equal(result.wavBuffer.toString('ascii', 8, 12), 'WAVE');
});

test('POST /api/generate returns playable WAV JSON and raw WAV download format', async () => {
  const { server, baseUrl } = await startTestServer({
    synthesizer: async ({ script }) =>
      synthesizeVoiceOver({
        script,
        client: {
          models: {
            async generateContent() {
              const rawPcm = Buffer.alloc(2400);
              return {
                candidates: [
                  {
                    content: {
                      parts: [
                        {
                          inlineData: {
                            mimeType: 'audio/l16;rate=24000',
                            data: rawPcm.toString('base64'),
                          },
                        },
                      ],
                    },
                  },
                ],
              };
            },
          },
        },
      }),
  });

  try {
    const jsonRes = await fetch(`${baseUrl}/api/generate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ script: ACCEPTANCE_TEST_SCRIPT }),
    });
    assert.equal(jsonRes.status, 200);
    const body = await jsonRes.json();
    assert.equal(body.mimeType, 'audio/wav');
    assert.equal(body.segments.length, 2);
    const decoded = Buffer.from(body.audioBase64, 'base64');
    assert.equal(decoded.toString('ascii', 0, 4), 'RIFF');

    const wavRes = await fetch(`${baseUrl}/api/generate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        script: DEFAULT_SCRIPT,
        format: 'wav',
      }),
    });
    assert.equal(wavRes.status, 200);
    assert.match(wavRes.headers.get('content-type'), /audio\/wav/);
    const wavBytes = Buffer.from(await wavRes.arrayBuffer());
    assert.equal(wavBytes.toString('ascii', 0, 4), 'RIFF');
  } finally {
    server.close();
  }
});

test('POST /api/generate returns 503 with retryable flag when GEMINI_API_KEY is missing', async () => {
  const previousGemini = process.env.GEMINI_API_KEY;
  const previousGoogle = process.env.GOOGLE_API_KEY;
  delete process.env.GEMINI_API_KEY;
  delete process.env.GOOGLE_API_KEY;

  const { server, baseUrl } = await startTestServer();
  try {
    const res = await fetch(`${baseUrl}/api/generate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ script: DEFAULT_SCRIPT }),
    });
    assert.equal(res.status, 503);
    const err = await res.json();
    assert.equal(err.code, 'MISSING_API_KEY');
    assert.equal(err.retryable, true);
  } finally {
    if (previousGemini !== undefined) process.env.GEMINI_API_KEY = previousGemini;
    if (previousGoogle !== undefined) process.env.GOOGLE_API_KEY = previousGoogle;
    server.close();
  }
});

test('POST /api/generate returns 400 on cue-only script without spoken text', async () => {
  const { server, baseUrl } = await startTestServer();
  try {
    const res = await fetch(`${baseUrl}/api/generate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ script: '[softly, nostalgic]' }),
    });
    assert.equal(res.status, 400);
    const err = await res.json();
    assert.equal(err.code, 'INVALID_SCRIPT');
  } finally {
    server.close();
  }
});

test('synthesizeVoiceOver automatically falls back to gemini-3.8-flash-lite-tts on 429 quota error', async () => {
  const modelsTried = [];
  const fakeWav = buildWavBuffer(Buffer.alloc(2400), { sampleRate: 24000 });

  const mockClient = {
    models: {
      async generateContent(req) {
        modelsTried.push(req.model);
        if (req.model === 'gemini-3.8-flash-tts') {
          const err = new Error('RESOURCE_EXHAUSTED: quota limit reached');
          err.status = 429;
          throw err;
        }
        return {
          candidates: [
            {
              content: {
                parts: [
                  {
                    inlineData: {
                      mimeType: 'audio/wav',
                      data: fakeWav.toString('base64'),
                    },
                  },
                ],
              },
            },
          ],
        };
      },
    },
  };

  const result = await synthesizeVoiceOver({
    script: DEFAULT_SCRIPT,
    client: mockClient,
  });

  assert.deepEqual(modelsTried, [
    'gemini-3.8-flash-tts',
    'gemini-3.8-flash-lite-tts',
  ]);
  assert.equal(result.model, 'gemini-3.8-flash-lite-tts');
  assert.equal(result.fallbackUsed, true);
});

test('suggestActingCues protects Malayalam wording verbatim and POST /api/direct returns annotated script', async () => {
  const raw = 'എല്ലാവരും ചിരിച്ചു... പക്ഷേ റഷീദ് ചിരിച്ചില്ല.';
  const validAnnotated =
    '[softly, nostalgic] എല്ലാവരും ചിരിച്ചു... [pause] പക്ഷേ റഷീദ് ചിരിച്ചില്ല.';

  const okResult = await suggestActingCues({
    script: raw,
    voiceStyle: 'calm',
    client: {
      models: {
        async generateContent() {
          return { text: validAnnotated };
        },
      },
    },
  });
  assert.equal(okResult.annotatedScript, validAnnotated);
  assert.equal(okResult.segments.length, 1);

  await assert.rejects(
    () =>
      suggestActingCues({
        script: raw,
        client: {
          models: {
            async generateContent() {
              return { text: '[softly] എല്ലാവരും ചിരിച്ചു... പക്ഷേ രാഹുൽ ചിരിച്ചില്ല.' };
            },
          },
        },
      }),
    (err) => err instanceof TtsServiceError && err.code === 'SCRIPT_MISMATCH'
  );

  const { server, baseUrl } = await startTestServer({
    director: async () => ({
      annotatedScript: validAnnotated,
      segments: [{ id: 1, cue: 'softly, nostalgic', text: raw }],
      estimatedTotalSeconds: 4.1,
    }),
  });
  try {
    const res = await fetch(`${baseUrl}/api/direct`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ script: raw, voiceStyle: 'calm' }),
    });
    assert.equal(res.status, 200);
    const body = await res.json();
    assert.equal(body.annotatedScript, validAnnotated);
  } finally {
    server.close();
  }
});

test('generateVoiceDemo caches WAV to disk and GET /api/voices/:voiceId/demo serves WAV or 404', async () => {
  const tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), 'vo-demo-'));
  const fakeWav = buildWavBuffer(Buffer.alloc(2400), { sampleRate: 24000 });
  let apiCalls = 0;

  try {
    const first = await generateVoiceDemo({
      voiceName: 'Algieba',
      demoDir: tmpDir,
      client: {
        models: {
          async generateContent(req) {
            apiCalls += 1;
            assert.equal(
              req.contents[0].parts[0].text,
              'എങ്കിൽ ഈ വീഡിയോ ഇപ്പോൾ തന്നെ അയാൾക്ക് അയച്ചുകൊടുക്കൂ. പറയാതെ പോയ ആ നന്ദി, ഇന്ന് പറയാം.'
            );
            return {
              candidates: [
                {
                  content: {
                    parts: [
                      {
                        inlineData: {
                          mimeType: 'audio/wav',
                          data: fakeWav.toString('base64'),
                        },
                      },
                    ],
                  },
                },
              ],
            };
          },
        },
      },
    });

    assert.equal(apiCalls, 1);
    assert.equal(first.cached, false);
    assert.equal(first.wavBuffer.toString('ascii', 0, 4), 'RIFF');

    // Second call without client reads directly from disk cache without hitting Gemini
    const second = await generateVoiceDemo({
      voiceName: 'Algieba',
      demoDir: tmpDir,
    });
    assert.equal(second.cached, true);
    assert.equal(second.wavBuffer.toString('ascii', 0, 4), 'RIFF');

    const { server, baseUrl } = await startTestServer({
      demoGenerator: ({ voiceName }) =>
        generateVoiceDemo({ voiceName, demoDir: tmpDir }),
    });
    try {
      const okRes = await fetch(`${baseUrl}/api/voices/Algieba/demo`);
      assert.equal(okRes.status, 200);
      assert.match(okRes.headers.get('content-type'), /audio\/wav/);
      assert.equal(okRes.headers.get('x-demo-cached'), 'true');
      const bytes = Buffer.from(await okRes.arrayBuffer());
      assert.equal(bytes.toString('ascii', 0, 4), 'RIFF');

      const badRes = await fetch(`${baseUrl}/api/voices/NotARealVoice/demo`);
      assert.equal(badRes.status, 404);
      const errBody = await badRes.json();
      assert.equal(errBody.code, 'UNKNOWN_VOICE');
    } finally {
      server.close();
    }
  } finally {
    await fs.rm(tmpDir, { recursive: true, force: true });
  }
});

test('Vercel entrypoint server.js exports a working Express handler', async () => {
  const http = require('node:http');
  const handler = require('../server');
  assert.equal(typeof handler, 'function');

  const server = http.createServer(handler);
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  try {
    const { port } = server.address();
    const healthRes = await fetch(`http://127.0.0.1:${port}/api/health`);
    assert.equal(healthRes.status, 200);
    const body = await healthRes.json();
    assert.equal(body.ok, true);

    const homeRes = await fetch(`http://127.0.0.1:${port}/`);
    assert.equal(homeRes.status, 200);
    const favRes = await fetch(`http://127.0.0.1:${port}/favicon.ico`);
    assert.equal(favRes.status, 204);
  } finally {
    server.close();
  }
});

test('synthesizeVoiceOver and generateVoiceDemo support English scripts and en-IN/en-US locales', async () => {
  const capturedReqs = [];
  const fakeWav = buildWavBuffer(Buffer.alloc(2400), { sampleRate: 24000 });
  const mockClient = {
    models: {
      async generateContent(req) {
        capturedReqs.push(req);
        return {
          candidates: [
            {
              content: {
                parts: [
                  {
                    inlineData: {
                      mimeType: 'audio/wav',
                      data: fakeWav.toString('base64'),
                    },
                  },
                ],
              },
            },
          ],
        };
      },
    },
  };

  const enResult = await synthesizeVoiceOver({
    script: ENGLISH_SAMPLE_SCRIPT,
    language: 'en-IN',
    voiceStyle: 'emotional',
    client: mockClient,
  });

  assert.equal(enResult.language, 'en-IN');
  assert.equal(capturedReqs[0].config.speechConfig.languageCode, 'en-IN');
  assert.match(
    capturedReqs[0].contents[0].parts[0].speechMetadata.style,
    /Indian English/i
  );

  const tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), 'vo-en-demo-'));
  try {
    const demoRes = await generateVoiceDemo({
      voiceName: 'Charon',
      language: 'en-US',
      demoDir: tmpDir,
      client: mockClient,
    });
    assert.equal(demoRes.language, 'en-US');
    assert.equal(
      capturedReqs[1].contents[0].parts[0].text,
      ENGLISH_DEMO_SCRIPT.replace('[warm, heartfelt] ', '')
    );
    assert.equal(capturedReqs[1].config.speechConfig.languageCode, 'en-US');
  } finally {
    await fs.rm(tmpDir, { recursive: true, force: true });
  }
});

test('createClonedVoice, createPromptedVoice, custom voice synthesis, and cloning REST endpoints', async () => {
  const sampleWav = buildWavBuffer(Buffer.alloc(2400), { sampleRate: 24000 });
  const sampleB64 = sampleWav.toString('base64');
  const createdPayloads = [];
  const synthReqs = [];

  const mockVoiceClient = {
    voices: {
      async create(payload) {
        createdPayloads.push(payload);
        if (payload.voice.type === 'replicated') {
          return payload.store
            ? {
                id: 'voice_clone123',
                display_name: payload.voice.display_name,
                type: 'replicated',
                language_code: payload.voice.language_code,
              }
            : {
                key: 'voicekey_temp456',
                type: 'replicated',
                language_code: payload.voice.language_code,
              };
        }
        return {
          id: 'voice_design789',
          display_name: payload.voice.display_name,
          type: 'prompted',
          prompted: payload.voice.prompted,
        };
      },
      async list() {
        return {
          voices: [
            { id: 'voice_clone123', display_name: 'My Voice', type: 'replicated' },
            { id: 'Charon', display_name: 'Charon', type: 'prebuilt' },
          ],
        };
      },
      async delete(id) {
        return { deleted: id };
      },
    },
  };

  // Rejects non-WAV input
  await assert.rejects(
    () =>
      createClonedVoice({
        displayName: 'Bad Audio',
        sourceAudioBase64: Buffer.from('not-a-wav-file-at-all-00000000000000000000').toString('base64'),
        consentAudioBase64: sampleB64,
        client: mockVoiceClient,
      }),
    (err) => err instanceof TtsServiceError && err.code === 'INVALID_CLONE_AUDIO'
  );

  const cloned = await createClonedVoice({
    displayName: 'My Voice',
    sourceAudioBase64: sampleB64,
    consentAudioBase64: sampleB64,
    languageCode: 'ml-IN',
    store: true,
    client: mockVoiceClient,
  });
  assert.equal(cloned.id, 'voice_clone123');
  assert.equal(cloned.stored, true);
  assert.equal(createdPayloads[0].voice.type, 'replicated');
  assert.equal(createdPayloads[0].voice.replicated.source_audio.mime_type, 'audio/wav');

  const designed = await createPromptedVoice({
    displayName: 'Rainy Narrator',
    description: 'Warm calm male Kerala storyteller',
    baseVoice: 'Charon',
    client: mockVoiceClient,
  });
  assert.equal(designed.id, 'voice_design789');
  assert.equal(createdPayloads[1].store, true);

  const customList = await listCustomVoices({ client: mockVoiceClient });
  assert.equal(customList.length, 1);
  assert.equal(customList[0].id, 'voice_clone123');

  // Synthesize using the custom voice ID directly via speechConfig.voiceConfig.voice
  await synthesizeVoiceOver({
    script: DEFAULT_SCRIPT,
    voiceName: 'voice_clone123',
    client: {
      models: {
        async generateContent(req) {
          synthReqs.push(req);
          return {
            candidates: [
              {
                content: {
                  parts: [
                    { inlineData: { mimeType: 'audio/wav', data: sampleB64 } },
                  ],
                },
              },
            ],
          };
        },
      },
    },
  });
  assert.deepEqual(synthReqs[0].config.speechConfig.voiceConfig, {
    voice: 'voice_clone123',
  });

  const { server, baseUrl } = await startTestServer({
    voiceCloner: (args) =>
      createClonedVoice({ ...args, client: mockVoiceClient }),
    voiceDesigner: (args) =>
      createPromptedVoice({ ...args, client: mockVoiceClient }),
    customVoiceLister: () => listCustomVoices({ client: mockVoiceClient }),
    voiceDeleter: (args) =>
      deleteCustomVoice({ ...args, client: mockVoiceClient }),
  });

  try {
    const cloneRes = await fetch(`${baseUrl}/api/voices/clone`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        displayName: 'Studio Clone',
        sourceAudioBase64: sampleB64,
        consentAudioBase64: sampleB64,
        languageCode: 'ml-IN',
        store: false,
      }),
    });
    assert.equal(cloneRes.status, 201);
    const cloneBody = await cloneRes.json();
    assert.equal(cloneBody.voice.id, 'voicekey_temp456');

    const designRes = await fetch(`${baseUrl}/api/voices/design`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        displayName: 'Warm Prompt',
        description: 'Calm storyteller',
      }),
    });
    assert.equal(designRes.status, 201);

    const listRes = await fetch(`${baseUrl}/api/voices/custom`);
    assert.equal(listRes.status, 200);
    const listBody = await listRes.json();
    assert.equal(listBody.voices.length, 1);

    const delRes = await fetch(`${baseUrl}/api/voices/voice_clone123`, {
      method: 'DELETE',
    });
    assert.equal(delRes.status, 200);
  } finally {
    server.close();
  }
});
