# KathaVoice — Malayalam Storytelling Reel Voice Studio

A mobile-friendly Malayalam voice-over app powered by **Gemini Text-to-Speech** (`gemini-3.8-flash-tts`), built for storytelling reels. Paste any Malayalam script with free-form acting directions in `[square brackets]`, generate one continuous voice-over take with a consistent warm male Kerala Malayalam narrator (`Charon`), play/replay it in the browser, and download the studio `.wav` file.

## Setup

1. Install dependencies:

   ```bash
   npm install
   ```

2. Create a `.env` file in the project root (copied from `.env.example`) and add your free Google AI Studio key from [aistudio.google.com](https://aistudio.google.com/):

   ```env
   GEMINI_API_KEY=your_gemini_api_key_here
   PORT=3000
   ```

   The API key is read strictly on the server and is never exposed to the browser.

3. Start the server:

   ```bash
   npm start
   ```

4. Open `http://localhost:3000` on desktop or mobile.

## Testing

Run the automated unit & API integration tests:

```bash
npm test
```

## Deploy to Vercel

This project includes [vercel.json](vercel.json) configured for Express ([server.js](server.js)) with `maxDuration: 60` and static assets served from `public/`.

1. Push the repository to GitHub (`.env` is gitignored — never commit your key) or deploy via the Vercel CLI:
   ```bash
   npx vercel
   ```
2. In your Vercel project **Settings → Environment Variables**, add:
   - `GEMINI_API_KEY` = your Google AI Studio key
3. Deploy to production (`npx vercel --prod` or push to `main`).


## Connect to Claude or Antigravity (MCP Server)

### Option A — Remote Hosted MCP (`https://<your-vercel-domain>/mcp`)

Your deployed Express server exposes a stateless Streamable HTTP MCP endpoint at `/mcp`:

- **Antigravity** (`~/.gemini/config/mcp_config.json`):
  ```json
  {
    "mcpServers": {
      "malayalam-voiceover": {
        "url": "https://reel-audio-seven.vercel.app/mcp"
      }
    }
  }
  ```
- **Claude Code** (`.mcp.json` or `claude mcp add --transport http malayalam-voiceover https://reel-audio-seven.vercel.app/mcp`)

### Option B — Local Stdio MCP (Saves `.wav` directly to `outputs/`)

You can also run [mcp-server.js](mcp-server.js) locally inside **Claude Desktop** (`%APPDATA%\Claude\claude_desktop_config.json`), **Claude Code** (`.mcp.json`), or **Antigravity**:

```json
{
  "mcpServers": {
    "malayalam-voiceover": {
      "command": "node",
      "args": ["D:\\Voice-Over\\mcp-server.js"],
      "env": {
        "GEMINI_API_KEY": "your_gemini_api_key_here"
      }
    }
  }
}
```

Exposed MCP tools & resource:
- `list_voice_options` — lists all 14 narrator voices, 10 storytelling styles, models, and `[pause]`/`[sigh]` tags
- `preview_script_beats` — parses `[acting cues]` and estimates reel duration
- `suggest_acting_cues` — auto-directs cues on raw Malayalam scripts without altering words
- `generate_malayalam_voiceover` — generates a 24 kHz `.wav` file on disk in `outputs/`
- `voiceover://catalog` — JSON resource with full voice, style, and sample metadata

