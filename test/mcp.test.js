const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const os = require('node:os');
const path = require('node:path');

const { Client } = require('@modelcontextprotocol/sdk/client/index.js');
const {
  InMemoryTransport,
} = require('@modelcontextprotocol/sdk/inMemory.js');
const {
  StreamableHTTPClientTransport,
} = require('@modelcontextprotocol/sdk/client/streamableHttp.js');

const { createApp } = require('../server');
const { createVoiceOverMcpServer } = require('../mcp-server');
const { ACCEPTANCE_TEST_SCRIPT } = require('../src/parser');
const { buildWavBuffer } = require('../src/wav');
const { synthesizeVoiceOver, suggestActingCues } = require('../src/tts');

async function createLinkedMcpClient(serverOptions) {
  const server = createVoiceOverMcpServer(serverOptions);
  const client = new Client({
    name: 'mcp-test-client',
    version: '1.0.0',
  });
  const [clientTransport, serverTransport] = InMemoryTransport.createLinkedPair();
  await Promise.all([
    server.connect(serverTransport),
    client.connect(clientTransport),
  ]);
  return {
    client,
    server,
    async close() {
      await client.close();
      await server.close();
    },
  };
}

test('MCP server exposes voiceover tools and catalog resource', async () => {
  const { client, close } = await createLinkedMcpClient();
  try {
    const toolsRes = await client.listTools();
    const names = toolsRes.tools.map((t) => t.name);
    assert.deepEqual(names.sort(), [
      'generate_malayalam_voiceover',
      'list_voice_options',
      'preview_script_beats',
      'suggest_acting_cues',
    ]);

    const resList = await client.listResources();
    assert.equal(
      resList.resources.some((r) => r.uri === 'voiceover://catalog'),
      true
    );

    const catalog = await client.readResource({ uri: 'voiceover://catalog' });
    const parsedCatalog = JSON.parse(catalog.contents[0].text);
    assert.equal(parsedCatalog.voices.length, 14);
    assert.equal(parsedCatalog.voiceStyles.length, 10);
  } finally {
    await close();
  }
});

test('MCP tools preview beats, auto-direct cues, generate WAV to disk, and handle errors gracefully', async () => {
  const tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), 'vo-mcp-'));
  const fakeWav = buildWavBuffer(Buffer.alloc(4800), { sampleRate: 24000 });

  const { client, close } = await createLinkedMcpClient({
    outputDir: tmpDir,
    synthesizer: async (args) =>
      synthesizeVoiceOver({
        ...args,
        client: {
          models: {
            async generateContent() {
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
      }),
    director: async ({ script, voiceStyle }) =>
      suggestActingCues({
        script,
        voiceStyle,
        client: {
          models: {
            async generateContent() {
              return {
                text: `[softly, nostalgic] ${script}`,
              };
            },
          },
        },
      }),
  });

  try {
    const previewRes = await client.callTool({
      name: 'preview_script_beats',
      arguments: { script: ACCEPTANCE_TEST_SCRIPT },
    });
    assert.equal(Boolean(previewRes.isError), false);
    const preview = JSON.parse(previewRes.content[0].text);
    assert.equal(preview.segments.length, 2);

    const directRes = await client.callTool({
      name: 'suggest_acting_cues',
      arguments: {
        script: 'എല്ലാവരും ചിരിച്ചു... പക്ഷേ റഷീദ് ചിരിച്ചില്ല.',
        voiceStyle: 'emotional',
      },
    });
    assert.equal(Boolean(directRes.isError), false);
    const directed = JSON.parse(directRes.content[0].text);
    assert.match(directed.annotatedScript, /\[softly, nostalgic\]/);

    const genRes = await client.callTool({
      name: 'generate_malayalam_voiceover',
      arguments: {
        script: ACCEPTANCE_TEST_SCRIPT,
        voiceName: 'Algieba',
        voiceStyle: 'goosebump',
        language: 'ml-IN',
        outputPath: 'acceptance-test.wav',
      },
    });
    assert.equal(Boolean(genRes.isError), false);
    const genPayload = JSON.parse(genRes.content[0].text);
    assert.equal(genPayload.voiceName, 'Algieba');
    assert.equal(genPayload.voiceStyle, 'goosebump');
    assert.equal(genPayload.language, 'ml-IN');
    assert.equal(
      genPayload.filePath,
      path.join(tmpDir, 'acceptance-test.wav')
    );

    const written = await fs.readFile(genPayload.filePath);
    assert.equal(written.toString('ascii', 0, 4), 'RIFF');
    assert.equal(written.toString('ascii', 8, 12), 'WAVE');

    // Error path: cue-only script returns isError: true without crashing MCP server
    const errRes = await client.callTool({
      name: 'generate_malayalam_voiceover',
      arguments: { script: '[softly, nostalgic]' },
    });
    assert.equal(errRes.isError, true);
    assert.match(errRes.content[0].text, /No spoken Malayalam words found/i);
  } finally {
    await close();
    await fs.rm(tmpDir, { recursive: true, force: true });
  }
});

test('Express /mcp Streamable HTTP endpoint handles stateless MCP clients for Vercel hosting', async () => {
  const fakeWav = buildWavBuffer(Buffer.alloc(2400), { sampleRate: 24000 });
  const app = createApp({
    synthesizer: async (args) =>
      synthesizeVoiceOver({
        ...args,
        client: {
          models: {
            async generateContent() {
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
      }),
  });

  const httpServer = app.listen(0, '127.0.0.1');
  await new Promise((resolve) => httpServer.once('listening', resolve));

  const { port } = httpServer.address();
  const mcpUrl = new URL(`http://127.0.0.1:${port}/mcp`);
  const client = new Client({
    name: 'http-mcp-test-client',
    version: '1.0.0',
  });
  const transport = new StreamableHTTPClientTransport(mcpUrl);

  try {
    await client.connect(transport);
    const tools = await client.listTools();
    assert.equal(tools.tools.length, 4);

    const callRes = await client.callTool({
      name: 'generate_malayalam_voiceover',
      arguments: {
        script: ACCEPTANCE_TEST_SCRIPT,
        voiceName: 'Charon',
      },
    });
    assert.equal(Boolean(callRes.isError), false);
    const meta = JSON.parse(callRes.content[0].text);
    assert.equal(meta.voiceName, 'Charon');
    assert.equal(callRes.content[1].type, 'audio');
    assert.equal(callRes.content[1].mimeType, 'audio/wav');
  } finally {
    await transport.close().catch(() => {});
    await client.close().catch(() => {});
    httpServer.close();
  }
});
