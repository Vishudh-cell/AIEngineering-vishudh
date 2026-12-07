# AI Interview Feedback System

An Express + LangChain (`@langchain/google`) API that evaluates technical interview answers and returns structured feedback (score, verdict, strengths, missing concepts, improved answer, and a follow-up question).

## Setup

1. Copy `.env.example` to `.env` and set your Gemini API key:
   ```env
   PORT=3000
   GEMINI_API_KEY=your_gemini_api_key_here
   GEMINI_MODEL=gemini-2.5-flash
   GEMINI_TEMPERATURE=0.2
   ```

2. Install dependencies:
   ```bash
   npm install
   ```

3. (Optional) Verify your Gemini connection with a single `llm.invoke()` check:
   ```bash
   npm run check:llm
   ```

4. Start the server:
   ```bash
   npm start
   ```

## API

### `POST /interview/evaluate`

**Request body:**
```json
{
  "topic": "JavaScript",
  "difficulty": "beginner",
  "question": "What is a closure in JavaScript?",
  "candidateAnswer": "A closure is when a function is inside another function."
}
```

Optional bonus field: `"referenceAnswer": "..."`

**Response (`200 OK`):**
```json
{
  "response": "Score: 4/10\nVerdict: Partially correct\nStrengths: You identified nested functions.\nMissing concepts: Lexical scope and retained access to variables.\nImproved answer: A closure is a function that retains access to its lexical environment.\nFollow-up: Explain a practical use case of closures."
}
```

## Tests

Run the automated test suite:
```bash
npm test
```
