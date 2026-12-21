# Ultron and Jarvis v3.1

Cloudflare Worker voice assistant. The server handles model selection and fallback. The client handles microphone capture, playback, optional camera frames and local commands.

## Setup

1. Use the bundled index.mjs as the Worker entry point. The included wrangler.toml targets ultron-professor. Change the name before deploying to a separate Worker.
2. Bind Workers AI as AI. Set ULTRON_PASSWORD as a secret in the Cloudflare dashboard. Keep all configured secrets when updating an existing Worker.
3. Open the HTTPS Worker address, sign in, grant microphone permission and keep the tab visible. Switch assistants in Settings. Camera use is optional. One resized frame accompanies each voice question while live vision is active.

## Optional secrets

- GEMINI_API_KEY and GEMINI_API_KEY_2 enable Gemini fallback and multilingual Charon speech. A second key handles authentication failures. Service limits apply.
- ORCAROUTER_API_KEY enables Jarvis chat. NVIDIA_API_KEY enables explicit Ultron requests with session consent under Data sharing.
- OPENWEATHER_API_KEY and TMDB_API_KEY enable weather and movie lookups.
- SUPABASE_URL and SUPABASE_SECRET_KEY enable saved notes. Review ultron-memory.sql and run it once in a new Supabase project. People using the same password share each assistant's notes.
- IDRIVE_E2_ACCESS_KEY_ID, IDRIVE_E2_SECRET_ACCESS_KEY, IDRIVE_E2_BUCKET and IDRIVE_E2_REGION enable note backups.

Keep secrets in Cloudflare. This archive contains no production credentials or user data. Tests use dummy credentials and simulated services.

## Rebuild and test

Use Python 3 and Node.js 24. From this directory run

    python3 build.py
    for test in test*.mjs; do node "$test" || exit 1; done

Edit worker.mjs and ui.html before rebuilding. The build embeds ultron-hud.webp and aws4fetch.js in index.mjs. Deployment is separate from testing.

## Credits

Web port inspired by https://github.com/AbuZar-Ansarii/Ultron. See application credits and aws4fetch.LICENSE. Book metadata from Open Library. Weather data from OpenWeather. This product uses the TMDB API but is not endorsed or certified by TMDB.
