# LocalLift: bilingual social posts for local businesses

**Live app:** https://locallift-989990732588.asia-south1.run.app
**Repository:** https://github.com/aadithlasar/locallift

## Problem

India's home bakers, kirana stores, salons and tailors sell mostly through Instagram and WhatsApp. Few of them have the time, confidence or budget to write good promotions, especially in both English and their customers' own language. Posts end up rushed, inconsistent or never sent.

## Solution

LocalLift turns a short description of an offer into ready-to-post marketing in about 15 seconds. The owner enters a business name, product, price and offer, then chooses a language and a tone. LocalLift returns:

- an Instagram caption and a WhatsApp message, each in English and the chosen regional language (Marathi, Hindi, Gujarati, Kannada, Tamil, Telugu or Bengali);
- relevant local hashtags, added with one tap;
- the best time to post on each channel;
- a 7-day post plan that builds up to the offer;
- an optional festival touch, such as Christmas, based on the date.

Every result is editable and can be copied, shared, or sent directly through WhatsApp. There are no accounts or setup.

## How it is built

A mobile-first web page calls a Node.js/Express service on Google Cloud Run. The service makes one request to Gemini 3.8 Flash on Vertex AI with a strict JSON schema, using a dedicated service account and no API keys. Inputs are validated and rate-limited, and internal errors are never shown to users.

## Impact

LocalLift gives any small shop professional, bilingual marketing in seconds, helping local businesses reach more customers.
