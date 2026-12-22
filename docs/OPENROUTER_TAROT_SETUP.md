# OpenRouter setup for live Tarot interpretations

The **Interpret all my cards** action is designed to request a fresh LLM interpretation for the exact cards drawn, their upright/reversed orientations, each spread position and its question, and the querent's optional question. To get that live interpretation, the Render backend must have an OpenRouter API key. Without it, the app clearly labels and displays its local card-by-card fallback instead of implying that an LLM answered.

## 1. Create an OpenRouter API key

Create an account and generate a key at [OpenRouter API Keys](https://openrouter.ai/keys). The app uses the OpenRouter chat-completions API and the free-model router; a separate paid-model subscription is not required for the free tier.

## 2. Add the key to Render

In the **Spiritual Vibez backend web service** on Render, open Environment and add:

- `OPENROUTER_API_KEY`: your private OpenRouter API key.
- `OPENROUTER_MODEL`: optional; defaults to `openrouter/free`. The backend accepts only `openrouter/free` or model IDs ending in `:free`. A paid model slug is automatically reset to the free router.
- `OPENROUTER_SITE_URL`: optional; defaults to the app's public URL for the request referer.

Never put the API key in frontend JavaScript, mobile source, GitHub, a public file, or a committed `.env` file. Do not paste the key into ChatGPT or a pull request.

Save the Render environment change and redeploy the backend when you are ready. The frontend does not need a separate API key or a Netlify environment variable.

## 3. Free-tier limits and fallback behavior

OpenRouter currently documents 20 requests per minute and 50 free-model requests per day for accounts that have not purchased at least $10 in credits. The higher daily ceiling requires that purchase; this app does not require it and does not automatically select paid models. See the current [free-model list](https://openrouter.ai/collections/free-models/) and [rate-limit documentation](https://openrouter.ai/docs/api-reference/limits).

The `openrouter/free` router can choose among currently available free models, so response style and latency may vary. If the key is missing, the provider is unavailable, or the free tier is rate-limited, the result identifies itself as a local fallback. The UI displays which mode produced the reading.

## Privacy and safety

The prompt sends the selected spread name and description, the optional question, and the drawn cards' names, orientations, positions, position questions, meanings, elements, decans, and mantras. Do not enter identifying or highly sensitive personal information in a Tarot question. The API key remains server-side in Render.
