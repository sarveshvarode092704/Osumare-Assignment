# Task Manager REST API

An in-memory RESTful API for managing tasks, built with Node.js and Express.js.

## Project Structure

```text
Folder 2/
├── package.json
├── README.md
├── REPORT.md
├── src/
│   ├── app.js
│   ├── server.js
│   ├── middleware/
│   │   ├── auth.js
│   │   ├── errorHandler.js
│   │   └── validateTask.js
│   ├── routes/
│   │   ├── auth.js
│   │   └── tasks.js
│   └── store/
│       └── taskStore.js
└── tests/
    └── tasks.test.js
```

## Setup and Running Locally

Prerequisites: Node.js v18 or higher (tested on Node v24.11.1).

1. Install dependencies:
   ```bash
   cd "Folder 2"
   npm install
   ```
2. Start the server:
   ```bash
   npm start
   ```
   The API starts on `http://localhost:3000` (override with `PORT`).

3. Start with authentication and role-based access control enabled:
   ```bash
   npm run start:auth
   ```
   Or on Linux/macOS: `ENABLE_AUTH=true npm start`.

4. Run the automated test suite:
   ```bash
   npm test
   ```

## Authentication (Optional / Bonus)

When `ENABLE_AUTH=true`, all `/tasks` routes require a Bearer token obtained from `POST /auth/login`.
- `user` (`user123`) has role `user`: allowed to read, create, and update tasks.
- `admin` (`admin123`) has role `admin`: allowed to read, create, update, and delete tasks.

By default (`ENABLE_AUTH` unset or `false`), `/tasks` endpoints work directly without tokens so standard CRUD requests can be tested immediately.

## API Reference

### Health Check
- `GET /health` -> `200 OK`

```json
{
  "status": "ok",
  "authEnabled": false,
  "taskCount": 3
}
```

### Login (`POST /auth/login`)
Request:
```json
{
  "username": "admin",
  "password": "admin123"
}
```
Response (`200 OK`):
```json
{
  "token": "<hmac-signed-token>",
  "tokenType": "Bearer",
  "expiresIn": 3600,
  "user": {
    "username": "admin",
    "role": "admin"
  }
}
```

### List Tasks (`GET /tasks`)
Supports query parameters:
- `status`: `pending` | `in_progress` | `completed`
- `priority`: `low` | `medium` | `high`
- `search`: case-insensitive match on `title` or `description`
- `sortBy`: `id` | `title` | `status` | `priority` | `createdAt` | `updatedAt` (default `id`)
- `order`: `asc` | `desc` (default `asc`)
- `page`: positive integer (default `1`)
- `limit`: integer `1`–`100` (default `10`)

Example request:
```bash
curl "http://localhost:3000/tasks?status=in_progress&sortBy=priority&order=desc&page=1&limit=5"
```

Response (`200 OK`):
```json
{
  "data": [
    {
      "id": 2,
      "title": "Add pagination and filtering tests",
      "description": "Verify query combinations for status, priority, search, and page bounds.",
      "status": "in_progress",
      "priority": "medium",
      "createdAt": "2026-12-03T18:10:00.000Z",
      "updatedAt": "2026-12-03T18:10:00.000Z"
    }
  ],
  "pagination": {
    "total": 1,
    "page": 1,
    "limit": 5,
    "totalPages": 1
  }
}
```

### Get Task by ID (`GET /tasks/:id`)
```bash
curl http://localhost:3000/tasks/1
```
- `200 OK`: `{ "data": { ...task } }`
- `400 Bad Request`: `{ "error": "Task ID must be a positive integer" }`
- `404 Not Found`: `{ "error": "Task with ID 99 not found" }`

### Create Task (`POST /tasks`)
Required fields: `title` (1–120 chars), `description` (1–1000 chars).
Optional fields: `status` (default `pending`), `priority` (default `medium`).

```bash
curl -X POST http://localhost:3000/tasks \
  -H "Content-Type: application/json" \
  -d '{"title":"Review pull requests","description":"Check validation and error responses","priority":"high"}'
```
Response (`201 Created`):
```json
{
  "data": {
    "id": 4,
    "title": "Review pull requests",
    "description": "Check validation and error responses",
    "status": "pending",
    "priority": "high",
    "createdAt": "2026-12-03T18:12:00.000Z",
    "updatedAt": "2026-12-03T18:12:00.000Z"
  }
}
```

Validation error (`400 Bad Request`):
```json
{
  "error": "Validation failed",
  "details": [
    { "field": "title", "message": "title is required and must be a non-empty string" }
  ]
}
```

### Update Task (`PUT /tasks/:id`)
Requires `title` and `description`; optional `status` and `priority` (existing values are preserved if omitted).

```bash
curl -X PUT http://localhost:3000/tasks/4 \
  -H "Content-Type: application/json" \
  -d '{"title":"Review pull requests","description":"Approved and merged","status":"completed","priority":"high"}'
```
- `200 OK`: `{ "data": { ...updatedTask } }`
- `400 Bad Request`: validation error or invalid ID
- `404 Not Found`: task does not exist

### Delete Task (`DELETE /tasks/:id`)
```bash
curl -X DELETE http://localhost:3000/tasks/4
```
- `200 OK`: `{ "message": "Task deleted", "data": { ...deletedTask } }`
- `400 Bad Request`: invalid ID
- `404 Not Found`: task does not exist

## Testing with Postman
1. Start the server with `npm start`.
2. Create a collection targeting `http://localhost:3000`.
3. Set `Content-Type: application/json` in the request headers for `POST` and `PUT`.
4. To test protected routes, run `npm run start:auth`, call `POST /auth/login` first, and pass the returned `token` under `Authorization -> Bearer Token`.
