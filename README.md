# VivahOS Client

## Local setup

Use Node.js 20.19+ on the 20.x line, or Node.js 22.12 or later, with npm. Run these commands from the client repository.
If the checkout lives in WSL, run them from a WSL shell with Linux Node.js so Vite and Tailwind use the correct native dependencies.

```sh
npm ci
npm run dev
```

Open `http://localhost:5173` for local HTTP sign-in with the API at `http://localhost:3000`. Use the backend's localhost development mode. Outside local development, serve the client and API over trusted HTTPS behind the approved same-site proxy.

For a new checkout, copy `.env.example` to `.env` and set `VITE_API_ORIGIN` to the exact API origin without a trailing slash. Set `VITE_GOOGLE_CLIENT_ID` to the Google web client ID configured as `GOOGLE_CLIENT_ID` on the server. Register the exact frontend origin under the client's **Authorized JavaScript origins**, and set that same origin as the server's `FRONTEND_ORIGIN`. Use a Google account authorized for the OAuth app. Vite exposes `VITE_` variables to the browser, so keep secrets out of them.

Select **Continue with Google**, confirm that the workspace or setup entry appears, refresh, and then choose **Sign out**. Refresh again to confirm that the protected view returns to sign-in. If the Google button is missing, check the configuration message on the sign-in page. See the server README for proxy and cookie configuration.

## Verification

```sh
npm run typecheck
npm run build
npm run preview
```

The build writes static assets to `dist/`. Open the URL printed by the preview command to check the production build locally.
