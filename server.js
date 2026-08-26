require("dotenv").config();
const path = require("path");
const express = require("express");
const cors = require("cors");

const { analyzeFeedback } = require("./src/llm");
const { addRecord, getAll } = require("./src/store");
const { detectBias } = require("./src/bias");
const { KPIS } = require("./src/rubric");

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, "public")));

// Expose the rubric so the frontend can render KPI labels without duplicating them.
app.get("/api/rubric", (req, res) => {
  res.json({ kpis: KPIS });
});

app.post("/api/analyze", async (req, res) => {
  const { employeeName, supervisorName, feedbackText } = req.body || {};

  if (!employeeName || !supervisorName || !feedbackText) {
    return res.status(400).json({
      error: "employeeName, supervisorName, and feedbackText are all required."
    });
  }

  try {
    const analysis = await analyzeFeedback({
      employeeName,
      supervisorName,
      feedbackText
    });

    const record = addRecord({ employeeName, supervisorName, feedbackText, analysis });
    const bias = detectBias(getAll(), supervisorName);

    res.json({ record, bias });
  } catch (err) {
    console.error(err);
    res.status(502).json({ error: err.message });
  }
});

app.get("/api/records", (req, res) => {
  res.json({ records: getAll() });
});

app.get("/api/bias/:supervisorName", (req, res) => {
  res.json(detectBias(getAll(), req.params.supervisorName));
});

app.listen(PORT, () => {
  console.log(`Trinethra running at http://localhost:${PORT}`);
});
