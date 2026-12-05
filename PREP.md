# Remaining manual steps (before/at the hackathon)

Installed tonight:
- Node.js 24 side by side in `~/.local/opt/node-24` (default `node` stays v18). Per Terminal: `export PATH="$HOME/.local/opt/node-24/bin:$PATH"`.
- Google Cloud CLI in `~/google-cloud-sdk`, run via `~/.local/bin/gcloud` (wrapper uses Homebrew Python 3.11).
- Docker Desktop engine is running.

LocalLift uses **Gemini on Vertex AI with Application Default Credentials (ADC)**. Your organisation's policy disallows API keys, so there is no Gemini API key anywhere. The policy may also block service-account key creation; that is fine, no key or credential JSON file is needed.

1. **Sign in to Google Cloud** (user account, plus ADC for local runs)
   ```sh
   gcloud auth login
   gcloud auth application-default login
   ```
2. **Pick or create a GCP project with billing linked** (Cloud Console > Billing > Link a billing account), then:
   ```sh
   gcloud config set project PROJECT_ID
   gcloud auth application-default set-quota-project PROJECT_ID
   gcloud services enable aiplatform.googleapis.com run.googleapis.com cloudbuild.googleapis.com artifactregistry.googleapis.com
   ```
   Gemini on Vertex AI needs an **eligible paid billing account**. If calls fail with `403 … Access requires an eligible paid billing account`, open Billing in the Cloud Console and upgrade a Free Trial account to a full account, or link the project to the event-credit billing account.
3. **Local config**: in `.env` set `GOOGLE_CLOUD_PROJECT=PROJECT_ID` (keep `GOOGLE_CLOUD_LOCATION=global`; the Gemini 3 models are served only from the global endpoint). The server refuses to start without the project. Then test a real Gemini call with the `curl` example in README.md (a 502 means ADC, project, billing or the Vertex AI API isn't set up yet).
4. **Create the public GitHub repo** and push this folder (`.env`, `node_modules` and credential JSON files are ignored):
   ```sh
   git init && git add . && git commit -m "LocalLift starter"
   gh repo create locallift --public --source . --push
   ```
5. **Deploy to Cloud Run** (when the app is ready) with a dedicated service account that can call Vertex AI:
   ```sh
   gcloud iam service-accounts create locallift-run
   gcloud projects add-iam-policy-binding PROJECT_ID \
     --member="serviceAccount:locallift-run@PROJECT_ID.iam.gserviceaccount.com" \
     --role=roles/aiplatform.user
   gcloud run deploy locallift --source . --region asia-south1 --allow-unauthenticated \
     --service-account locallift-run@PROJECT_ID.iam.gserviceaccount.com \
     --set-env-vars GOOGLE_CLOUD_PROJECT=PROJECT_ID,GOOGLE_CLOUD_LOCATION=global
   ```
