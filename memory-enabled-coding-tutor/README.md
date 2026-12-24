# Persistent Memory-Enabled Coding Tutor

An Express + MongoDB (Mongoose) + LangChain (`@langchain/google`) + React conversational coding tutor with persistent multi-conversation history.

## Data Models (`src/models/`)
- **`Conversation`**: `_id` (string `conversationId`), `title` (first prompt truncated to 100 chars via `$setOnInsert`), `createdAt`, `updatedAt`.
- **`Message`**: `_id` (`ObjectId`), `conversationId` (string ref to `Conversation`; not an enforced foreign key), `role` (`user` | `assistant`), `content`, `createdAt`, `updatedAt`, with compound index `{ conversationId: 1, createdAt: 1, _id: 1 }`.

## API Contract
- `POST /api/tutor/chat` — `{ "conversationId": "...", "prompt": "..." }` -> `200 { "conversationId": "...", "response": "..." }`. Returns `400` on invalid input, `502` on provider failure/empty response, `500` on database failure.
- `GET /api/conversations` — returns `[{ "id": "...", "title": "...", "updatedAt": "..." }]` sorted most recently updated first (`updatedAt: -1`).
- `GET /api/conversations/:id/messages` — returns `{ "conversationId": "...", "messages": [{ "role": "user" | "assistant", "content": "..." }] }` in chronological order (`404` if unknown, `400` if invalid ID).
- `DELETE /api/tutor/conversations/:id` — clears persisted `Message` and `Conversation` records and returns `204`.

## Setup & Commands
1. Copy `.env.example` to `.env` and set `MONGODB_URI` and `GEMINI_API_KEY`.
2. Install dependencies: `npm install && npm --prefix client install`
3. Start backend & React UI: `npm run dev` and `npm run client:dev`
4. Run all tests: `npm test`
5. Build React UI: `npm run client:build`
6. Run stage comparison trace: `npm run trace`

## Reliability & Architectural Limitations
- **Mid-write failure (non-atomic writes)**: `appendTurn` upserts `Conversation` metadata first and then inserts both `Message` documents. If the `Message.insertMany` write fails after the `Conversation` upsert succeeds, an empty `Conversation` record can remain in MongoDB until a retry or cleanup—this operation is not atomic without a multi-document MongoDB transaction.
- **Authorization**: `conversationId` partitioning does not establish ownership or authentication; any caller with an ID can read or delete that conversation.
- **Concurrency & Unbounded History**: Concurrent requests to the same `conversationId` can race on turn ordering, and storing every turn without a token window or summarization will grow prompt size over long sessions.
