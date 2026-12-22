require('dotenv').config({ quiet: true });

const fs = require('node:fs/promises');
const path = require('node:path');
const { z } = require('zod');
const { McpServer } = require('@modelcontextprotocol/sdk/server/mcp.js');
const {
  StdioServerTransport,
} = require('@modelcontextprotocol/sdk/server/stdio.js');

const {
  DEFAULT_SCRIPT,
  ACCEPTANCE_TEST_SCRIPT,
  STORY_ARC_SAMPLE_SCRIPT,
  ENGLISH_SAMPLE_SCRIPT,
  INLINE_VOCAL_TAGS,
  parseScript,
} = require('./src/parser');
const {
  DEFAULT_MODEL,
  DEFAULT_VOICE,
  DEFAULT_VOICE_STYLE,
  DEFAULT_LANGUAGE,
  AVAILABLE_VOICES,
  AVAILABLE_VOICE_STYLES,
  AVAILABLE_LANGUAGES,
  AVAILABLE_MODELS,
  synthesizeVoiceOver,
  suggestActingCues,
} = require('./src/tts');

const VOICE_IDS = AVAILABLE_VOICES.map((v) => v.id);
const STYLE_IDS = AVAILABLE_VOICE_STYLES.map((s) => s.id);
const LANGUAGE_IDS = AVAILABLE_LANGUAGES.map((l) => l.id);
const MODEL_IDS = AVAILABLE_MODELS.map((m) => m.id);
const DEFAULT_OUTPUT_DIR = path.join(__dirname, 'outputs');

function toolError(message) {
  return {
    content: [{ type: 'text', text: message }],
    isError: true,
  };
}

function toolJson(data) {
  return {
    content: [{ type: 'text', text: JSON.stringify(data, null, 2) }],
  };
}

/**
 * Resolve a safe .wav output path. Relative filenames are placed inside outputDir.
 *
 * @param {string | undefined} requestedPath
 * @param {string} outputDir
 * @returns {string}
 */
function resolveOutputWavPath(requestedPath, outputDir) {
  if (!requestedPath || !requestedPath.trim()) {
    return path.join(outputDir, `malayalam-reel-vo-${Date.now()}.wav`);
  }

  const trimmed = requestedPath.trim();
  const withExt = trimmed.toLowerCase().endsWith('.wav')
    ? trimmed
    : `${trimmed}.wav`;

  return path.isAbsolute(withExt)
    ? withExt
    : path.resolve(outputDir, withExt);
}

/**
 * Build an MCP server exposing Malayalam Voice-Over tools and resources.
 *
 * @param {{
 *   synthesizer?: typeof synthesizeVoiceOver,
 *   director?: typeof suggestActingCues,
 *   outputDir?: string,
 *   remote?: boolean
 * }} [options]
 */
function createVoiceOverMcpServer({
  synthesizer = synthesizeVoiceOver,
  director = suggestActingCues,
  outputDir = DEFAULT_OUTPUT_DIR,
  remote = false,
} = {}) {
  const server = new McpServer({
    name: 'malayalam-voiceover-studio',
    version: '1.0.0',
  });

  server.registerResource(
    'voiceover-catalog',
    'voiceover://catalog',
    {
      title: 'Malayalam Voice-Over Catalog',
      description:
        'Available Gemini TTS narrator voices, storytelling styles, inline pause/vocal tags, and sample scripts.',
      mimeType: 'application/json',
    },
    async () => ({
      contents: [
        {
          uri: 'voiceover://catalog',
          mimeType: 'application/json',
          text: JSON.stringify(
            {
              defaultVoice: DEFAULT_VOICE,
              defaultVoiceStyle: DEFAULT_VOICE_STYLE,
              defaultLanguage: DEFAULT_LANGUAGE,
              defaultModel: DEFAULT_MODEL,
              voices: AVAILABLE_VOICES,
              voiceStyles: AVAILABLE_VOICE_STYLES,
              languages: AVAILABLE_LANGUAGES,
              models: AVAILABLE_MODELS,
              inlineVocalTags: Array.from(INLINE_VOCAL_TAGS.keys()),
              sampleScripts: {
                default: DEFAULT_SCRIPT,
                acceptanceTest: ACCEPTANCE_TEST_SCRIPT,
                storyArc: STORY_ARC_SAMPLE_SCRIPT,
                english: ENGLISH_SAMPLE_SCRIPT,
              },
            },
            null,
            2
          ),
        },
      ],
    })
  );

  server.registerTool(
    'list_voice_options',
    {
      title: 'List Malayalam Narrator Voices & Styles',
      description:
        'List all supported Gemini TTS narrator voices, storytelling voice styles (calm, emotional, inspirational, goosebump, speech, conversational, poetic, suspense, witty, punchy, survival, comedy, documentary, viral-hook), models, and inline bracket tags like [pause] or [sigh]. Call this before generating audio if you are unsure which voice or style ID to pass.',
      annotations: { readOnlyHint: true },
    },
    async () =>
      toolJson({
        defaultVoice: DEFAULT_VOICE,
        defaultVoiceStyle: DEFAULT_VOICE_STYLE,
        defaultLanguage: DEFAULT_LANGUAGE,
        defaultModel: DEFAULT_MODEL,
        voices: AVAILABLE_VOICES,
        voiceStyles: AVAILABLE_VOICE_STYLES,
        languages: AVAILABLE_LANGUAGES,
        models: AVAILABLE_MODELS,
        inlineVocalTags: Array.from(INLINE_VOCAL_TAGS.keys()),
      })
  );

  server.registerTool(
    'preview_script_beats',
    {
      title: 'Preview Script Beats & Timing',
      description:
        'Parse a Malayalam or English script containing optional [acting cues] into sequential silent directions, arc roles (setup/turn/closing), resolved language, and estimated duration in seconds without calling Gemini.',
      inputSchema: {
        script: z
          .string()
          .min(1)
          .describe(
            'Malayalam or English script with optional [acting cues] in square brackets.'
          ),
        language: z
          .enum(LANGUAGE_IDS)
          .default(DEFAULT_LANGUAGE)
          .describe('Target language or auto-detect.'),
      },
      annotations: { readOnlyHint: true },
    },
    async ({ script, language }) => {
      try {
        const parsed = parseScript(script, { language });
        return toolJson(parsed);
      } catch (err) {
        return toolError(err.message || 'Unable to parse script.');
      }
    }
  );

  server.registerTool(
    'suggest_acting_cues',
    {
      title: 'Auto-Direct Acting Cues',
      description:
        'Use Gemini Flash to insert [acting cues] and [pause] directions into a Malayalam or English storytelling script for a chosen voice style while strictly preserving every original word and name verbatim.',
      inputSchema: {
        script: z
          .string()
          .min(1)
          .describe('Raw or lightly tagged Malayalam or English storytelling script.'),
        voiceStyle: z
          .enum(STYLE_IDS)
          .default(DEFAULT_VOICE_STYLE)
          .describe('Target storytelling mood for the suggested cues.'),
        language: z
          .enum(LANGUAGE_IDS)
          .default(DEFAULT_LANGUAGE)
          .describe('Script language or auto-detect.'),
      },
    },
    async ({ script, voiceStyle, language }) => {
      try {
        const result = await director({ script, voiceStyle, language });
        return toolJson(result);
      } catch (err) {
        return toolError(
          err.message || 'Failed to suggest acting cues for script.'
        );
      }
    }
  );

  server.registerTool(
    'generate_malayalam_voiceover',
    {
      title: 'Generate Storytelling Voice-Over WAV (Malayalam & English)',
      description:
        'Synthesize a continuous single-take Malayalam or English voice-over performance using Gemini TTS, apply optional -15 LUFS reel loudness polish, save the resulting 24 kHz WAV file to disk, and return its file path and timing metadata. Keep acting cues in [square brackets] so they steer delivery silently without being spoken.',
      inputSchema: {
        script: z
          .string()
          .min(1)
          .describe(
            'Malayalam or English script with optional [acting cues] and [pause]/[sigh] tags in square brackets.'
          ),
        voiceName: z
          .string()
          .min(1)
          .default(DEFAULT_VOICE)
          .describe(
            `Gemini prebuilt narrator voice (${VOICE_IDS.join(', ')}).`
          ),
        voiceStyle: z
          .enum(STYLE_IDS)
          .default(DEFAULT_VOICE_STYLE)
          .describe('Overall storytelling delivery preset.'),
        language: z
          .enum(LANGUAGE_IDS)
          .default(DEFAULT_LANGUAGE)
          .describe('Language override or auto-detect (ml-IN, en-IN, en-US, en-GB).'),
        model: z
          .enum(MODEL_IDS)
          .default(DEFAULT_MODEL)
          .describe('Gemini TTS model to use.'),
        reelPolish: z
          .boolean()
          .default(true)
          .describe('Apply broadcast loudness leveling and soft peak limiting.'),
        outputPath: z
          .string()
          .optional()
          .describe(
            'Optional .wav file path or filename. Relative paths are saved under the outputs/ folder.'
          ),
      },
    },
    async ({
      script,
      voiceName,
      voiceStyle,
      language,
      model,
      reelPolish,
      outputPath,
    }) => {
      try {
        const result = await synthesizer({
          script,
          voiceName,
          voiceStyle,
          language,
          model,
          reelPolish,
        });

        const metadata = {
          durationSeconds: result.durationSeconds,
          sampleRate: result.sampleRate,
          channels: result.channels,
          bitsPerSample: result.bitsPerSample,
          polished: Boolean(result.polished),
          fallbackUsed: Boolean(result.fallbackUsed),
          cached: Boolean(result.cached),
          voiceName: result.voiceName,
          voiceStyle: result.voiceStyle,
          language: result.language,
          model: result.model,
          spokenText: result.spokenText,
          segments: result.segments,
        };

        if (remote) {
          const prefix = String(result.language || '').startsWith('en-')
            ? 'english'
            : 'malayalam';
          return {
            content: [
              {
                type: 'text',
                text: JSON.stringify(
                  {
                    ...metadata,
                    filename: `${prefix}-reel-vo-${Date.now()}.wav`,
                    note: 'Generated via remote MCP endpoint; WAV audio is attached.',
                  },
                  null,
                  2
                ),
              },
              {
                type: 'audio',
                data: result.wavBuffer.toString('base64'),
                mimeType: 'audio/wav',
              },
            ],
          };
        }

        const filePath = resolveOutputWavPath(outputPath, outputDir);
        await fs.mkdir(path.dirname(filePath), { recursive: true });
        await fs.writeFile(filePath, result.wavBuffer);

        return toolJson({
          filePath,
          ...metadata,
        });
      } catch (err) {
        return toolError(
          err.message || 'Voice-over synthesis failed. Check GEMINI_API_KEY and retry.'
        );
      }
    }
  );

  return server;
}

async function main() {
  const server = createVoiceOverMcpServer();
  const transport = new StdioServerTransport();
  await server.connect(transport);
  console.error('Malayalam Voice-Over MCP server running on stdio');
}

if (require.main === module) {
  main().catch((err) => {
    console.error('Fatal MCP server error:', err);
    process.exit(1);
  });
}

module.exports = {
  createVoiceOverMcpServer,
  resolveOutputWavPath,
  DEFAULT_OUTPUT_DIR,
};
