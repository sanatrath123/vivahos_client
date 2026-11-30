# VivahOS Client

## Local setup

Use Node.js 20.19+ on the 20.x line, or Node.js 22.12 or later, with npm. Run these commands from the client repository.
If the checkout lives in WSL, run them from a WSL shell with Linux Node.js so Vite and Tailwind use the correct native dependencies.

```sh
npm ci
npm run dev
```

Open the local URL Vite prints. The root page displays a VivahOS heading and exercises the React and Tailwind setup. The scaffold starts without a server or environment variables.

`.env.example` contains public placeholders for upcoming API and Google sign-in work. Vite exposes `VITE_` variables to the browser, so keep secrets out of them.

## Verification

```sh
npm run typecheck
npm run build
npm run preview
```

The build writes static assets to `dist/`. Open the URL printed by the preview command to check the production build locally.
