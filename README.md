# Daily Brief

A mobile app that turns the day's trending news, across all topics, into a 5-minute briefing.
Built for early adopters on iPhone and Android.

## How it works

```
RSS feeds (Google News topics, BBC, NPR, Guardian, ...)
   -> digest/ job: fetch -> group articles about the same story -> rank by how many outlets cover it
   -> Claude Haiku 5.5 writes a headline, 2-3 sentence summary and "why it matters" per story
   -> out/digest.json, published to Supabase Storage 3 times a day by GitHub Actions
   -> app/ (Expo / React Native) downloads the JSON, caches it for offline reading
```

The app never calls the AI or the news feeds itself, so it is fast, cheap and holds no secrets.

## App (`app/`)

Expo SDK 58, Expo Router, TypeScript.

- **Today**: top 10 stories, plus topic tabs (World, Politics, Business, Tech, Science, Health, Sports, Entertainment)
- **Story**: full summary, why it matters, links to every source, share and save
- **Saved**: bookmarked stories, kept on the device
- **Settings**: topics to follow, and a daily local reminder ("Your briefing is ready")
- Dark mode follows the system setting

```bash
cd app
npm install
npx expo start          # scan the QR code with Expo Go on your phone
```

Without configuration the app shows built-in **sample stories**. To load the live digest, create `app/.env.local`:

```
EXPO_PUBLIC_DIGEST_URL=https://<project>.supabase.co/storage/v1/object/public/digest/latest.json
```

## Digest job (`digest/`)

```bash
cd digest
npm install
npm test                                   # clustering tests, no network needed
ANTHROPIC_API_KEY=... npm run digest       # writes out/digest.json
```

Settings (environment variables): `TOTAL_STORIES` (24), `PER_TOPIC_MIN` (2), `MAX_AGE_HOURS` (24),
`SUMMARY_MODEL` (`claude-haiku-5-5`), `DIGEST_OUT` (`out/digest.json`).

Feeds live in `digest/src/feeds.ts`. Summaries only use what the source headlines and snippets say, and every
story links back to the original reporting.

## Going live (one-time setup)

1. **Anthropic API key**: create one in the Claude Console and add it as the `ANTHROPIC_API_KEY` repository secret.
   At about 24 short summaries, 3 times a day, Haiku 5.5 costs well under $1 a month.
2. **Supabase** (free tier): create a project and a **public** Storage bucket named `digest`.
   Add `SUPABASE_URL` and `SUPABASE_SERVICE_KEY` (the service role key) as repository secrets.
3. Run the **Build daily digest** workflow once from the Actions tab, then set `EXPO_PUBLIC_DIGEST_URL` in the app.
4. Share with testers through Expo Go, or build with EAS (`npx eas-cli@latest build`) for TestFlight and Play internal testing.

## Next ideas

Audio version of the briefing, more languages and regions, server push notifications, and a "read more like this" feed.
