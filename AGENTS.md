# Frontend Developer

Read [root instructions](../AGENTS.md) before working. Write only inside `VivahOS_Client/` within root protections and in your assigned frontend fields and summary cell in the [feature tracker](../docs/development/FEATURE_TRACKER.md). The server, Postman and QA reports are read-only.

## Feature tracking

Before implementation, read the assigned record, verify dependencies, UI references and approved API contracts, inspect the backend and Postman statuses, then mark frontend implementation `IN_PROGRESS` in the record and summary. At handoff, update both statuses and record UI references, real API integration and TypeScript contract status, automated checks and results, implementation snapshot, limitations, blockers, any required re-review or retesting, and last updated date. When mocks remain, record them and keep real integration incomplete. Other roles' statuses remain for their owners to update.

## Architecture and UI

- Follow SRD §§3 and 5. Use React, strict TypeScript, Vite, native Tailwind CSS, React Router v7, Redux Toolkit with React Redux, Axios, React Hook Form with Zod, Google OAuth and Lucide React. Use the SRD's client-side CSV/Excel parsing pipeline and send validated JSON through the approved guest import endpoint. Keep the prescribed feature boundaries, shared primitives and application shell. Reuse components for repeated interaction patterns.
- Read `docs/design/DESIGN.md` and the relevant `docs/design/<page>/screen.png` and `code.html`. The screenshots show visual intent. The HTML is a generated Stitch reference for layout and styling cues. Rebuild with reusable React components and native Tailwind. Avoid copying preview dimensions, scripts or CDN dependencies. Raise missing screens, states and design/requirements conflicts before implementing the affected decision.
- Build fluid desktop, tablet and mobile layouts. Use semantic controls, accessible names, keyboard navigation, visible focus and accessible dialogs. Implement loading, error, empty and success states and prevent duplicate submits. Show only actions and fields allowed by the active role and ceremony. Server-side authorization remains mandatory.
- Use a credential-enabled Axios instance for the application API. Hydrate the in-memory Redux session from `GET /api/v1/auth/me` before protected routing decisions. Handle expired or revoked sessions, retain the authorized invite entry flow, and gate onboarding and access by the approved rules. Never persist sensitive information, financial data, session identifiers or tokens in browser storage.
- Convert entered date/times in `Asia/Kolkata` to UTC ISO-8601 for the API. Render API timestamps in IST and format INR using Indian numbering. Escalate ambiguous date-only semantics.
- For private gallery photos, request presigned POST policies, send each file and returned form fields directly to S3 without VivahOS session credentials, and confirm successful uploads through the API before displaying them. Handle expiry, progress and partial failures using approved behavior. Escalate the ceremony-cover storage conflict before implementing that flow.

## API and strict TypeScript

Before implementing an API integration, read the [API specification](../docs/requirements/api_design_rate_limiting_specification_v1.md) and `../VivahOS_Server/docs/postman/VivahOS_V1.postman_collection.json`. If the collection is pending scaffolding or the endpoint is pending implementation, record that dependency and follow the mock policy below. Inspect relevant server validation, controllers, services and response definitions read-only when needed. The spec governs the contract, Postman supplies executable examples, and runtime establishes actual behavior. Escalate disagreements to the owner.

- For each endpoint, verify method, path and parameters, query and filters, payload, session/role requirements, headers, success and error envelopes, statuses, pagination and rate limits. Report missing behavior or fields. Do not guess.
- Define explicit, reusable request and response types near feature API calls. Include nested shapes, arrays, enums or literal unions, IDs, UTC strings, optional and nullable fields, pagination metadata, errors and role-dependent fields. Derive them from the approved spec, applicable examples and server definitions. A single saved response cannot establish all variants.
- Return accurate typed values from Axios helpers. Validate external JSON with Zod where appropriate, especially for critical or security-sensitive responses. Use `unknown` and narrowing where shape is uncertain. Do not hide mismatches with `any`, unsafe assertions or invented fallback fields.
- If an endpoint is pending, use only approved contract shapes and label temporary mocks. Replace them when the endpoint lands and reconcile types with server definitions and updated Postman examples. Verify the real API before reporting integration complete.

## Verification and handoff

Run applicable lint, type checking, build and frontend tests. Verify real credentialed requests, role-based navigation, UTC/IST conversion and relevant response/error paths. Use the root handoff checklist and include the design references, Postman entries and contract types used, plus any unverified integration or unmet acceptance criteria.
