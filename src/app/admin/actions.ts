"use server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { BookingStatus, TutorStatus } from "@prisma/client";
import { db } from "@/lib/db";
import { requireRole } from "@/lib/session";
import { cancelBooking, issueRefund, recomputeTutorRating, setOutcome } from "@/lib/booking";
import { deleteUserData } from "@/lib/account";
import { deleteRecording, setLegalHold } from "@/lib/recording";

export async function setTutorStatus(fd: FormData) {
  await requireRole("ADMIN");
  const status = z.nativeEnum(TutorStatus).parse(fd.get("status"));
  const tutorId = String(fd.get("tutorId"));
  await db.tutorProfile.update({
    where: { id: tutorId },
    data: { status, ...(status === "APPROVED" ? { approvedAt: new Date() } : {}) },
  });
  await recomputeTutorRating(tutorId);
  revalidatePath("/admin", "layout");
}

export async function addAdminAssessment(fd: FormData) {
  const admin = await requireRole("ADMIN");
  const tutorId = String(fd.get("tutorId"));
  const score = z.coerce.number().int().min(1).max(5).parse(fd.get("score"));
  await db.adminAssessment.create({ data: { tutorId, adminId: admin.id, score, notes: String(fd.get("notes") ?? "") } });
  await recomputeTutorRating(tutorId);
  revalidatePath("/admin", "layout");
}

export async function setBookingOutcome(fd: FormData) {
  await requireRole("ADMIN");
  const status = z.nativeEnum(BookingStatus).parse(fd.get("status"));
  await setOutcome(String(fd.get("bookingId")), status);
  revalidatePath("/admin", "layout");
}

// ---- Parent consent verification (students under 13) ----
export async function verifyParentConsent(fd: FormData) {
  const admin = await requireRole("ADMIN");
  await db.consentRecord.updateMany({
    where: { userId: String(fd.get("userId")), ageBracket: "UNDER_13", parentVerifiedAt: null },
    data: { parentVerifiedAt: new Date(), parentVerifiedBy: admin.id },
  });
  revalidatePath("/admin", "layout");
}

/** Consent could not be confirmed: delete the child's information (COPPA). */
export async function rejectParentConsent(fd: FormData) {
  await requireRole("ADMIN");
  await deleteUserData(String(fd.get("userId")));
  revalidatePath("/admin", "layout");
}

// ---- Cancellations & refunds ----
export async function adminCancelBooking(fd: FormData) {
  await requireRole("ADMIN");
  await cancelBooking(String(fd.get("bookingId")), "ADMIN");
  revalidatePath("/admin", "layout");
}

/** Discretionary full refund (e.g. technical problem on our side), without changing the outcome. */
export async function adminRefund(fd: FormData) {
  await requireRole("ADMIN");
  const b = await db.booking.findUniqueOrThrow({ where: { id: String(fd.get("bookingId")) } });
  await issueRefund(b.id, b.amountCents, String(fd.get("reason") || "Discretionary refund by administrator"));
  revalidatePath("/admin", "layout");
}

// ---- Recordings ----
export async function holdRecording(fd: FormData) {
  const admin = await requireRole("ADMIN");
  const hold = fd.get("hold") === "true";
  await setLegalHold(String(fd.get("recordingId")), admin.id, hold, String(fd.get("reason") ?? "") || undefined);
  revalidatePath("/admin", "layout");
}

export async function removeRecording(fd: FormData) {
  const admin = await requireRole("ADMIN");
  await deleteRecording(String(fd.get("recordingId")), admin.id);
  revalidatePath("/admin", "layout");
}
