
"use server";

import { auth } from "@/auth";
import prisma from "@/lib/prisma";
import razorpay from "@/lib/razorpay";
import cloudinary from "@/lib/cloudinary";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { randomUUID } from "crypto";

type SubmittedMember = {
  name: string;
  email?: string;
  phone?: string;
  collegeName?: string;
  documentType: "AADHAAR" | "COLLEGE_ID";
};

type UploadedAsset = {
  publicId: string;
  resourceType: "image" | "raw";
};

const MAX_DOCUMENT_SIZE = 5 * 1024 * 1024;

const ALLOWED_DOCUMENT_TYPES = [
  "application/pdf",
  "image/jpeg",
  "image/png",
];

async function uploadMemberDocument(
  file: File,
  eventId: string
): Promise<UploadedAsset> {
  const resourceType =
    file.type === "application/pdf" ? "raw" : "image";

  const publicId = `eventsphere/member-documents/${eventId}/${randomUUID()}`;

  const buffer = Buffer.from(await file.arrayBuffer());

  const result = await new Promise<any>((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      {
        public_id: publicId,
        resource_type: resourceType,
        type: "authenticated",
        overwrite: false,
      },
      (error, result) => {
        if (error || !result) {
          reject(error || new Error("Document upload failed"));
          return;
        }

        resolve(result);
      }
    );

    stream.end(buffer);
  });

  return {
    publicId: result.public_id,
    resourceType,
  };
}

async function deleteUploadedAssets(assets: UploadedAsset[]) {
  await Promise.all(
    assets.map((asset) =>
      cloudinary.uploader
        .destroy(asset.publicId, {
          resource_type: asset.resourceType,
          type: "authenticated",
        })
        .catch((error) => {
          console.error("Cloudinary cleanup failed:", error);
        })
    )
  );
}

function isNextRedirect(error: unknown) {
  return (
    error !== null &&
    typeof error === "object" &&
    "digest" in error &&
    typeof error.digest === "string" &&
    error.digest.startsWith("NEXT_REDIRECT")
  );
}

async function createPendingRazorpayOrder(
  registrationId: string,
  eventId: string,
  amount: number,
  decimalAmount: any
) {
  const amountInPaise = Math.round(amount * 100);

  if (
    !Number.isSafeInteger(amountInPaise) ||
    amountInPaise <= 0
  ) {
    redirect(`/events/${eventId}/register?error=invalid-amount`);
  }

  try {
    const order = await razorpay.orders.create({
      amount: amountInPaise,
      currency: "INR",
      receipt: `reg_${registrationId}`,
    });

    await prisma.payment.create({
      data: {
        registrationId,
        amount: decimalAmount,
        currency: "INR",
        status: "PENDING",
        provider: "RAZORPAY",
        providerOrderId: order.id,
      },
    });
  } catch (error) {
    console.error("Razorpay order creation failed:", error);

    redirect(`/events/${eventId}/register?error=payment-init`);
  }
}

// ==========================================
// REGISTER FOR EVENT
// ==========================================

export async function registerForEvent(formData: FormData) {
  const session = await auth();

  if (!session?.user?.id) {
    redirect("/login");
  }

  if (session.user.role !== "USER") {
    redirect("/");
  }

  const eventId = formData.get("eventId")?.toString();
  const confirmation = formData.get("confirmation")?.toString();

  if (!eventId || confirmation !== "yes") {
    redirect("/dashboard");
  }

  const event = await prisma.event.findUnique({
    where: {
      id: eventId,
    },
    include: {
      registrationConfig: true,
    },
  });

  if (!event || event.status !== "PUBLISHED") {
    redirect("/dashboard");
  }

  if (event.endDate < new Date()) {
    redirect(`/events/${eventId}/register?error=expired`);
  }

  const config = event.registrationConfig;

  // Team size is determined by the organizer's configured limits.
  // A maximum greater than one enables team registration.
  const minTeamSize = Math.max(
    1,
    config?.minTeamSize ?? 1
  );

  const maxTeamSize = Math.max(
    minTeamSize,
    config?.maxTeamSize ?? 1
  );

  const requiresTeamSize = maxTeamSize > 1;

  // Read participant information.
  let members: SubmittedMember[];

  try {
    const membersValue = formData.get("members");

    if (typeof membersValue !== "string") {
      redirect(
        `/events/${eventId}/register?error=invalid-members`
      );
    }

    members = JSON.parse(membersValue);
  } catch (error) {
    if (isNextRedirect(error)) {
      throw error;
    }

    redirect(
      `/events/${eventId}/register?error=invalid-members`
    );
  }

  if (!Array.isArray(members) || members.length === 0) {
    redirect(
      `/events/${eventId}/register?error=invalid-members`
    );
  }

  // Enforce the organizer's team-size limits on the server.
  if (
    members.length < minTeamSize ||
    members.length > maxTeamSize
  ) {
    redirect(
      `/events/${eventId}/register?error=invalid-team-size`
    );
  }

  if (!requiresTeamSize && members.length !== 1) {
    redirect(
      `/events/${eventId}/register?error=invalid-team-size`
    );
  }

  const teamName =
    formData.get("teamName")?.toString().trim() || null;

  if (
    requiresTeamSize &&
    config?.requireTeamName &&
    !teamName
  ) {
    redirect(
      `/events/${eventId}/register?error=team-name-required`
    );
  }

  // Validate all participant details and documents.
  const memberFiles: File[] = [];

  for (let index = 0; index < members.length; index++) {
    const member = members[index];

    if (
      !member ||
      typeof member.name !== "string" ||
      !member.name.trim()
    ) {
      redirect(
        `/events/${eventId}/register?error=invalid-members`
      );
    }

    if (
      config?.collectEmail &&
      config.requireEmail &&
      !member.email?.trim()
    ) {
      redirect(
        `/events/${eventId}/register?error=member-email-required`
      );
    }

    if (
      config?.collectPhone &&
      config.requirePhone &&
      !member.phone?.trim()
    ) {
      redirect(
        `/events/${eventId}/register?error=member-phone-required`
      );
    }

    // College name is optional.
    // It is deliberately not validated as a required field.

    if (
      member.documentType !== "AADHAAR" &&
      member.documentType !== "COLLEGE_ID"
    ) {
      redirect(
        `/events/${eventId}/register?error=invalid-document-type`
      );
    }

    const file = formData.get(`document_${index}`);

    if (!(file instanceof File) || file.size === 0) {
      redirect(
        `/events/${eventId}/register?error=document-required`
      );
    }

    if (file.size > MAX_DOCUMENT_SIZE) {
      redirect(
        `/events/${eventId}/register?error=document-too-large`
      );
    }

    if (!ALLOWED_DOCUMENT_TYPES.includes(file.type)) {
      redirect(
        `/events/${eventId}/register?error=invalid-document-format`
      );
    }

    if (
      config?.allowedDocumentTypes?.length &&
      !config.allowedDocumentTypes.includes(file.type)
    ) {
      redirect(
        `/events/${eventId}/register?error=invalid-document-format`
      );
    }

    memberFiles.push(file);
  }

  const amount = Number(event.ticketPrice);
  const isPaidEvent = amount > 0;

  const existingRegistration = await prisma.registration.findUnique({
    where: {
      userId_eventId: {
        userId: session.user.id,
        eventId,
      },
    },
    include: {
      members: {
        include: {
          documents: true,
        },
      },
    },
  });

  // Handle an existing registration.
  if (
    existingRegistration &&
    existingRegistration.status !== "CANCELLED"
  ) {
    if (existingRegistration.status === "CONFIRMED") {
      redirect(
        `/events/${eventId}/register?error=already-registered`
      );
    }

    if (
      isPaidEvent &&
      existingRegistration.status === "PENDING"
    ) {
      const hasValidDocuments =
        existingRegistration.members.length > 0 &&
        existingRegistration.members.every(
          (member) => member.documents.length > 0
        );

      if (!hasValidDocuments) {
        redirect(
          `/events/${eventId}/register?error=documents-missing`
        );
      }

      const existingPayment = await prisma.payment.findFirst({
        where: {
          registrationId: existingRegistration.id,
          status: "PENDING",
          provider: "RAZORPAY",
          providerOrderId: {
            not: null,
          },
        },
      });

      if (existingPayment?.providerOrderId) {
        redirect(
          `/events/${eventId}/payment?registrationId=${existingRegistration.id}`
        );
      }

      await createPendingRazorpayOrder(
        existingRegistration.id,
        eventId,
        amount,
        event.ticketPrice
      );

      revalidatePath(`/events/${eventId}/register`);

      redirect(
        `/events/${eventId}/payment?registrationId=${existingRegistration.id}`
      );
    }

    redirect(
      `/events/${eventId}/register?error=already-registered`
    );
  }

  // Check event capacity.
  const registrationCount = await prisma.registration.count({
    where: {
      eventId,
      status: {
        not: "CANCELLED",
      },
    },
  });

  if (registrationCount >= event.capacity) {
    redirect(`/events/${eventId}/register?error=full`);
  }

  // Upload every participant's document.
  const uploadedAssets: UploadedAsset[] = [];

  try {
    const uploadedMembers = [];

    for (let index = 0; index < members.length; index++) {
      const member = members[index];
      const file = memberFiles[index];

      const uploaded = await uploadMemberDocument(
        file,
        eventId
      );

      uploadedAssets.push(uploaded);

      uploadedMembers.push({
        name: member.name.trim(),

        email: config?.collectEmail
          ? member.email?.trim() || null
          : null,

        phone: config?.collectPhone
          ? member.phone?.trim() || null
          : null,

        // College is saved only when collection is enabled.
        // An empty value is stored as null.
        collegeName: config?.collectCollege
          ? member.collegeName?.trim() || null
          : null,

        isLeader: index === 0,

        documents: {
          create: {
            documentType: member.documentType,
            originalName: file.name,
            mimeType: file.type,
            sizeBytes: file.size,
            storageKey: uploaded.publicId,
            storageProvider: "CLOUDINARY",
          },
        },
      });
    }

    const registrationStatus = isPaidEvent
      ? "PENDING"
      : "CONFIRMED";

    let registration;

    if (existingRegistration) {
      // Reactivate a cancelled registration.
      registration = await prisma.registration.update({
        where: {
          id: existingRegistration.id,
        },
        data: {
          status: registrationStatus,
          teamName: requiresTeamSize ? teamName : null,

          members: {
            deleteMany: {},
            create: uploadedMembers,
          },
        },
      });
    } else {
      registration = await prisma.registration.create({
        data: {
          userId: session.user.id,
          eventId,
          status: registrationStatus,
          teamName: requiresTeamSize ? teamName : null,

          members: {
            create: uploadedMembers,
          },
        },
      });
    }

    // Free event: confirm registration.
    if (!isPaidEvent) {
      revalidatePath("/dashboard");
      revalidatePath(`/events/${eventId}/register`);

      redirect("/dashboard?registration=success");
    }

    // Paid event: create Razorpay order.
    await createPendingRazorpayOrder(
      registration.id,
      eventId,
      amount,
      event.ticketPrice
    );

    revalidatePath("/dashboard");
    revalidatePath(`/events/${eventId}/register`);

    redirect(
      `/events/${eventId}/payment?registrationId=${registration.id}`
    );
  } catch (error) {
    // Preserve Next.js redirects.
    if (isNextRedirect(error)) {
      throw error;
    }

    console.error("Registration failed:", error);

    await deleteUploadedAssets(uploadedAssets);

    redirect(
      `/events/${eventId}/register?error=registration-failed`
    );
  }
}

// ==========================================
// CREATE RAZORPAY ORDER FOR PENDING REGISTRATION
// ==========================================

export async function createRazorpayOrder(formData: FormData) {
  const session = await auth();

  if (!session?.user?.id) {
    redirect("/login");
  }

  if (session.user.role !== "USER") {
    redirect("/");
  }

  const eventId = formData.get("eventId")?.toString();
  const registrationId = formData
    .get("registrationId")
    ?.toString();

  if (!eventId || !registrationId) {
    redirect("/dashboard");
  }

  const registration = await prisma.registration.findFirst({
    where: {
      id: registrationId,
      eventId,
      userId: session.user.id,
      status: "PENDING",
    },
    include: {
      event: true,
      members: {
        include: {
          documents: true,
        },
      },
    },
  });

  if (
    !registration ||
    registration.event.status !== "PUBLISHED"
  ) {
    redirect("/dashboard");
  }

  if (registration.event.endDate < new Date()) {
    redirect(`/events/${eventId}/register?error=expired`);
  }

  const hasValidDocuments =
    registration.members.length > 0 &&
    registration.members.every(
      (member) => member.documents.length > 0
    );

  if (!hasValidDocuments) {
    redirect(
      `/events/${eventId}/register?error=documents-missing`
    );
  }

  const amount = Number(registration.event.ticketPrice);
  const amountInPaise = Math.round(amount * 100);

  if (
    !Number.isSafeInteger(amountInPaise) ||
    amountInPaise <= 0
  ) {
    redirect(
      `/events/${eventId}/register?error=invalid-amount`
    );
  }

  const existingPayment = await prisma.payment.findFirst({
    where: {
      registrationId,
      status: "PENDING",
      provider: "RAZORPAY",
      providerOrderId: {
        not: null,
      },
    },
  });

  if (existingPayment?.providerOrderId) {
    redirect(
      `/events/${eventId}/payment?registrationId=${registrationId}`
    );
  }

  try {
    const order = await razorpay.orders.create({
      amount: amountInPaise,
      currency: "INR",
      receipt: `reg_${registrationId}`,
    });

    await prisma.payment.create({
      data: {
        registrationId,
        amount: registration.event.ticketPrice,
        currency: "INR",
        status: "PENDING",
        provider: "RAZORPAY",
        providerOrderId: order.id,
      },
    });
  } catch (error) {
    console.error("Razorpay order creation failed:", error);

    redirect(
      `/events/${eventId}/register?error=payment-init`
    );
  }

  revalidatePath(`/events/${eventId}/register`);

  redirect(
    `/events/${eventId}/payment?registrationId=${registrationId}`
  );
}
