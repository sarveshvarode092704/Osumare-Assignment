# Technical Approach & Design Report

## 1. Architecture Overview
The application follows a layered Express.js layout that separates HTTP routing, request validation, authentication, error handling, and in-memory persistence:

- **Application factory (`src/app.js`) vs. process entry (`src/server.js`)**: `createApp` builds the Express instance without binding to a port, allowing integration tests to spin up isolated servers on ephemeral ports (`0`) without port collisions.
- **Router layer (`src/routes/`)**: Maps REST endpoints to store operations and declares per-route middleware chains (`authenticate`, `authorize`, `validateTaskBody`, `parseTaskId`).
- **Middleware (`src/middleware/`)**: Handles input sanitization, query parameter checking, stateless token verification, and centralized error serialization.
- **Storage (`src/store/taskStore.js`)**: Encapsulates all in-memory reads, writes, filtering, sorting, and pagination behind a single `TaskStore` class.

## 2. Data Structure & Algorithm Choices

### Storage: `Map<number, Task>` vs. `Array<Task>`
Tasks are stored in a JavaScript `Map` keyed by an auto-incrementing integer `id` rather than scanning an array for every lookup:
- `GET /tasks/:id`, `PUT /tasks/:id`, and `DELETE /tasks/:id` run in $O(1)$ average time via `Map.prototype.get`, `set`, and `delete`.
- Deleting an item does not require array splicing ($O(n)$) or leave sparse holes.
- `Map` preserves insertion order, so default `sortBy=id&order=asc` matches insertion sequence naturally.

### Listing, Filtering, Sorting, and Pagination (`GET /tasks`)
The `list()` method processes `Array.from(this.tasks.values())` in a deterministic pipeline:
1. **Filter pass ($O(n)$)**: Applies `status`, `priority`, and case-insensitive substring matching (`search`) in linear scans over the collection.
2. **Sort pass ($O(k \log k)$)**: Uses Timsort (`Array.prototype.sort`) over the $k$ matched items. Ordinal fields (`priority`, `status`) map to numeric rank tables (`low < medium < high`, `pending < in_progress < completed`) rather than sorting alphabetically, while `title` uses `localeCompare` and timestamps compare parsed epoch milliseconds.
3. **Pagination slice ($O(\text{limit})$)**: Computes `offset = (page - 1) * limit` and slices the sorted window, returning `total` and `totalPages` alongside `data`.

For an in-memory collection up to tens of thousands of tasks, computing filters and sorts on demand keeps writes at $O(1)$ without maintaining secondary indexes that can drift out of sync. If scale grew larger, secondary `Set` indexes by `status` and `priority` could be added inside `TaskStore` without changing the router contract.

## 3. Validation & Error Handling
- **Fail-fast boundary validation**: All body fields (`title`, `description`, `status`, `priority`), route parameters (`:id`), and query strings (`page`, `limit`, `sortBy`, `order`) are validated in middleware before route logic runs. Multiple body or query errors are collected into a structured `details` array under `400 Bad Request`.
- **Centralized error pipeline**: Synchronous and forwarded errors pass through `errorHandler`, which distinguishes malformed JSON syntax errors (`400`), expected operational errors (`AppError`), and unexpected runtime failures (`500` without leaking internal stack traces).

## 4. Authentication & Authorization
To satisfy optional endpoint protection without pulling in heavy external dependencies, `src/middleware/auth.js` implements HMAC-SHA256 signed base64url tokens (`header.payload.signature`) using Node's built-in `node:crypto` module:
- Signatures are verified with `crypto.timingSafeEqual` to avoid timing side channels.
- Passwords in `POST /auth/login` are also compared via `timingSafeEqual`.
- Role-based authorization (`authorize('admin')` on `DELETE /tasks/:id`, `authorize('user', 'admin')` on `POST` and `PUT`) separates standard contributors from destructive actions.
- Auth is gated behind `ENABLE_AUTH=true` so standard unauthenticated CRUD evaluation works immediately out of the box, while full auth and RBAC flows are runnable via `npm run start:auth` and verified in the test suite.
