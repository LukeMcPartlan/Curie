/**
 * Usage: npm run import:questions -- data/questions/algebra-1-june-2023.json [more files...]
 * Idempotent: re-importing updates questions matched by (course, exam, administration, number).
 */
import { readFileSync } from "node:fs";
import { PrismaClient } from "@prisma/client";
import { importQuestionFile } from "../src/lib/question-import";

const db = new PrismaClient();
const files = process.argv.slice(2);
if (!files.length) {
  console.error("Usage: npm run import:questions -- <file.json> [...]");
  process.exit(1);
}
async function main() {
  for (const f of files) {
    const r = await importQuestionFile(db, JSON.parse(readFileSync(f, "utf8")));
    console.log(`${f}: imported ${r.count} questions into ${r.course}`);
  }
  await db.$disconnect();
}

main();
