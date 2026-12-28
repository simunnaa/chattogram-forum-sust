# Local development

For a disposable copy, follow [Run the demo](../README.md#run-the-demo). The demo builds the frontend, so restart it after editing the React code. Use the development servers below for hot reload and a database that persists after shutdown.

## Persistent development setup

1. Install Node.js 24 with npm. From the project root, run the following commands once.

   ```sh
   npm ci
   npm run install:all
   npm run setup
   ```

   Setup creates private environment files from both templates. It generates the backend session secret and preserves existing files.

2. Start a **development** MongoDB replica set. For an existing local replica set called `rs0`, the template selects a separate database named `forum_local_demo` on port 27017. If using another replica set, set `MONGO_URI` in `backend/.env` to that development database. A standalone MongoDB instance cannot run the approval transactions. Keep production credentials out of this checkout.

3. Create an administrator and start both development servers.

   ```sh
   npm run create-admin
   npm run dev
   ```

   Enter the username, display name and password when prompted. The password stays hidden as you type. The bootstrap command refuses to overwrite an existing account.

4. Visit [the development site](http://localhost:5173) and [admin login](http://localhost:5173/admin/login). Vite forwards API and upload requests to port 5050. Check [API readiness](http://127.0.0.1:5050/health/ready) if data does not load.

5. To add fictional records, temporarily set `ALLOW_DEMO_SEED=true` in `backend/.env`, run `npm run seed`, and restore the flag to `false`. The seed command does not create an administrator. It refuses to run in production mode.

## Optional local containers

With Docker Compose installed, run `npm run setup` first. Run `docker compose up --build` at the project root. In a second terminal, run `docker compose exec app npm run create-admin`. Open [the containerized site](http://localhost:5050). The containers use named volumes for the database and uploads. Stop other services occupying ports 27017 or 5050 before starting this option.

## Common issues

| Symptom | What to check |
| --- | --- |
| Port 5050 is occupied | Stop the previous demo or development server in its terminal. Start only one mode at a time. |
| Vite reports another instance | Close the old Vite process before running `npm run dev` again. |
| The demo cannot download MongoDB | Check connectivity to the MongoDB binary host. If a compatible MongoDB 7 binary is already installed, set `MONGOMS_SYSTEM_BINARY` to its absolute path. |
| An approval fails with a transaction error | Confirm the development database has a writable replica set primary. |
| Login fails after restarting the demo | Use the password printed by the new process. The previous demo database is gone. |
| Development login sends an origin error | Use `http://localhost:5173` consistently. The browser origin must match `CLIENT_ORIGIN`. |

## Individual checks

| Command | Purpose |
| --- | --- |
| `npm run lint` | Frontend lint and backend syntax |
| `npm test` | Validation, API integration and Cloudflare Access tests |
| `npm run build` | Create the production frontend in `frontend/dist` |
| `npm run test:e2e` | Test the built frontend and temporary API on port 4173 after installing Chromium |
| `npm run api:spec` | Regenerate the OpenAPI document after a schema change |
