# Tank Cubes server

Cloudflare Worker plus one SQLite Durable Object per room. Stay on the Workers Free plan: hibernatable WebSockets, no paid add-ons.

## Local

```
npm install
npx wrangler dev --ip 127.0.0.1 --port 8787 --var ALLOW_DEBUG:1
```

Health: `http://127.0.0.1:8787/health`

The browser client should be opened with `?server=http://127.0.0.1:8787`.

Do not deploy until a later run has a Cloudflare API token and account ID.
