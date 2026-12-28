# Deployment and maintenance

The application can serve the built frontend and API together over one HTTPS origin. The included Render blueprint is a template for an independent deployment. It contains no operator credentials.

## Configure a separate environment

Use a dedicated MongoDB replica set or Atlas database. Grant your service account only the access needed for its application database, and configure network access for your hosting environment. Store private settings in the host’s environment manager.

| Setting | Purpose |
| --- | --- |
| `NODE_ENV` | Set to `production` on the server. |
| `MONGO_URI` | Private connection string. The supplied Render startup check expects an Atlas SRV URI with database path `/forum_public_deployment`. |
| `CLIENT_ORIGIN` | Exact public HTTPS origin, without a path or trailing slash. |
| `SESSION_SECRET` | Unique random server secret. The blueprint generates a value. For manual setup, generate a separate one with the command below. |
| `COOKIE_SECURE` | Use `true` for HTTPS. |
| `TRUST_PROXY` | Match the number of trusted proxy hops for your host. |
| `MEDIA_STORAGE` | Use `mongodb` with the supplied blueprint. Disk mode needs a durable `UPLOAD_DIR`. |
| `ALLOW_DEMO_SEED` | Keep `false` for deployed environments. |
| `PUBLIC_BASE_URL` | Leave blank for same-origin serving. |
| `CF_ACCESS_TEAM_URL` and `CF_ACCESS_AUD` | Configure together to require an additional Cloudflare Access identity. |

```sh
node -e "console.log(require('node:crypto').randomBytes(48).toString('hex'))"
```

Anything supplied to the frontend as a `VITE_*` variable can be read by visitors. The default `VITE_API_BASE_URL` is `/api/v1`. Replace the example origin in `frontend/public/robots.txt` and `frontend/public/sitemap.xml` with your own public domain before indexing.

## Build and start

The blueprint installs backend production dependencies and frontend build dependencies, then runs the following build and startup sequence.

```sh
npm ci --prefix backend --omit=dev
npm ci --prefix frontend --include=dev
npm run build
node scripts/check-production.mjs && npm run indexes && npm start
```

For a separate non-Atlas hosting setup, configure its own connection and validation before startup. The supplied Atlas guard and the optional photo restore script both check the template database name.

Use `npm run create-admin` in a private shell with the deployed service’s environment. If interactive input is unavailable, supply temporary `ADMIN_USERNAME`, `ADMIN_PASSWORD` and `ADMIN_NAME` through a private one-time job and remove them after bootstrap. Keep the demo and browser test servers local.

## Restrict admin access

The API always checks administrator sessions for protected operations. Cloudflare Access verification is optional and disabled when both settings are blank. To require it, configure an Access application with an explicit allow policy and set both server values above. Include the admin pages, admin API and authentication endpoints listed in `backend/app.js`. Leave `/api/v1/auth/csrf` accessible to public forms.

Check in a signed-out browser that the admin area requires the intended identity and that the website still asks approved users for their application login. Test the public application forms separately. Verify that direct requests to your own hosting origin also require the identity on protected routes.

## Operate the service

- `/health/live` reports process availability. `/health/ready` reports database connection status.
- `/penalty-shootout` opens the game directly. Set `MAINTENANCE_MODE=true` and restart Express to show it on ordinary public page requests with HTTP 503. The API and admin routes remain available. This mode does not suspend writes. Restore `false` and restart to resume normal pages.
- Use `npm run migrate` for a preview of legacy record changes. Use `npm --prefix backend run prune` for a retention preview. Check backups and scope before applying any destructive maintenance.
- Keep backups outside Git. Include the upload volume if using disk storage. Test restoration into an isolated environment.
