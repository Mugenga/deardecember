# Dear December

This standalone React and Vite app uses the Christmas module in the sibling `aura-back` repository.

## Local development

Run `npm install` and `npm run dev` in this folder. Open `http://localhost:5173`. Vite forwards `/api` to the backend at `http://127.0.0.1:3100`. Use the same origin in `CHRISTMAS_FRONTEND_URL` on the backend. See `aura-back/docs/dear-december.md` for backend settings and test options.

## Deployment

Run `npm run build` and serve `dist` at `https://deardecember.app`. Forward `/api/v1/christmas/*` to the backend before the SPA fallback. Keep the path, cookies and origin intact. This setup keeps login cookies on the frontend domain.

For a separate API host, set `VITE_CHRISTMAS_API` to the full HTTPS API base including `/api/v1/christmas` before building. Browsers can block third-party cookies on unrelated domains. Never put provider keys or the payout account in frontend settings.

Check that `/api/v1/christmas/config` returns JSON with the expected brand, limits and season. A 503 with `CHRISTMAS_DISABLED` means the backend module needs to be enabled. An HTML response usually indicates that the SPA fallback handled the API request.
