import Link from "next/link";
import { MASTERY_LABEL, type Mastery } from "@/lib/mastery";
import type { CourseProgress } from "@/lib/progress";

/**
 * One square per topic, in course order. Squares link to the topic page when
 * `linkTopics` is set (the student's own dashboard); parents and admins see the
 * same squares read-only.
 */
export function TopicSquares({ course, linkTopics }: { course: CourseProgress; linkTopics?: boolean }) {
  return (
    <div className="squares" role="list" aria-label={`${course.name} topics`}>
      {course.topics.map((t) => {
        const label = `${t.order + 1}. ${t.name}: ${MASTERY_LABEL[t.mastery]}${t.answered ? ` (${t.correct}/${t.answered} correct)` : ""}`;
        return linkTopics ? (
          <Link key={t.id} href={`/topics/${t.id}`} className={`sq ${t.mastery}`} title={label} aria-label={label} role="listitem" />
        ) : (
          <span key={t.id} className={`sq ${t.mastery}`} title={label} aria-label={label} role="listitem" />
        );
      })}
    </div>
  );
}

export function SquaresLegend() {
  return (
    <div className="legend small muted">
      {(["green", "yellow", "red", "blank"] as Mastery[]).map((m) => (
        <span key={m}><span className={`sq ${m}`} aria-hidden /> {MASTERY_LABEL[m]}</span>
      ))}
    </div>
  );
}

export function CourseCounts({ c }: { c: CourseProgress }) {
  return (
    <span className="small muted">
      {c.counts.green} mastered · {c.counts.yellow} in progress · {c.counts.red} to review · {c.counts.blank} not started
    </span>
  );
}
