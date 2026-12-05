import 'dotenv/config';
import { GoogleGenAI } from '@google/genai';
import { createApp } from './src/app.js';

const project = process.env.GOOGLE_CLOUD_PROJECT;
const location = process.env.GOOGLE_CLOUD_LOCATION || 'global';
const model = process.env.GEMINI_MODEL || 'gemini-3.8-flash';

if (!project) {
  console.error(
    'Missing GOOGLE_CLOUD_PROJECT. Set it in .env locally or with --set-env-vars on Cloud Run (see PREP.md).'
  );
  process.exit(1);
}

// Gemini on Vertex AI via Application Default Credentials: no API key.
// Locally ADC comes from `gcloud auth application-default login`; on Cloud Run from the service account.
const ai = new GoogleGenAI({ vertexai: true, project, location });

const PORT = Number(process.env.PORT) || 8080;
const HOST = '0.0.0.0';

createApp({ ai, model }).listen(PORT, HOST, () => {
  console.log(`LocalLift listening on http://${HOST}:${PORT} (Vertex AI ${project}, ${location}, ${model})`);
});
