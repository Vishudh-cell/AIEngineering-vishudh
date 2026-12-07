# AI Smart Expense Assistant

An Express + LangChain (`createAgent`) budgeting assistant powered by Gemini (`@langchain/google`) and deterministic INR expense-calculation tools validated with Zod.

## Setup

1. Copy `.env.example` to `.env` and set your Gemini API key:
   ```env
   PORT=3000
   GEMINI_API_KEY=your_gemini_api_key_here
   GEMINI_MODEL=gemini-2.5-flash
   GEMINI_TEMPERATURE=0.1
   ```

2. Install dependencies:
   ```bash
   npm install
   ```

3. Verify deterministic calculations:
   ```bash
   npm run check:logic
   ```

4. (Optional) Test the live agent with Gemini:
   ```bash
   npm run check:agent
   ```

5. Start the server:
   ```bash
   npm start
   ```

## API

### `POST /expenses/chat`

**Request body:**
```json
{
  "prompt": "Where am I spending the most money and how much budget is left?"
}
```

Optional bonus authorization flag for adding in-memory expenses: `"allowMutations": true` (changes reset when the server restarts).

**Response (`200 OK`):**
```json
{
  "response": "Shopping is your highest spending category at INR 5,500. You have spent INR 13,500 of your INR 20,000 budget, leaving INR 6,500. Consider reducing discretionary shopping."
}
```

## Tests

Run the automated test suite:
```bash
npm test
```
