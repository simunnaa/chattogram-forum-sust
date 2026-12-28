# Chattogram Forum, SUST — architecture

This describes the application implemented in this package. Production hosting, an operator's real database, DNS, TLS, backup restoration and monitoring must be configured and checked in the chosen environment. The package does not represent an already deployed production service.

## 1. Application boundaries

The frontend remains React/Vite with Tailwind, React Router, Framer Motion and the established warm-white/green identity. Public pages read the API rather than silently falling back to mock arrays. Home, directories, committee content, gallery and forms handle loading, error and empty states. About and Developer remain frontend content. The seed script uses fictional fixtures from the frontend source tree.

The backend is an Express modular monolith. Routes apply security and validation, controllers coordinate operations, services handle queries/serialization/media, and Mongoose models persist data in MongoDB. The browser uses `/api/v1`; the development proxy forwards API and image requests. A production frontend build can be served by the same Express process.

| Boundary | Main implementation |
|---|---|
| HTTP/security/routing and SPA serving | `backend/app.js` |
| Runtime configuration and database connection | `backend/config/` |
| Session, CSRF and admin authorization | `backend/middleware/session.js` |
| Field validation and consistent errors | `backend/lib/` |
| Auth, CRUD, submissions and summaries | `backend/controllers/` |
| Query filters, public projections, references, uploads and cleanup | `backend/services/` |
| MongoDB schemas and indexes | `backend/models/index.js` |
| Bootstrap, seed, migration, indexing and retention | `backend/scripts/` |
| Public/admin response contract and endpoint guide | `docs/openapi.json`, `docs/API.md` |

The API is the authorization and privacy boundary. React route protection helps users navigate but cannot authorize database operations. Both supported administrator roles currently have the same resource-management permissions; the code has a role-checking foundation for later restrictions. Public students and alumni do not need accounts.

## 2. Entity relationships

| Entity | Relationship and lifecycle |
|---|---|
| Admin | Owns authenticated sessions; performs reviews and management actions; password hash is excluded from ordinary queries |
| Session | References an Admin or is anonymous; stores token digest, CSRF token, credential version and expiry |
| MemberApplication | Pending/rejected/approved submission; approval links to a new Member via `memberId` |
| Member | Approved/directly managed public profile; may retain `applicationId` and be referenced by committee snapshots |
| Alumni | One profile throughout pending, approved and rejected states; approval does not create a separate collection record |
| Committee | Owns embedded role snapshots; referenced by content and optionally gallery |
| Embedded committee member | Stable subdocument `_id`, historical profile/position values, optional `memberId` reference to a Member |
| SiteSettings | Singleton `_id:"site"` holds the sole `currentCommitteeId` pointer |
| EventNoticeActivity | Required `committeeId`; type is event, notice or activity; publication controlled separately |
| GalleryItem | Optional `committeeId`; independent title/category/date/image and active flag |
| Advisor, Sponsor, HeroSlide | Independent admin-managed, ordered, active/inactive resources |
| ContactMessage | Private inbox record with read status and optional read actor/time |
| Media | UUID filename, visibility, image metadata and reference-coordination version; image bytes live in MongoDB or on disk |
| AuditLog | Actor, action, resource ID, changed field names, request ID and time; not a copy of submitted personal data |

The committee part of the model has one current pointer and preserves historical associations:

```mermaid
flowchart TB
    S["SiteSettings: currentCommitteeId"] --> C["Committee: ordinal number and separate term"]
    C --> M["Embedded role snapshots: stable IDs"]
    C --> E["Events, notices and activities: required reference"]
    C --> G["Gallery items: optional reference"]
```

### Why committee members are embedded

The roster is a historical snapshot of who held a position in a particular committee. Updating a student's current Member record should not silently rewrite an old committee's name, session, department or role. Embedded snapshots make a committee roster readable as one bounded document; validation limits it to 200 entries. Each snapshot has its own stable ID, optional link to a Member, and explicit contact-visibility choices.

A separate CommitteeMember collection would make independent cross-committee roster queries easier, but would add joins and another collection to coordinate for every committee edit. The current public/admin workflows read and update one committee at a time, so bounded embedding is the simpler fit. The optional Member reference still supports provenance. Member deletion is blocked when such a reference exists; deactivation preserves history.

## 3. Current committee and concurrent editing

There is no independently writable `isCurrent` boolean on each Committee document. The API derives `current` and `isCurrent` from the singleton pointer. This avoids a multi-record transition that briefly exposes zero or two current committees.

`make-current` runs a transaction that writes the target committee's reference-coordination version and updates the pointer. Archiving/deleting a committee also runs transactionally and checks the current pointer. These operations conflict on the target document and retry or reject, so a concurrent operation cannot leave the pointer referencing a deleted or inactive target.

Content/gallery reference changes write their referenced committee in the same transaction. Deletion checks the referring collections before removing the committee. This prevents an event creation racing with committee deletion from leaving an orphan. A current or linked committee returns 409 on deletion; deactivate it after choosing another current committee when an archive is appropriate.

Roster and committee edits can send `expectedVersion`, obtained from an admin GET's `version`. A stale precondition returns `409 VERSION_CONFLICT`; clients reload instead of overwriting another administrator's edits. The ordinal headline is always derived from the effective committee number. `term`, dates and description are separate values.

Seeded numeric `legacyId` values preserve old links such as `?committee=1`. Canonical new links use ObjectIds. A legacy ID is not the committee number, and aliases exist only when a record carries that legacy value.

## 4. Application review and publication

Membership submission validates bounded fields, requires consent, checks the honeypot and duplicate email, safely stores an optional private image, and creates a pending MemberApplication. The response contains an ID and pending status, not a public profile.

Approval runs one MongoDB transaction that creates the Member, records its reference on the application, sets reviewer/time/note, publishes the image if present, and writes the review audit. If a step fails, database changes roll back together. Repeating the same completed review is idempotent; reversing a completed review through `/review` returns 409. Approved Member maintenance happens through the Member admin interface.

Alumni follow the same pending/review process, but the same Alumni record changes status. Public queries require both `status:"approved"` and `active:true`. Pending and rejected records are excluded even from public detail endpoints.

The contact form persists a private unread message. Only admin routes can list, read or delete it. No public message list or outbound email transport is implied.

### Public projections

Public serializers select visible fields on the server. Sponsor cards receive brand details only. Email and phone require a true visibility flag and a nonempty value. Review notes, reviewer IDs, consent timestamps, application references, passwords and credential metadata are absent from public responses. The OpenAPI generator maintains distinct `Public*` and `Admin*` schemas and checks for accidental private fields in public schemas.

## 5. Authentication and credential races

The browser receives a random opaque HttpOnly session cookie. MongoDB stores a keyed digest of that token, not the token itself. Sessions have a CSRF synchronizer token and expiry. Production cookies are Secure and SameSite=Lax. Anonymous sessions protect public writes; they do not create public accounts or grant admin rights.

If configured, the server verifies Cloudflare Access assertions before serving protected admin pages or passing protected API requests to the session layer.

Every admin request reloads the administrator, checks active status/role and compares the session credential version with the current admin version. Login rotates the session and CSRF token. Password changes verify the current password, enforce a 12-character minimum and bcrypt's 72-byte input bound, and conditionally update the credential version. This prevents simultaneous password changes from overwriting each other and rejects a delayed old-password login even if it issues a session after bulk revocation. Logout deletes its server-side session.

Request validation admits named scalar fields only. Query filters are built from allowlisted values; search syntax is escaped before creating database regular expressions. Helmet, CORS, CSRF validation, body/upload limits and endpoint rate limits add independent checks. Errors/logs use request IDs and error types without copying bodies, credentials or personal details into logs.

## 6. Images and deletion semantics

The MongoDB storage mode keeps image bytes in the Media collection. Disk mode uses a durable server directory and MongoDB metadata. `UPLOAD_DIR` must be backed by a persistent volume; an ephemeral serverless filesystem is not an equivalent deployment.

Images pass MIME, signature, byte-size, dimension and pixel-count checks, then Sharp decodes and re-encodes a WebP after orientation/resizing. Metadata is stripped. Pending applicant images have private Media visibility and require an admin session for retrieval. Public submissions cannot provide arbitrary image URL strings or another private media path. Admin resource editors may use validated URLs or a managed upload.

Approval changes image visibility inside the review transaction. Resource deletion or image replacement performs reference-aware cleanup across profiles, applications, committee snapshots, content, gallery, sponsors and slides. Reference writes and cleanup coordinate on the Media document. A shared image survives while another record uses it; deleting an approved membership application therefore preserves the Member's image.

In disk mode, database references and filesystem bytes cannot participate in one native transaction. Uploads remove their newly written file if creating media/submission metadata fails. Cleanup deletes the unreferenced Media record before unlinking bytes; a failed unlink is logged without private data. The retention command also detects unreferenced Media records after a 24-hour grace period. The durable volume must be included in operational backup and disk monitoring; a process/storage failure still requires operator recovery, and filesystem/database restore consistency matters.

Retention is explicit, not silently automatic. `npm --prefix backend run prune` is a dry run. Adding `-- --apply` removes expired contacts, rejected applications and eligible unreferenced media. Default ages are 365 days for contacts and 90 days for rejected applications, configurable to the Forum's published policy. Public image cache headers can allow already downloaded copies to remain in a browser for one day after source removal.

## 7. Indexes and query design

All collections have MongoDB's normal `_id` index. The application additionally defines:

| Entity | Additional indexes |
|---|---|
| Admin | Unique normalized username |
| Session | Unique token digest; expiry TTL; admin ID |
| Member | Unique nonempty string email; active/department/session/upazila/name |
| MemberApplication | Unique email; status/submitted time |
| Alumni | Unique email; status/active/department/country/submitted time |
| Committee | Unique number; sparse unique legacy ID; active/number |
| Content | Published/committee/type/date; published/featured/date |
| Gallery | Active/committee/category/date |
| Advisor, Sponsor, HeroSlide | Active/display order |
| ContactMessage | Read status/creation time |
| Media | Unique filename; visibility/creation time |
| AuditLog | Creation time |

Public lists are paginated, defaulting to 12 with a maximum of 100 records. Filter choices are derived from the eligible collection rather than the current page. Home performs bounded preview queries for each content type, with featured upcoming events prioritized. Counts come from MongoDB, not static UI totals.

Literal substring searches can require scans despite the filter indexes; the package does not claim a full-text search service. Add a dedicated search index only if measured usage warrants it. In production, run the explicit index command before serving traffic rather than relying on automatic schema index builds. The index command does not drop unrelated indexes.

## 8. Hosting and operations

The provided deployment shape is one Node API instance serving the built frontend, one MongoDB replica set/Atlas connection, and either MongoDB image storage or a durable image volume behind HTTPS. The Docker image runs the Node application as a non-root user. Local Compose/bootstrap details are in the quick-start guide.

Multi-document transactions require a replica set; a standalone MongoDB process is insufficient. The single-node local replica set is for development and is not a production high-availability design. Production topology, authentication, backup retention and network rules belong to the chosen MongoDB deployment.

The rate limiter is in process. Before scaling the API horizontally, use a shared limiter store and shared/object media storage; all instances must use the same session secret and database. A load balancer alone does not make local files or per-process rate counts shared.

Configure the exact `CLIENT_ORIGIN`, HTTPS, session secret, and known `TRUST_PROXY` hop count. Prefer one origin; split hosting needs compatible same-site cookie behavior. Never expose the backend's private environment values through `VITE_*` variables.

`/health/live` proves only that the process responds. `/health/ready` reports Mongoose connection state and returns 503 when disconnected; it is not a backup check or an end-to-end user-flow test. The server handles termination signals and drains connections before exiting.

Back up MongoDB and any image volume together, restore into an isolated environment, rebuild/check indexes and exercise login, submissions, approval and media access before relying on a backup. Deployments need environment-specific monitoring and a rollback procedure. The source/test package alone does not verify those operator-owned systems.

## 9. Legacy migration and development evidence

The original backend's Members lacked active/privacy flags and could contain capitalized gender or en-dash sessions; Admins lacked the new session credential version. The optional migration first reports counts and normalized duplicate groups. After a backup and explicit `--apply`, it adds defaults and normalizes supported fields without replacing profiles or password hashes. It does not fabricate old consent or reviewer identities.

Demo seeds insert fictional records, carry `isDemo:true`, and are forbidden in production mode. The separate local demo launcher creates a temporary administrator. Empty databases produce honest empty states until real content or explicitly requested demo data is added.

API tests use an actual temporary MongoDB replica set, including transactions, private uploads, approvals, stale credentials and concurrent reference operations. Browser tests exercise the frontend/API integration. Those checks provide local implementation evidence; they do not substitute for checking the actual hosting configuration after deployment.
