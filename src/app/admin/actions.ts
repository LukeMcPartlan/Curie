"use server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { BookingStatus, TutorStatus } from "@prisma/client";
import { db } from "@/lib/db";
import { requireRole } from "@/lib/session";
import { recomputeTutorRating, setOutcome } from "@/lib/booking";

export async function setTutorStatus(fd: FormData) {
  await requireRole("ADMIN");
  const status = z.nativeEnum(TutorStatus).parse(fd.get("status"));
  const tutorId = String(fd.get("tutorId"));
  await db.tutorProfile.update({
    where: { id: tutorId },
    data: { status, ...(status === "APPROVED" ? { approvedAt: new Date() } : {}) },
  });
  await recomputeTutorRating(tutorId);
  revalidatePath("/admin");
}

export async function addAdminAssessment(fd: FormData) {
  const admin = await requireRole("ADMIN");
  const tutorId = String(fd.get("tutorId"));
  const score = z.coerce.number().int().min(1).max(5).parse(fd.get("score"));
  await db.adminAssessment.create({ data: { tutorId, adminId: admin.id, score, notes: String(fd.get("notes") ?? "") } });
  await recomputeTutorRating(tutorId);
  revalidatePath("/admin");
}

export async function setBookingOutcome(fd: FormData) {
  await requireRole("ADMIN");
  const status = z.nativeEnum(BookingStatus).parse(fd.get("status"));
  await setOutcome(String(fd.get("bookingId")), status);
  revalidatePath("/admin");
}
