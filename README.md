# LocalLift

**Live app:** https://locallift-989990732588.asia-south1.run.app  
**Repository:** https://github.com/aadithlasar/locallift

LocalLift turns a small shop's offer into ready-to-post marketing copy in about 15 seconds. It writes an **Instagram caption** and a **WhatsApp message**, each in **English and an Indian language** (Marathi by default, plus Hindi, Gujarati, Kannada, Tamil, Telugu and Bengali). It also suggests hashtags, the best time to post, and a 7-day post plan.

Built with Node.js 24 + Express, Gemini on Vertex AI (Application Default Credentials, no API key) and Google Cloud Run.

## Features

- A simple form: business name, product/service, description, price, offer, language, tone (Friendly, Festive, Premium, Fun). **Try example** fills in a home baker's weekend cake offer.
- A festival chip suggests the nearest fixed-date festival (for example Christmas 🎄 in December). Turn it off to leave festivals out.
- One structured-JSON Gemini call returns everything. The results have three tabs:
  - **Instagram:** English and regional captions in editable text boxes, with character counts, Copy and Share, plus tap-to-add hashtag chips.
  - **WhatsApp:** English and regional messages with Copy, Share and **Share on WhatsApp** (opens `wa.me` with the text).
  - **Week plan:** 7 dated post ideas you can swipe through.
- Loading progress with skeleton cards, friendly error and retry states, and a sticky Regenerate bar. It works on mobile and respects `prefers-reduced-motion`.
- Safety:
  - Inputs are validated and length-limited (10 KB body limit), and language, tone and festival must come from fixed lists.
  - Requests are limited to 15 per minute per client.
  - Gemini output is rendered as text only, behind a strict Content Security Policy.
  - Internal errors are never sent to the browser.

## Run locally

Node 24 is installed side by side in `~/.local/opt/node-24` (the laptop's default `node` stays v18), so activate it in each new Terminal:

```sh
cd ~/Documents/GDG-Hackathon
export PATH="$HOME/.local/opt/node-24/bin:$PATH"   # node -v → v24.x
npm install
cp .env.example .env      # set GOOGLE_CLOUD_PROJECT=gdg-hackathon-516718, GOOGLE_CLOUD_LOCATION=global
gcloud auth application-default login                # once; no API key needed
npm start                 # or: npm run dev (restarts on changes)
```

Open http://localhost:8080 and tap **Try example → ✨ Create my posts**. The health check is at http://localhost:8080/healthz.

Run the tests (Gemini is mocked, so no cloud access is needed):

```sh
npm test
```

## API

- `GET /api/options` returns the languages, tones, field limits and suggested festival.
- `POST /api/generate` takes JSON `businessName` and `product` (both required), plus optional `description`, `price`, `offer`, `language` (default `Marathi`), `tone` (default `Friendly`) and `festival` (empty for none). It returns `instagram` and `whatsapp` (each with `english` and `regional`), plus `hashtags`, `bestTime` and `weekPlan`.

```sh
curl -s -X POST localhost:8080/api/generate -H 'Content-Type: application/json' \
  -d '{"businessName":"Sweet Crumbs by Priya","product":"Homemade celebration cakes","price":"₹650 per kg","offer":"10% off weekend orders placed by Friday","language":"Marathi","festival":"Christmas"}'
```

A `502` response means Gemini couldn't be reached; the server log shows the real reason. A `403 … eligible paid billing account` error means the project's billing account must be a paid (non-trial) account; see PREP.md.

## Configuration

| Variable | Default | Notes |
| --- | --- | --- |
| `GOOGLE_CLOUD_PROJECT` | (required) | The server exits at startup without it. |
| `GOOGLE_CLOUD_LOCATION` | `global` | The Gemini 3 models are served from the global endpoint only. |
| `GEMINI_MODEL` | `gemini-3.8-flash` | Optional override. |
| `PORT` | `8080` | Cloud Run sets this. |

## Credentials

There is no API key; the organisation's policy disallows them. Gemini runs on Vertex AI using Application Default Credentials: your `gcloud auth application-default login` locally, and the `locallift-run` service account (`roles/aiplatform.user`) on Cloud Run. `.env` and credential JSON files are git- and docker-ignored, so the image never contains credentials.

## Docker and Cloud Run

```sh
docker build -t locallift .
docker run --rm -p 8080:8080 -e GOOGLE_CLOUD_PROJECT=gdg-hackathon-516718 -e GOOGLE_CLOUD_LOCATION=global locallift
# Serves the UI. Real Gemini calls need credentials, so test those on Cloud Run.
```

Deploy (run from your own Terminal):

```sh
gcloud run deploy locallift --source . --region asia-south1 --allow-unauthenticated \
  --service-account locallift-run@gdg-hackathon-516718.iam.gserviceaccount.com \
  --set-env-vars GOOGLE_CLOUD_PROJECT=gdg-hackathon-516718,GOOGLE_CLOUD_LOCATION=global
```

The remaining manual steps are listed in [PREP.md](PREP.md). The UI design references are in `design/`.
