// Simple in-memory store. Good enough for a demo / internship deliverable —
// swap for SQLite (you already know Flask+SQLite from PyShop, so better-sqlite3
// is the natural next step) if you want persistence across restarts.

const records = [];
let nextId = 1;

function addRecord(record) {
  const withId = { id: nextId++, createdAt: new Date().toISOString(), ...record };
  records.push(withId);
  return withId;
}

function getAll() {
  return records;
}

function getBySupervisor(supervisorName) {
  return records.filter((r) => r.supervisorName === supervisorName);
}

module.exports = { addRecord, getAll, getBySupervisor };
