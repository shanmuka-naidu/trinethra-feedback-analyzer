# Trinethra — Feedback Analyzer

A Node.js/Express tool that runs employee performance feedback through a
**local LLM (Ollama)** and returns:

- **KPI scores (1–5)** across Communication, Technical Skill, Teamwork,
  Ownership, and Growth Mindset
- **Layer 1 vs Layer 2 sentiment** — Layer 1 is what the feedback literally
  says; Layer 2 is the deeper read once hedging, faint praise, or omission
  are accounted for (the two often diverge — that's the interesting part)
- **Supervisor bias detection** — flags a supervisor as running lenient or
  strict once they have 3+ reviews on record and their average score drifts
  more than 0.75 points from the org-wide average

## Why local LLM (Ollama)?

Feedback and performance data is sensitive — running it through a local
model means nothing leaves the machine. It also keeps the project free to
run (no API costs) and demonstrates working with self-hosted inference,
not just wrapping a cloud API.

## Setup

1. **Install Ollama** (if you haven't): https://ollama.com
2. **Pull a model:**
   ```bash
   ollama pull llama3.1
   ```
3. **Start Ollama** (usually runs automatically after install, or):
   ```bash
   ollama serve
   ```
4. **Install project dependencies:**
   ```bash
   npm install
   ```
5. **Configure environment:**
   ```bash
   cp .env.example .env
   # edit .env if your model name or Ollama port differs
   ```
6. **Run:**
   ```bash
   npm start
   ```
7. Open **http://localhost:3000**

## Project structure

```
trinethra/
├── server.js          # Express app + routes
├── src/
│   ├── rubric.js       # KPI definitions (edit here to change what's scored)
│   ├── llm.js          # Prompt construction + Ollama call + JSON parsing
│   ├── store.js        # In-memory record storage
│   └── bias.js         # Supervisor bias detection logic
└── public/              # Frontend (vanilla HTML/CSS/JS)
```

## API

| Method | Route                      | Description                          |
|--------|-----------------------------|---------------------------------------|
| GET    | `/api/rubric`               | Returns the KPI list                  |
| POST   | `/api/analyze`               | Body: `{employeeName, supervisorName, feedbackText}` — runs analysis |
| GET    | `/api/records`               | Returns all analyzed feedback so far  |
| GET    | `/api/bias/:supervisorName`  | Bias check for one supervisor         |

## Notes for the demo / write-up

- The bias check needs **3+ reviews from the same supervisor** before it
  will flag anything — submit a few sample reviews under the same
  supervisor name (with varying scores) to see it trigger.
- If `/api/analyze` returns a 502, it means Ollama isn't reachable — check
  `ollama serve` is running and the model in `.env` is pulled.
- Swap `src/store.js` for `better-sqlite3` if you want records to survive
  a restart (same pattern as your PyShop Flask/SQLite project).

## Possible next steps

- Persist records to SQLite instead of memory
- Add auth so each supervisor only sees their own team's records
- Chart KPI trends per employee over time
- Export a PDF performance summary per employee
