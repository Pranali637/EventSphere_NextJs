
"use server";

import { auth } from "@/auth";
import  prisma  from "@/lib/prisma";
import { z } from "zod";
import { revalidatePath } from "next/cache";

const organizerRequestSchema = z.object({
  message: z
    .string()
    .trim()
    .min(20, "Please explain why you want to become an organizer (at least 20 characters).")
    .max(500, "Message cannot exceed 500 characters."),
});

export type OrganizerRequestState = {
  success: boolean;
  message: string;
};

export async function submitOrganizerRequest(
  _prevState: OrganizerRequestState,
  formData: FormData
): Promise<OrganizerRequestState> {
  try {
    // 1. Check authentication
    const session = await auth();

    if (!session?.user?.id) {
      return {
        success: false,
        message: "Please login first.",
      };
    }

    // 2. Only normal users can request organizer access
    if (session.user.role !== "USER") {
      return {
        success: false,
        message: "You cannot submit this request.",
      };
    }

    // 3. Validate form data
    const result = organizerRequestSchema.safeParse({
      message: formData.get("message"),
    });

    if (!result.success) {
      return {
        success: false,
        message: result.error.issues[0].message,
      };
    }

    // 4. Check existing request
    const existingRequest =
      await prisma.organizerRequest.findUnique({
        where: {
          userId: session.user.id,
        },
      });

    if (existingRequest?.status === "PENDING") {
      return {
        success: false,
        message: "You already have a pending request.",
      };
    }

    if (existingRequest?.status === "APPROVED") {
      return {
        success: false,
        message: "You are already an organizer.",
      };
    }

    // 5. Create request or resubmit a rejected request
    await prisma.organizerRequest.upsert({
      where: {
        userId: session.user.id,
      },
      create: {
        userId: session.user.id,
        message: result.data.message,
        status: "PENDING",
      },
      update: {
        message: result.data.message,
        status: "PENDING",
      },
    });

    // 6. Refresh relevant pages
    revalidatePath("/organizer/request");
    revalidatePath("/admin/organizer-requests");

    return {
      success: true,
      message: "Your organizer request has been submitted successfully!",
    };

  } catch (error) {
    console.error("Organizer request error:", error);

    return {
      success: false,
      message: "Something went wrong. Please try again.",
    };
  }
}
