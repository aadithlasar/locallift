# LocalLift: bilingual social posts for local businesses

**Live app:** https://locallift-989990732588.asia-south1.run.app
**Repository:** https://github.com/aadithlasar/locallift

## Problem

Home bakers, kirana stores, salons and tailors sell mostly through Instagram and WhatsApp, but few have time or budget to write good promotions in English and their customers' language.

## Solution

The owner enters a business name, product, price and offer, then picks a language and tone. LocalLift returns:

- an Instagram caption and a WhatsApp message, each in English and the chosen regional language (Marathi, Hindi, Gujarati, Kannada, Tamil, Telugu or Bengali);
- local hashtags, added with one tap;
- the best time to post;
- a 7-day post plan;
- an optional festival touch, such as Christmas.

Every result is editable and can be copied or shared through WhatsApp.

The repository also includes two new tools, which go live on the next deployment:

- **Order QR:** a WhatsApp order link and QR code for the owner's number. Customers press send themselves.
- **Review reply:** Gemini drafts an editable reply to a pasted Google review. LocalLift doesn't connect to Google accounts; the owner posts it.

## How it is built

A mobile-first page calls a Node.js/Express service on Google Cloud Run. It calls Gemini 3.8 Flash on Vertex AI with a strict JSON schema, using a service account and no API keys. Inputs are validated and rate-limited.

## Impact

Professional, bilingual marketing for every small shop.
