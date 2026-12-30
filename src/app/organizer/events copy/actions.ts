
"use server";

import { auth } from "@/auth";
import prisma from "@/lib/prisma";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

async function checkAdmin() {
  const session = await auth();

  if (!session?.user?.id) {
    redirect("/login");
  }

  if (session.user.role !== "ADMIN") {
    redirect("/");
  }
}

export async function approveEvent(formData: FormData) {
  await checkAdmin();

  const eventId = formData.get("eventId");
  const reviewMessage = formData.get("reviewMessage");

  if (typeof eventId !== "string" || !eventId) {
    redirect("/admin/events");
  }

  await prisma.event.updateMany({
    where: {
      id: eventId,
      status: "PENDING_REVIEW",
    },
    data: {
      status: "APPROVED",
      reviewMessage:
        typeof reviewMessage === "string" && reviewMessage.trim()
          ? reviewMessage.trim()
          : null,
      reviewedAt: new Date(),
    },
  });

  revalidatePath("/admin/events");
  revalidatePath("/admin/dashboard");
  revalidatePath("/organizer/dashboard");

  redirect("/admin/events?success=approved");
}

export async function rejectEvent(formData: FormData) {
  await checkAdmin();

  const eventId = formData.get("eventId");
  const reviewMessage = formData.get("reviewMessage");

  if (typeof eventId !== "string" || !eventId) {
    redirect("/admin/events");
  }

  if (
    typeof reviewMessage !== "string" ||
    !reviewMessage.trim()
  ) {
    redirect("/admin/events?error=message");
  }

  await prisma.event.updateMany({
    where: {
      id: eventId,
      status: "PENDING_REVIEW",
    },
    data: {
      status: "REJECTED",
      reviewMessage: reviewMessage.trim(),
      reviewedAt: new Date(),
    },
  });

  revalidatePath("/admin/events");
  revalidatePath("/admin/dashboard");
  revalidatePath("/organizer/dashboard");

  redirect("/admin/events?success=rejected");
}
