# AI University Helpdesk Agent

An Express + LangChain (`createAgent`) helpdesk assistant powered by Gemini (`@langchain/google`) and a custom Zod-validated university policy lookup tool (`get_university_information`).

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

3. Test the custom tool independently:
   ```bash
   npm run check:tool
   ```

4. (Optional) Test the live agent trace with Gemini:
   ```bash
   npm run check:agent
   ```

5. Start the server:
   ```bash
   npm start
   ```

## API

### `POST /helpdesk/chat`

**Request body:**
```json
{
  "prompt": "What happens if my attendance is 70%?"
}
```

**Response (`200 OK`):**
```json
{
  "response": "The university requires at least 75% attendance. Your attendance of 70% is below the threshold. Contact academic administration for guidance."
}
```

## Tests

Run the automated test suite:
```bash
npm test
```
