const { KPIS } = require("./rubric");

const MIN_SAMPLES_FOR_BIAS = 3; // don't flag bias off a single review
const LENIENT_THRESHOLD = 0.75; // avg KPI points above the overall mean
const STRICT_THRESHOLD = -0.75; // avg KPI points below the overall mean

function overallAverageScore(records) {
  if (records.length === 0) return null;
  let sum = 0;
  let count = 0;
  for (const r of records) {
    for (const kpi of KPIS) {
      sum += r.analysis.kpi_scores[kpi.key];
      count++;
    }
  }
  return sum / count;
}

function supervisorAverageScore(records) {
  if (records.length === 0) return null;
  let sum = 0;
  let count = 0;
  for (const r of records) {
    for (const kpi of KPIS) {
      sum += r.analysis.kpi_scores[kpi.key];
      count++;
    }
  }
  return sum / count;
}

/**
 * Flags a supervisor as potentially lenient or strict if their average
 * KPI score deviates from the org-wide average by more than a threshold,
 * once they have enough reviews on record to make the comparison meaningful.
 */
function detectBias(allRecords, supervisorName) {
  const overallAvg = overallAverageScore(allRecords);
  const supervisorRecords = allRecords.filter(
    (r) => r.supervisorName === supervisorName
  );
  const supervisorAvg = supervisorAverageScore(supervisorRecords);

  if (overallAvg === null || supervisorAvg === null) {
    return { flagged: false, reason: "Not enough data yet." };
  }
  if (supervisorRecords.length < MIN_SAMPLES_FOR_BIAS) {
    return {
      flagged: false,
      reason: `Only ${supervisorRecords.length} review(s) on record — need ${MIN_SAMPLES_FOR_BIAS}+ to assess bias.`,
      overallAvg: round(overallAvg),
      supervisorAvg: round(supervisorAvg)
    };
  }

  const delta = supervisorAvg - overallAvg;
  if (delta >= LENIENT_THRESHOLD) {
    return {
      flagged: true,
      direction: "lenient",
      reason: `${supervisorName}'s average score (${round(supervisorAvg)}) runs ${round(delta)} points above the org average (${round(overallAvg)}) — reviews may be inflated.`,
      overallAvg: round(overallAvg),
      supervisorAvg: round(supervisorAvg)
    };
  }
  if (delta <= STRICT_THRESHOLD) {
    return {
      flagged: true,
      direction: "strict",
      reason: `${supervisorName}'s average score (${round(supervisorAvg)}) runs ${round(Math.abs(delta))} points below the org average (${round(overallAvg)}) — reviews may be overly harsh.`,
      overallAvg: round(overallAvg),
      supervisorAvg: round(supervisorAvg)
    };
  }
  return {
    flagged: false,
    reason: "Within normal range of the org average.",
    overallAvg: round(overallAvg),
    supervisorAvg: round(supervisorAvg)
  };
}

function round(n) {
  return Math.round(n * 100) / 100;
}

module.exports = { detectBias };
