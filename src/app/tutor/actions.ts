"use server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/session";
import { TERMS_VERSION } from "@/lib/legal";
import { normalizePhone } from "@/lib/consent-rules";

async function myProfile() {
  const u = await requireUser("/tutor");
  const p = await db.tutorProfile.findUnique({ where: { userId: u.id } });
  if (!p) throw new Error("No tutor profile");
  return p;
}

const Profile = z.object({
  displayName: z.string().trim().min(2).max(60),
  bio: z.string().trim().max(1500),
  timezone: z.string().refine((tz) => { try { new Intl.DateTimeFormat("en", { timeZone: tz }); return true; } catch { return false; } }),
});

export async function applyOrUpdateProfile(fd: FormData) {
  const u = await requireUser("/tutor");
  const data = Profile.parse({ displayName: fd.get("displayName"), bio: fd.get("bio"), timezone: fd.get("timezone") });
  const existing = await db.tutorProfile.findUnique({ where: { userId: u.id } });
  if (!existing) {
    if (fd.get("isAdult") !== "on" || fd.get("acceptedTerms") !== "on" || fd.get("recordingConsent") !== "on")
      throw new Error("Please confirm all three agreements to apply.");
    await db.consentRecord.create({
      data: {
        userId: u.id, termsVersion: TERMS_VERSION, ageBracket: "ADULT", acceptedTerms: true,
        recordingConsent: true, isTutorAgreement: true,
      },
    });
  }
  await db.tutorProfile.upsert({ where: { userId: u.id }, create: { userId: u.id, ...data }, update: data });
  if (u.role === "STUDENT") await db.user.update({ where: { id: u.id }, data: { role: "TUTOR" } });
  revalidatePath("/tutor");
}

export async function setCourseTopics(fd: FormData) {
  const p = await myProfile();
  const courseId = String(fd.get("courseId"));
  const chosen = fd.getAll("topicId").map(String);
  const courseTopics = await db.topic.findMany({ where: { courseId }, select: { id: true } });
  const valid = new Set(courseTopics.map((t) => t.id));
  await db.$transaction([
    db.tutorTopic.deleteMany({ where: { tutorId: p.id, topicId: { in: [...valid] } } }),
    db.tutorTopic.createMany({ data: chosen.filter((id) => valid.has(id)).map((topicId) => ({ tutorId: p.id, topicId })) }),
  ]);
  revalidatePath("/tutor");
}

const toMin = (hhmm: string) => { const [h, m] = hhmm.split(":").map(Number); return h * 60 + m; };

export async function addAvailability(fd: FormData) {
  const p = await myProfile();
  const days = fd.getAll("dayOfWeek").map(Number).filter((d) => d >= 1 && d <= 7);
  const startMinute = toMin(String(fd.get("start")));
  const endMinute = toMin(String(fd.get("end")));
  if (!(endMinute > startMinute)) throw new Error("End must be after start");
  await db.availabilityRule.createMany({ data: days.map((dayOfWeek) => ({ tutorId: p.id, dayOfWeek, startMinute, endMinute })) });
  revalidatePath("/tutor");
}

export async function removeAvailability(fd: FormData) {
  const p = await myProfile();
  await db.availabilityRule.deleteMany({ where: { id: String(fd.get("id")), tutorId: p.id } });
  revalidatePath("/tutor");
}

export async function setReminderPrefs(fd: FormData) {
  const p = await myProfile();
  const smsOptIn = fd.get("smsOptIn") === "on";
  const rawPhone = String(fd.get("phone") ?? "").trim();
  const phone = rawPhone ? normalizePhone(rawPhone) : null;
  if (rawPhone && !phone) throw new Error("Enter a valid 10-digit US phone number.");
  if (smsOptIn && !phone) throw new Error("Add a phone number to get text reminders.");
  await db.tutorProfile.update({
    where: { id: p.id },
    data: {
      phone,
      emailReminders: fd.get("emailReminders") === "on",
      smsOptIn,
      smsOptInAt: smsOptIn ? (p.smsOptIn ? p.smsOptInAt : new Date()) : null,
    },
  });
  revalidatePath("/tutor");
}
