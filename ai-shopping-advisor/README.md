# AI Shopping Advisor & Market Comparison Agent

An Express + LangChain (`createAgent`) shopping advisor powered by Gemini (`@langchain/google`), Zod-validated internal store catalogue tools, and Tavily Search (`@langchain/tavily`) for external market comparisons.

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

3. Verify deterministic catalogue & bundle logic:
   ```bash
   npm run check:logic
   ```

4. (Optional) Test the live multi-tool agent with Gemini + Tavily:
   ```bash
   npm run check:agent
   ```

5. Start the server:
   ```bash
   npm start
   ```

## API

### `POST /shopping/chat`

**Request body:**
```json
{
  "prompt": "I am a software engineering student looking for a laptop within 60000 with at least 16GB RAM. What should I buy from your store?"
}
```

**Response (`200 OK`):**
```json
{
  "response": "The ASUS Vivobook costs INR 55,000, has 16GB RAM and is in stock. The Dell Inspiron also meets the budget and RAM requirements but is out of stock."
}
```

## Tests

Run the automated test suite:
```bash
npm test
```
