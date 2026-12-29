![Ultron and Jarvis v3.10.0 with a red and cyan voice waveform](assets/voice.svg)

# Ultron and Jarvis v3.10.0

Talk to either assistant from your browser. Switch between **Ultron** and **Jarvis** in Settings. The Cloudflare Worker chooses a model and handles fallback automatically.

[Setup](#setup) · [Optional services](#optional-services) · [Build and test](#build-and-test) · [Credits](#credits)

## Voice modes

Say “Goodbye” or “குட் பை” to stop listening, camera capture, speech, and the active timer. This clears the current conversation and Replay while preserving saved notes and sign-in. The paused state persists on this browser until you start again. Ultron Live uses Google input transcription for this command.

Settings → Voice emotion → Auto is the default for both assistants. Standard voice selects calm, happy, caring, warm or firm delivery for each reply using the words and conversation context. Manual selections are separate for each assistant until reload. Ultron Live receives ongoing delivery instructions when the session starts. No emotion classifier or extra voice-analysis service is used.

Selecting an assistant changes the HUD portrait and male voice together. Ultron uses Orion in English and Charon in Tamil. Jarvis uses Apollo in English and Puck in Tamil. If English speech is unavailable, each assistant uses its own multilingual voice.

Choose **Automatic**, **Tamil**, or **English** in Settings. Standard voice supports search, saved notes, camera questions and confirmed device commands. Ask for “Full details” after a search summary. If speech is unavailable, keep this tab open and use Replay. Ultron uses recent response times to choose among suitable models.

For a separate conversation, choose Ultron in Settings, then tap **Ultron → Start Live**. The Worker issues a single-use token. Your microphone streams directly to Google until you stop or disconnect, including while Ultron speaks. Gemini quota and project billing apply. Live has no search, saved notes, camera, replay or device commands. If the connection fails, repeat the question in standard voice.

See the [Android companion](companion/README.md) for installation and app shortcuts.

## Setup

1. **Choose the Worker.** Use `index.mjs` as the entry point. The bundled `wrangler.toml` targets `ultron-professor`. Change the name before deploying to a separate Worker.
2. **Configure Cloudflare.** Bind Workers AI as `AI` and add `ULTRON_PASSWORD` as a secret in the Cloudflare dashboard. Preserve existing secrets when updating a Worker.
3. **Deploy and sign in.** Deploy the Worker, open its HTTPS address, and enter your password. Allow microphone access and keep the tab visible while speaking.

### What the browser sends

The browser handles microphone capture, audio playback and local commands. The camera is optional. When **Live vision** is active, the browser sends one resized camera frame with each voice question.

## Optional services

Keep secrets in Cloudflare. Enable only the services you plan to use.

| Feature | Cloudflare settings |
| --- | --- |
| Google results through Serper | `SERPER_API_KEY` sends search terms to Serper. |
| Gemini Live, fallback and multilingual Charon and Puck speech | `GEMINI_API_KEY` and an optional second key, `GEMINI_API_KEY_2`, for authentication failures. Service limits apply. |
| Jarvis chat | `ORCAROUTER_API_KEY` |
| NVIDIA for Ultron | `NVIDIA_API_KEY`. Requires an explicit request and session consent under **Data sharing**. |
| Weather | `OPENWEATHER_API_KEY` |
| Movie details | `TMDB_API_KEY` |

### Saved notes and backups

**Shared access matters.** People who use the same password share the notes for each assistant.

- **Supabase** — Review `ultron-memory.sql` and run it once in a new Supabase project. Set `SUPABASE_URL` and `SUPABASE_SECRET_KEY`.
- **IDrive e2 backups** — Set `IDRIVE_E2_ACCESS_KEY_ID`, `IDRIVE_E2_SECRET_ACCESS_KEY`, `IDRIVE_E2_BUCKET` and `IDRIVE_E2_REGION`.

## Build and test

Use **Python 3** and **Node.js 24**. Edit `worker.mjs` and `ui.html`, then run these commands from the project directory.

```bash
python3 build.py
for test in test*.mjs; do node "$test" || exit 1; done
```

The build embeds `assets/sentinel.webp and assets/aide.webp` and `aws4fetch.js` in `index.mjs`. Tests use dummy credentials and simulated services. Deployment is a separate step. The project archive contains no production credentials or user data.

## Credits

The web port draws inspiration from [AbuZar-Ansarii/Ultron](https://github.com/AbuZar-Ansarii/Ultron). See the application credits and `aws4fetch.LICENSE`.

Open Library provides book metadata. OpenWeather provides weather data. This product uses the TMDB API but is not endorsed or certified by TMDB.

## Solar System Live

In standard voice, ask Ultron or Jarvis “Tell me about Mars”, then “Full details”. Try “செவ்வாய் பற்றி சொல்லுங்கள்”, “Solar wind”, “Kp index”, or “Andromeda galaxy”. Say “Open Solar System Live” and confirm, or tap the Solar System header for the [3D viewer](https://mraprguild-solar-system-live.vercel.app/).

The Worker includes reference descriptions from Solar System Live 3.2. Requests to that site contain only a feed selector, object ID or catalog code. It accepts planetary data up to 20 minutes old and solar wind and Kp data up to 30 minutes old. Readings are given in UTC. Slow or missing feeds trigger an availability notice. The separate Ultron Live conversation does not call these tools.
