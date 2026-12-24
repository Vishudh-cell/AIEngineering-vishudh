# AI Interview Preparation Workspace (MERN + LangChain)

An independent MERN mini-app for tailored interview practice and rubric-based answer evaluation.

## Architecture
- **Models (`src/models/`)**: `InterviewProfile`, `PracticeSet`, `AnswerReview` (Mongoose schemas with `profileId` references).
- **Prompts (`src/prompts/`)**:
  - `interviewerPrompt.js`: Separate system prompt for generating role/topic-specific plain-text questions calibrated to `Beginner` / `Intermediate` / `Advanced`.
  - `evaluatorPrompt.js`: Separate system prompt for evaluating correctness, missing concepts, reasoning quality, and one concrete improvement—supporting `conceptual` and `coding` rubrics and isolating untrusted candidate answers inside `<candidate_answer>` tags.
- **AI Service (`src/services/aiService.js`)**: Reusable LangChain invocation layer (`@langchain/google` `ChatGoogle`) that extracts only clean final text and throws `AiProviderError` (HTTP `502`) on failures or empty responses.
- **Frontend (`client/`)**: React + Vite workspace with tabs for **Profiles**, **Practice & Evaluate**, and **Feedback History**.

## Setup & Run

1. Copy `.env.example` to `.env` and fill in `MONGODB_URI` and `GEMINI_API_KEY`.
2. Install dependencies:
   ```bash
   npm install
   npm --prefix client install
   ```
3. (Optional) Seed two sample profiles:
   ```bash
   npm run seed
   ```
4. Run backend & frontend in separate terminals:
   ```bash
   npm run dev
   npm run client:dev
   ```
5. Run automated tests & frontend build:
   ```bash
   npm test
   npm run client:build
   ```

## Stateless Persistence vs. Chatbot Conversation Memory
Saving an `AnswerReview` in MongoDB records structured, queryable evaluation snapshots (`profileId`, `question`, `answer`, `rubric`, `feedback`, `createdAt`) for the learner's history. Each AI invocation remains **stateless** at the model level—it receives only the saved profile, question, and current answer, preventing prior turns or prompt-injection attempts from leaking across evaluations.
