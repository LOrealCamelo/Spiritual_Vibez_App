# OpenRouter setup for Tarot combined readings

The spread endpoint has a useful card-aware interpretation even when no language-model provider is configured. To enable an optional live LLM interpretation, add the API key to the **Render backend service environment**, never to frontend JavaScript, mobile source, GitHub, or a committed .env file.

## Render environment variables

- `OPENROUTER_API_KEY`: your private OpenRouter API key.
- `OPENROUTER_MODEL`: optional. Defaults to `openrouter/free`, which routes to an available free model. The backend accepts only `openrouter/free` or model IDs ending in `:free`; a paid model slug is automatically reset to the free router.
- `OPENROUTER_SITE_URL`: optional public app URL used as the request referer.

After saving environment changes, redeploy the Render backend. The frontend does not need a separate API key or a Netlify environment variable.

## Free usage notes

OpenRouter's free model variants currently allow up to 20 requests per minute and 50 requests per day without a credit purchase. The free router is intended for low-volume experimentation; it can choose different free models as availability changes, so response quality may vary. If a free provider is busy, the app falls back to its local card-by-card interpretation rather than switching to a paid model.

The backend never automatically falls back to paid models. Review OpenRouter's current [free-model list](https://openrouter.ai/collections/free-models/) and [rate-limit documentation](https://openrouter.ai/docs/api-reference/limits) before enabling it.

## Privacy and safety

The Tarot prompt contains only the selected spread name, the optional question entered for that reading, each card's name/orientation/position, and the app's card meanings. Do not enter identifying or highly sensitive personal information in a Tarot question. The API key stays server-side in Render.
