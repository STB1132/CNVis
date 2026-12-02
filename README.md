# CNV Explorer

CNV Explorer is a browser-only React app. Variants and custom tracks are saved in
the current browser's local storage. There is no account, sync, or backend;
clearing browser data or switching browsers/devices removes or will not include
those saved items. Data is stored unencrypted in the browser, so avoid using a
shared device. Previously saved Base44 data is not automatically imported.

## Run locally

Install Node.js, then run from the project directory:

```bash
npm install
npm run dev
```

Open the local URL printed by Vite. Create a production build with:

```bash
npm run build
```

## Deploy with Netlify

Import the GitHub repository in Netlify and set:

- Build command: `npm run build`
- Publish directory: `dist`

Netlify will build and publish each push to the connected branch. No backend or
environment variables are required for browser-only storage.
