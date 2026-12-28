# Chattogram Forum, SUST

[Visit the live website](https://chattogramforumsust.com/) · [Explore the directory](https://chattogramforumsust.com/members) · [Meet the developers](https://chattogramforumsust.com/developer)

A personal full-stack project by **Shakibul Islam Munna** and **Aditya Chowdhury**, Software Engineering students at Shahjalal University of Science and Technology.

We built a searchable directory with a review process for new profiles. Students and alumni can apply without creating an account. They decide whether their email address and phone number appear alongside their approved profile.

## Try the website

| Page | What to try |
| --- | --- |
| [Members](https://chattogramforumsust.com/members) | Choose a department, narrow the results by academic session, then search by name. |
| [Alumni](https://chattogramforumsust.com/alumni) | Open the profile form to see how professional details and privacy options work. |
| [Executive Committee](https://chattogramforumsust.com/executive-committee) | Explore the leadership team and the roles held by each officer. |
| [Events & Notices](https://chattogramforumsust.com/events-notices) | Open a past event to see its date, venue and organizing committee. |

The links open the live application. Please use the forms only for genuine submissions.

## How a profile becomes public

```mermaid
flowchart LR
    A[Application] --> B[Private review]
    B -->|Approved| C[Apply visibility choices]
    C --> D[Public directory]
    B -->|Rejected| E[Kept out of the directory]
```

The API selects which fields to return for public profiles. When an applicant leaves contact sharing off, the directory can still show their academic details while keeping their email and phone number private. The [privacy notice](https://chattogramforumsust.com/privacy) explains how to request a correction.

## Engineering decisions

- **Search** — React waits for a pause in typing before querying the API. The server filters and paginates results so the browser only needs the current page.
- **Storage** — We migrated records and profile images from a local MongoDB instance to MongoDB Atlas. Uploaded photos persist across application deployments.
- **Access** — Cloudflare Access adds an identity check for administrators. The Express API also verifies the administrator session before allowing changes.

| Layer | Tools |
| --- | --- |
| Frontend | React, Vite, Tailwind CSS, React Router, Framer Motion |
| Backend | Node.js, Express, Mongoose |
| Database and media | MongoDB Atlas |
| Hosting and access | Render, Cloudflare |

We used AI tools during development and debugging. This repository documents the project. We maintain the production source code separately.


![Local demo of the Chattogram Forum homepage with a photograph of the SUST entrance](docs/home.jpg)

## Run the demo

Use **Node.js 24** and npm. Run the following commands in the folder containing this README.

```sh
npm ci
npm run install:all
npm run demo
```

Open [the local site](http://127.0.0.1:5050) and [the admin login](http://127.0.0.1:5050/admin/login). The terminal prints a new temporary password for `demo-admin` after startup. Keep that terminal open.

The first run needs internet access to download dependencies and a local MongoDB binary. The demo starts a temporary replica set, loads fictional records, and listens on your computer only. It requires no Docker, Atlas account, or environment file. **Use fictional details.** Press Ctrl+C to stop the server and discard demo changes.

## Try a complete workflow

1. Open [Members](http://127.0.0.1:5050/members) and submit a new sample application. Leave both contact visibility options off.
2. Sign in on the admin page. Open the membership applications, review the details and approve the new profile.
3. Search the directory for the profile. Confirm the listing appears and its private contact fields stay hidden.
4. In the dashboard, create a notice for the current committee. Publish it and check [Events & Notices](http://127.0.0.1:5050/events-notices).

## Features

| Area | What you can do |
| --- | --- |
| Directories | Browse advisors, filter students by department and session, and find alumni by profession or location. |
| Committees | Manage officer roles and committee terms, select the current committee, and view earlier rosters. |
| Content | Publish events, notices, activities, gallery photos, sponsor logos and homepage slides. |
| Contact | Send a message to the private admin inbox and view the [developer cards](http://127.0.0.1:5050/developer). |
| Administration | Review applications, edit profiles, manage publication status and change the signed-in administrator’s password. |
| Maintenance | Play the [penalty shootout](http://127.0.0.1:5050/penalty-shootout) while public page requests are paused. |

## How it works

The React frontend uses Vite, React Router and Tailwind CSS. Express serves the built frontend and a REST API. Mongoose uses MongoDB transactions to coordinate application reviews, committee changes and media references. Sharp validates and converts uploads to WebP. The API enforces admin sessions and CSRF checks and can require a Cloudflare Access identity.

| Directory | Contents |
| --- | --- |
| [frontend](frontend/) | Public pages, admin interface, static assets and fictional examples |
| [backend](backend/) | API, authentication, database models, media services and tests |
| [scripts](scripts/) | Local setup, temporary demo, API specification generator and deployment checks |
| [tests/e2e](tests/e2e/) | Browser workflows for desktop and mobile layouts |

## Check the code

After installing dependencies, install the test browser and run the verification suite.

```sh
npx playwright install chromium
npm run verify
```

The suite runs lint checks, backend tests, the production build and Playwright. Tests use disposable databases. GitHub Actions runs the same checks on pushes and pull requests.

## Documentation

- [Local development and troubleshooting](docs/QUICKSTART.md)
- [Architecture and data flow](docs/ARCHITECTURE.md)
- [API examples](docs/API.md) and [OpenAPI specification](docs/openapi.json)
- [Deployment and maintenance](docs/DEPLOYMENT.md)
- [Keeping data out of Git](SECURITY.md)

This public edition includes fictional directory entries and developer profiles. The campus photograph, forum logo and illustrated avatars are static assets. Keep real submissions, credentials, backups and private uploads outside the repository.
