import { db } from "./db";

/**
 * Delete a user's personal data. Removes their email (replaced with a
 * placeholder), sign-in links, consent and parent records, and learning
 * history. Booking and payment rows stay for accounting but no longer
 * identify anyone. Recordings expire on their normal retention schedule.
 */
export async function deleteUserData(userId: string) {
  const upcoming = await db.booking.count({
    where: { studentId: userId, status: "CONFIRMED", startsAt: { gt: new Date() } },
  });
  if (upcoming > 0) throw new Error("Please cancel your upcoming sessions before deleting your account.");

  await db.$transaction([
    db.account.deleteMany({ where: { userId } }),
    db.consentRecord.deleteMany({ where: { userId } }),
    db.assessment.deleteMany({ where: { userId } }),
    db.practiceAttempt.deleteMany({ where: { userId } }),
    db.studentReviewTopic.deleteMany({ where: { userId } }),
    db.sessionReview.updateMany({ where: { studentId: userId }, data: { comment: null } }),
    db.user.update({
      where: { id: userId },
      data: { email: `deleted-${userId}@deleted.invalid`, emailVerified: null, deletedAt: new Date() },
    }),
  ]);
}
