# AI Project Submission Review Dashboard (MERN + LangChain)

An independent MERN mini-app for teaching assistants to generate AI draft project reviews against authoritative rubrics, then edit and explicitly approve feedback before release.

## Architecture
- **Models (`src/models/`)**: `Rubric`, `Submission` (`pending` / `reviewed`), `Review` (`draft` / `approved`, keeping `draftFeedback` distinct from `finalFeedback`).
- **Prompt (`src/prompts/reviewerPrompt.js`)**: Separates authoritative `<rubric_data>` from untrusted `<submission_summary>` and `<submission_code_excerpt>`, forbids inventing test results or repository contents, and flags missing evidence.
- **AI Service (`src/services/aiService.js`)**: Reusable LangChain invocation layer (`@langchain/google` `ChatGoogle`) returning plain text only and throwing `AiProviderError` (`502`) on failure or empty output.
- **Frontend (`client/`)**: React + Vite dashboard with **Rubrics**, **Submissions**, and **Review & Approve** tabs, including bonus multi-draft comparison without overwriting approved reviews.

## Setup & Run

1. Copy `.env.example` to `.env` and configure `MONGODB_URI` and `GEMINI_API_KEY`.
2. Install dependencies:
   ```bash
   npm install
   npm --prefix client install
   ```
3. (Optional) Seed mock rubric and synthetic submission:
   ```bash
   npm run seed
   ```
4. Start backend and frontend:
   ```bash
   npm run dev
   npm run client:dev
   ```
5. Run tests & production frontend build:
   ```bash
   npm test
   npm run client:build
   ```

## AI Suggestions vs. Application State Transitions
The AI service is strictly responsible for drafting criterion-by-criterion text suggestions from supplied evidence. Application state transitions (`draft` -> `approved` on `Review` and `pending` -> `reviewed` on `Submission`) are deterministic backend responsibilities triggered only by an explicit instructor `PATCH /api/reviews/:id/approve` action, with `409 Conflict` guarding against duplicate approval.
