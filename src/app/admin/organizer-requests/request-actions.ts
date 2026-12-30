
"use server";

import { auth } from "@/auth";
import prisma from "@/lib/prisma";
import { revalidatePath } from "next/cache";

async function checkAdmin() {
  const session = await auth();

  if (!session?.user?.id || session.user.role !== "ADMIN") {
    throw new Error("Unauthorized access");
  }
}

// Approve organizer request
export async function approveOrganizerRequest(formData: FormData) {
  await checkAdmin();

  const requestId = formData.get("requestId");

  if (typeof requestId !== "string" || !requestId) {
    throw new Error("Invalid request ID");
  }

  await prisma.$transaction(async (tx) => {
    const request = await tx.organizerRequest.findUnique({
      where: { id: requestId },
    });

    if (!request || request.status !== "PENDING") {
      throw new Error("Request not found or already processed");
    }

    // Change request status
    await tx.organizerRequest.update({
      where: { id: requestId },
      data: { status: "APPROVED" },
    });

    // Change user role
    await tx.user.update({
      where: { id: request.userId },
      data: { role: "ORGANIZER" },
    });
  });

  revalidatePath("/admin/organizer-requests");
  revalidatePath("/organizer/request");
}

// Reject organizer request
export async function rejectOrganizerRequest(formData: FormData) {
  await checkAdmin();

  const requestId = formData.get("requestId");

  if (typeof requestId !== "string" || !requestId) {
    throw new Error("Invalid request ID");
  }

  const result = await prisma.organizerRequest.updateMany({
    where: {
      id: requestId,
      status: "PENDING",
    },
    data: {
      status: "REJECTED",
    },
  });

  if (result.count !== 1) {
    throw new Error("Request not found or already processed");
  }

  revalidatePath("/admin/organizer-requests");
  revalidatePath("/organizer/request");
}
