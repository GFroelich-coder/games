# Tank Cubes server

Cloudflare Worker plus one SQLite Durable Object per room. Stay on the Workers Free plan: hibernatable WebSockets, no paid add-ons.

## Local

```
npm install
npx wrangler dev --ip 127.0.0.1 --port 8787 --var ALLOW_DEBUG:1
```

Health: `http://127.0.0.1:8787/health`

The browser client should be opened with `?server=http://127.0.0.1:8787`.

## Deploy

`npm run deploy` bundles the shared sim and runs `wrangler deploy`.

Wrangler needs:

- `CLOUDFLARE_API_TOKEN` with Workers Scripts:Edit
- `CLOUDFLARE_ACCOUNT_ID` (the account id is already in `wrangler.toml`)

After deploy, put the real `https://tank-cubes-server.<subdomain>.workers.dev` URL in `tank-cubes/net-config.js`. Until that URL is real, the live client hides Host Online and Join with Code.
