# AI Career Research Assistant

An Express + LangChain (`createAgent`) API powered by Gemini (`@langchain/google`) and Tavily Search (`@langchain/tavily`) that researches current job requirements, compares them with a student's skills, and builds a practical learning roadmap.

## Setup

1. Copy `.env.example` to `.env` and configure your API keys:
   ```env
   PORT=3000
   GEMINI_API_KEY=your_gemini_api_key_here
   GEMINI_MODEL=gemini-2.5-flash
   GEMINI_TEMPERATURE=0.2
   TAVILY_API_KEY=your_tavily_api_key_here
   TAVILY_MAX_RESULTS=5
   TAVILY_SEARCH_DEPTH=advanced
   ```

2. Install dependencies:
   ```bash
   npm install
   ```

3. (Optional) Run a quick agent trace check against live Gemini + Tavily:
   ```bash
   npm run check:agent
   ```

4. Start the server:
   ```bash
   npm start
   ```

## API

### `POST /career/analyze`

**Request body:**
```json
{
  "targetRole": "Backend Developer",
  "currentSkills": ["JavaScript", "Node.js", "Express", "MongoDB"],
  "experienceLevel": "Fresher",
  "location": "India"
}
```

Optional bonus field: `"weeksAvailable": 6` (integer 1–52 to adapt the roadmap duration).

**Response (`200 OK`):**
```json
{
  "response": "..."
}
```

## Tests

Run the automated test suite:
```bash
npm test
```
