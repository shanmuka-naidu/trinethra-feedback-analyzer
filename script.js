const form = document.getElementById("feedback-form");
const submitBtn = document.getElementById("submit-btn");
const statusEl = document.getElementById("status");
const resultSection = document.getElementById("result-section");

let rubric = [];

async function loadRubric() {
  const res = await fetch("/api/rubric");
  const data = await res.json();
  rubric = data.kpis;
}

function sentimentClass(value) {
  return ["positive", "neutral", "negative"].includes(value) ? value : "neutral";
}

function renderResult({ record, bias }) {
  resultSection.hidden = false;
  const { analysis } = record;

  const l1 = document.getElementById("layer1");
  const l2 = document.getElementById("layer2");
  l1.textContent = analysis.layer1_sentiment;
  l1.className = "pill " + sentimentClass(analysis.layer1_sentiment);
  l2.textContent = analysis.layer2_sentiment;
  l2.className = "pill " + sentimentClass(analysis.layer2_sentiment);

  document.getElementById("layer2-reasoning").textContent =
    analysis.layer2_reasoning || "";

  const kpiContainer = document.getElementById("kpi-bars");
  kpiContainer.innerHTML = "";
  for (const kpi of rubric) {
    const score = analysis.kpi_scores[kpi.key] ?? 0;
    const row = document.createElement("div");
    row.className = "kpi-row";
    row.innerHTML = `
      <span class="kpi-label">${kpi.label}</span>
      <div class="kpi-track"><div class="kpi-fill" style="width:${(score / 5) * 100}%"></div></div>
      <span class="kpi-score">${score}</span>
    `;
    kpiContainer.appendChild(row);
  }

  const gapsEl = document.getElementById("gaps");
  gapsEl.innerHTML = "";
  (analysis.gaps || []).forEach((gap) => {
    const li = document.createElement("li");
    li.textContent = gap;
    gapsEl.appendChild(li);
  });
  if (!analysis.gaps || analysis.gaps.length === 0) {
    gapsEl.innerHTML = "<li>None noted.</li>";
  }

  document.getElementById("summary").textContent = analysis.summary || "";

  const biasBox = document.getElementById("bias-box");
  biasBox.textContent = bias.reason;
  biasBox.className = "bias-box" + (bias.flagged ? " flagged" : "");

  loadHistory();
}

async function loadHistory() {
  const res = await fetch("/api/records");
  const data = await res.json();
  const list = document.getElementById("history-list");
  list.innerHTML = "";
  data.records
    .slice()
    .reverse()
    .forEach((r) => {
      const div = document.createElement("div");
      div.className = "history-item";
      div.innerHTML = `
        <strong>${r.employeeName}</strong> — reviewed by ${r.supervisorName}
        <div class="history-meta">${new Date(r.createdAt).toLocaleString()} · Layer2: ${r.analysis.layer2_sentiment}</div>
      `;
      list.appendChild(div);
    });
}

form.addEventListener("submit", async (e) => {
  e.preventDefault();
  submitBtn.disabled = true;
  statusEl.textContent = "Analyzing with local LLM... this can take a few seconds.";

  const payload = {
    employeeName: document.getElementById("employeeName").value.trim(),
    supervisorName: document.getElementById("supervisorName").value.trim(),
    feedbackText: document.getElementById("feedbackText").value.trim()
  };

  try {
    const res = await fetch("/api/analyze", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || "Analysis failed.");
    statusEl.textContent = "";
    renderResult(data);
  } catch (err) {
    statusEl.textContent = "Error: " + err.message;
  } finally {
    submitBtn.disabled = false;
  }
});

loadRubric();
loadHistory();
