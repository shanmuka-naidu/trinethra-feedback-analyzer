const fetch = require("node-fetch");
const { KPIS } = require("./rubric");

const OLLAMA_URL = process.env.OLLAMA_URL || "http://127.0.0.1:11434";
const OLLAMA_MODEL = process.env.OLLAMA_MODEL || "llama3.1";

/**
 * Builds the structured prompt sent to the local LLM.
 *
 * The prompt asks for two distinct layers of interpretation:
 *  - Layer 1: what the feedback literally says (surface sentiment).
 *  - Layer 2: what it implies once tone, hedging, and omission are read
 *    between the lines (e.g. "did the bare minimum" read as neutral on the
 *    surface, but negative underneath).
 *
 * The model must respond with ONLY JSON — no prose, no markdown fences —
 * so the server can parse it directly.
 */
function buildPrompt({ employeeName, supervisorName, feedbackText }) {
  const kpiList = KPIS.map(
    (k) => `- ${k.key} ("${k.label}"): ${k.description}`
  ).join("\n");

  return `You are an HR feedback analysis engine. Analyze the performance feedback below and respond with ONLY a JSON object — no markdown, no commentary, no code fences.

Employee: ${employeeName}
Supervisor: ${supervisorName}
Feedback text:
"""
${feedbackText}
"""

Score the employee on each KPI from 1 (poor) to 5 (excellent), using only evidence in the text. If a KPI isn't addressed, infer the most reasonable score from context and note it in "gaps".

KPIs:
${kpiList}

Also provide two layers of sentiment:
- layer1_sentiment: the LITERAL, surface-level tone of the words used (positive / neutral / negative).
- layer2_sentiment: the DEEPER read once hedging, faint praise, or omission are accounted for (positive / neutral / negative). This can differ from layer1.
- layer2_reasoning: one sentence on why layer2 differs from layer1 (or "matches surface tone" if it doesn't).

Respond in EXACTLY this JSON shape:
{
  "kpi_scores": { "communication": 0, "technical_skill": 0, "teamwork": 0, "ownership": 0, "growth": 0 },
  "layer1_sentiment": "positive|neutral|negative",
  "layer2_sentiment": "positive|neutral|negative",
  "layer2_reasoning": "string",
  "gaps": ["string"],
  "summary": "one paragraph overall summary"
}`;
}

/**
 * Strips common wrapping (markdown fences, stray prose) that local models
 * sometimes add even when told not to, then parses JSON.
 */
function extractJson(raw) {
  const fenced = raw.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidate = fenced ? fenced[1] : raw;
  const firstBrace = candidate.indexOf("{");
  const lastBrace = candidate.lastIndexOf("}");
  if (firstBrace === -1 || lastBrace === -1) {
    throw new Error("No JSON object found in model output");
  }
  return JSON.parse(candidate.slice(firstBrace, lastBrace + 1));
}

async function analyzeFeedback({ employeeName, supervisorName, feedbackText }) {
  const prompt = buildPrompt({ employeeName, supervisorName, feedbackText });

  const response = await fetch(`${OLLAMA_URL}/api/generate`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      model: OLLAMA_MODEL,
      prompt,
      stream: false,
      options: { temperature: 0.2 }
    })
  });

  if (!response.ok) {
    const text = await response.text().catch(() => "");
    throw new Error(
      `Ollama request failed (${response.status}). Is "ollama serve" running and is the model pulled? ${text}`
    );
  }

  const data = await response.json();
  const parsed = extractJson(data.response || "");

  // Clamp scores defensively in case the model drifts outside 1-5.
  for (const kpi of KPIS) {
    const val = Number(parsed.kpi_scores?.[kpi.key]);
    parsed.kpi_scores[kpi.key] = Number.isFinite(val)
      ? Math.min(5, Math.max(1, val))
      : 3;
  }

  return parsed;
}

module.exports = { analyzeFeedback, buildPrompt, extractJson };
