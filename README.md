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
