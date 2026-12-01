if (!process.env.VERCEL) {
  try {
    require('dotenv').config({ quiet: true });
  } catch {
    // Ignore missing .env in serverless or restricted environments.
  }
}

const fs = require('node:fs');
const path = require('node:path');
const express = require('express');
const {
  StreamableHTTPServerTransport,
} = require('@modelcontextprotocol/sdk/server/streamableHttp.js');
const { createVoiceOverMcpServer } = require('./mcp-server');
const {
  DEFAULT_SCRIPT,
  ACCEPTANCE_TEST_SCRIPT,
  STORY_ARC_SAMPLE_SCRIPT,
  ENGLISH_SAMPLE_SCRIPT,
  parseScript,
  ScriptValidationError,
} = require('./src/parser');
const {
  DEFAULT_MODEL,
  DEFAULT_VOICE,
  DEFAULT_VOICE_STYLE,
  DEFAULT_LANGUAGE,
  CONSENT_PHRASE_EN,
  AVAILABLE_VOICES,
  AVAILABLE_VOICE_STYLES,
  AVAILABLE_LANGUAGES,
  AVAILABLE_MODELS,
  synthesizeVoiceOver,
  suggestActingCues,
  generateVoiceDemo,
  createClonedVoice,
  createPromptedVoice,
  listCustomVoices,
  deleteCustomVoice,
  TtsServiceError,
} = require('./src/tts');

/**
 * Create the Express application. Accepts optional custom service
 * implementations for deterministic testing.
 *
 * @param {{
 *   synthesizer?: typeof synthesizeVoiceOver,
 *   director?: typeof suggestActingCues,
 *   demoGenerator?: typeof generateVoiceDemo,
 *   voiceCloner?: typeof createClonedVoice,
 *   voiceDesigner?: typeof createPromptedVoice,
 *   customVoiceLister?: typeof listCustomVoices,
 *   voiceDeleter?: typeof deleteCustomVoice
 * }} [options]
 */
function createApp({
  synthesizer = synthesizeVoiceOver,
  director = suggestActingCues,
  demoGenerator = generateVoiceDemo,
  voiceCloner = createClonedVoice,
  voiceDesigner = createPromptedVoice,
  customVoiceLister = listCustomVoices,
  voiceDeleter = deleteCustomVoice,
} = {}) {
  const app = express();

  const publicDir = fs.existsSync(path.join(__dirname, 'public'))
    ? path.join(__dirname, 'public')
    : path.join(process.cwd(), 'public');

  app.use(express.json({ limit: '6mb' }));
  if (fs.existsSync(publicDir)) {
    app.use(express.static(publicDir));
  }

  app.get('/favicon.ico', (_req, res) => res.status(204).end());

  app.get('/', (_req, res, next) => {
    const indexPath = path.join(publicDir, 'index.html');
    if (fs.existsSync(indexPath)) {
      return res.sendFile(indexPath);
    }
    return next();
  });

  app.get('/api/health', (_req, res) => {
    const apiKeyConfigured = Boolean(
      (process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY || '').trim()
    );
    res.json({
      ok: true,
      apiKeyConfigured,
      defaultScript: DEFAULT_SCRIPT,
      acceptanceTestScript: ACCEPTANCE_TEST_SCRIPT,
      storyArcSampleScript: STORY_ARC_SAMPLE_SCRIPT,
      englishSampleScript: ENGLISH_SAMPLE_SCRIPT,
      defaultVoice: DEFAULT_VOICE,
      defaultVoiceStyle: DEFAULT_VOICE_STYLE,
      defaultLanguage: DEFAULT_LANGUAGE,
      defaultModel: DEFAULT_MODEL,
      voices: AVAILABLE_VOICES,
      voiceStyles: AVAILABLE_VOICE_STYLES,
      languages: AVAILABLE_LANGUAGES,
      models: AVAILABLE_MODELS,
      consentPhrase: CONSENT_PHRASE_EN,
    });
  });

  app.get('/api/voices/custom', async (_req, res) => {
    try {
      const voices = await customVoiceLister();
      return res.json({ voices });
    } catch {
      return res.json({ voices: [] });
    }
  });

  app.post('/api/voices/clone', async (req, res) => {
    try {
      const {
        displayName,
        sourceAudioBase64,
        consentAudioBase64,
        languageCode,
        store,
      } = req.body || {};
      const voice = await voiceCloner({
        displayName,
        sourceAudioBase64,
        consentAudioBase64,
        languageCode,
        store,
      });
      return res.status(201).json({ voice });
    } catch (err) {
      if (err instanceof TtsServiceError) {
        return res.status(err.statusCode).json({
          error: err.message,
          code: err.code,
          retryable: Boolean(err.retryable),
        });
      }
      return res.status(500).json({
        error: 'Unable to clone voice right now.',
        code: 'CLONE_ERROR',
        retryable: true,
      });
    }
  });

  app.post('/api/voices/design', async (req, res) => {
    try {
      const { displayName, description, baseVoice, languageCode } =
        req.body || {};
      const voice = await voiceDesigner({
        displayName,
        description,
        baseVoice,
        languageCode,
      });
      return res.status(201).json({ voice });
    } catch (err) {
      if (err instanceof TtsServiceError) {
        return res.status(err.statusCode).json({
          error: err.message,
          code: err.code,
          retryable: Boolean(err.retryable),
        });
      }
      return res.status(500).json({
        error: 'Unable to design custom voice right now.',
        code: 'DESIGN_ERROR',
        retryable: true,
      });
    }
  });

  app.delete('/api/voices/:voiceId', async (req, res) => {
    try {
      const result = await voiceDeleter({ voiceId: req.params.voiceId });
      return res.json(result);
    } catch (err) {
      if (err instanceof TtsServiceError) {
        return res.status(err.statusCode).json({
          error: err.message,
          code: err.code,
          retryable: Boolean(err.retryable),
        });
      }
      return res.status(500).json({
        error: 'Unable to delete custom voice.',
        code: 'DELETE_VOICE_ERROR',
        retryable: true,
      });
    }
  });

  app.post('/api/parse', (req, res) => {
    try {
      const parsed = parseScript(req.body?.script, {
        language: req.body?.language,
        voiceStyle: req.body?.voiceStyle,
      });
      res.json(parsed);
    } catch (err) {
      if (err instanceof ScriptValidationError) {
        return res.status(400).json({
          error: err.message,
          code: err.code,
          retryable: false,
        });
      }
      return res.status(500).json({
        error: 'Unable to parse script.',
        code: 'PARSE_ERROR',
        retryable: false,
      });
    }
  });

  app.post('/api/direct', async (req, res) => {
    try {
      const { script, voiceStyle, language } = req.body || {};
      const result = await director({ script, voiceStyle, language });
      return res.json(result);
    } catch (err) {
      if (err instanceof ScriptValidationError || err instanceof TtsServiceError) {
        return res.status(err.statusCode).json({
          error: err.message,
          code: err.code,
          retryable: Boolean(err.retryable),
        });
      }
      return res.status(500).json({
        error: 'Unexpected error while suggesting acting cues.',
        code: 'DIRECT_ERROR',
        retryable: true,
      });
    }
  });

  app.get('/api/voices/:voiceId/demo', async (req, res) => {
    try {
      const voiceName = req.params.voiceId;
      const model =
        typeof req.query.model === 'string' ? req.query.model : DEFAULT_MODEL;
      const language =
        typeof req.query.language === 'string'
          ? req.query.language
          : DEFAULT_LANGUAGE;
      const result = await demoGenerator({ voiceName, language, model });
      res.setHeader('Content-Type', 'audio/wav');
      res.setHeader('X-Demo-Cached', result.cached ? 'true' : 'false');
      res.setHeader('Cache-Control', 'public, max-age=86400');
      return res.send(result.wavBuffer);
    } catch (err) {
      if (err instanceof TtsServiceError) {
        return res.status(err.statusCode).json({
          error: err.message,
          code: err.code,
          retryable: Boolean(err.retryable),
        });
      }
      return res.status(500).json({
        error: 'Unable to load voice demo right now.',
        code: 'DEMO_ERROR',
        retryable: true,
      });
    }
  });

  app.post('/api/generate', async (req, res) => {
    try {
      const {
        script,
        voiceName,
        voiceStyle,
        language,
        model,
        reelPolish,
        bypassCache,
        format,
      } = req.body || {};
      const result = await synthesizer({
        script,
        voiceName,
        voiceStyle,
        language,
        model,
        reelPolish,
        bypassCache,
      });

      const prefix = String(result.language || '').startsWith('en-')
        ? 'english'
        : 'malayalam';
      const filename = `${prefix}-reel-vo-${Date.now()}.wav`;

      if (format === 'wav' || req.headers.accept === 'audio/wav') {
        res.setHeader('Content-Type', 'audio/wav');
        res.setHeader(
          'Content-Disposition',
          `attachment; filename="${filename}"`
        );
        return res.send(result.wavBuffer);
      }

      return res.json({
        audioBase64: result.wavBuffer.toString('base64'),
        mimeType: 'audio/wav',
        filename,
        durationSeconds: result.durationSeconds,
        sampleRate: result.sampleRate,
        channels: result.channels,
        bitsPerSample: result.bitsPerSample,
        polished: Boolean(result.polished),
        fallbackUsed: Boolean(result.fallbackUsed),
        cached: Boolean(result.cached),
        latencyMs: result.latencyMs || 0,
        voiceName: result.voiceName,
        voiceStyle: result.voiceStyle,
        language: result.language,
        languageLabel: result.languageLabel,
        model: result.model,
        segments: result.segments,
        spokenText: result.spokenText,
      });
    } catch (err) {
      if (err instanceof ScriptValidationError) {
        return res.status(err.statusCode).json({
          error: err.message,
          code: err.code,
          retryable: false,
        });
      }

      if (err instanceof TtsServiceError) {
        return res.status(err.statusCode).json({
          error: err.message,
          code: err.code,
          retryable: err.retryable,
        });
      }

      return res.status(500).json({
        error: 'Unexpected server error while synthesizing voice.',
        code: 'INTERNAL_ERROR',
        retryable: true,
      });
    }
  });

  app.post('/mcp', async (req, res) => {
    const mcpServer = createVoiceOverMcpServer({
      synthesizer,
      director,
      remote: true,
    });
    const transport = new StreamableHTTPServerTransport({
      sessionIdGenerator: undefined,
    });

    res.on('close', () => {
      transport.close().catch(() => {});
      mcpServer.close().catch(() => {});
    });

    try {
      await mcpServer.connect(transport);
      await transport.handleRequest(req, res, req.body);
    } catch (err) {
      if (!res.headersSent) {
        return res.status(500).json({
          jsonrpc: '2.0',
          error: {
            code: -32603,
            message: err?.message || 'Internal MCP server error',
          },
          id: null,
        });
      }
    }
  });

  app.get('/mcp', (_req, res) =>
    res.status(405).json({
      jsonrpc: '2.0',
      error: {
        code: -32000,
        message: 'Method not allowed. Use POST /mcp for stateless MCP requests.',
      },
      id: null,
    })
  );

  app.delete('/mcp', (_req, res) =>
    res.status(405).json({
      jsonrpc: '2.0',
      error: {
        code: -32000,
        message: 'Method not allowed on stateless MCP server.',
      },
      id: null,
    })
  );

  app.use((err, _req, res, _next) => {
    const status = Number(err?.status || err?.statusCode || 500);
    return res.status(status).json({
      error: err?.message || 'Unexpected server error.',
      code: 'SERVER_ERROR',
      retryable: status >= 500,
    });
  });

  return app;
}

const app = createApp();

if (require.main === module) {
  const port = Number(process.env.PORT) || 3000;
  app.listen(port, () => {
    const hasKey = Boolean(
      (process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY || '').trim()
    );
    console.log(`Malayalam Voice Studio running at http://localhost:${port}`);
    if (!hasKey) {
      console.warn(
        'Warning: GEMINI_API_KEY is not set. Add it to .env before generating audio.'
      );
    }
  });
}

app.createApp = createApp;
module.exports = app;
