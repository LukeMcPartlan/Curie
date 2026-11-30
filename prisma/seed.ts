import { readdirSync, readFileSync } from "node:fs";
import { PrismaClient } from "@prisma/client";
import { CATALOG, slugify } from "./catalog";
import { importQuestionFile } from "../src/lib/question-import";

const db = new PrismaClient();

async function main() {
  for (const c of CATALOG) {
    const course = await db.course.upsert({
      where: { slug: c.slug },
      create: { slug: c.slug, name: c.name, kind: c.kind, subject: c.subject, note: c.note },
      update: { name: c.name, kind: c.kind, subject: c.subject, note: c.note ?? null },
    });
    // Shift existing orders out of the way so re-ordering doesn't hit the unique index.
    await db.topic.updateMany({ where: { courseId: course.id }, data: { order: { increment: 10_000 } } });
    for (const [order, name] of c.topics.entries()) {
      const slug = slugify(name);
      await db.topic.upsert({
        where: { courseId_slug: { courseId: course.id, slug } },
        create: { courseId: course.id, slug, name, order },
        update: { name, order },
      });
    }
  }
  console.log(`Seeded ${CATALOG.length} courses.`);

  for (const f of readdirSync("data/questions").filter((f) => f.endsWith(".json"))) {
    const r = await importQuestionFile(db, JSON.parse(readFileSync(`data/questions/${f}`, "utf8")));
    console.log(`  ${f}: ${r.count} questions → ${r.course}`);
  }
}

main().finally(() => db.$disconnect());
