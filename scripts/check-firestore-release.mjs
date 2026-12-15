import { readFileSync } from "node:fs";

const rules = readFileSync(new URL("../firestore.rules", import.meta.url), "utf8");
if (rules.includes("REPLACE_WITH_APPROVED_")) {
  console.error("This checkout contains a Firestore template. Follow the coordinated release in PRODUCTION_DEPLOYMENT_CHECKLIST.md.");
  process.exitCode = 1;
}
