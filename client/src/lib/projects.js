// Mirror of the PROJECTS enum in server/src/models/Task.js — the hardcoded
// product list the Master Board filters by. Add a project here AND in the
// model enum to introduce a new one.
export const PROJECTS = ["Master App", "Master Web App", "Medzzapp Mobile", "ERP", "Other"];

// Per-project ticket-key prefix (mirror of PROJECT_PREFIX in server Task model).
export const PROJECT_PREFIX = {
  "Master App": "MA",
  "Master Web App": "MWA",
  "Medzzapp Mobile": "MM",
  ERP: "ERP",
  Other: "V",
};
