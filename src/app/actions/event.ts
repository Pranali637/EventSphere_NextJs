
"use server";

import { auth } from "@/auth";
import prisma from "@/lib/prisma";
import cloudinary from "@/lib/cloudinary";
import { createEventSchema } from "@/lib/validations/event";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

export type CreateEventResult = {
  errors: Record<string, string>;
} | null;

export async function createEvent(
  formData: FormData
): Promise<CreateEventResult> {
  const session = await auth();

  if (!session?.user?.id) redirect("/login");
  if (session.user.role !== "ORGANIZER") redirect("/");

  const errors: Record<string, string> = {};

  // Team registration setting
  const requiresTeamSize =
    formData.get("requiresTeamSize") === "yes";

  const minTeamSize = requiresTeamSize
    ? formData.get("minTeamSize")
    : "1";

  const maxTeamSize = requiresTeamSize
    ? formData.get("maxTeamSize")
    : "1";

  const requireTeamName =
    requiresTeamSize &&
    formData.get("requireTeamName") === "on";

  // Image validation
  const imageFile = formData.get("eventImage");

  if (!(imageFile instanceof File) || imageFile.size === 0) {
    errors.eventImage = "Please select an event image.";
  } else {
    const allowedTypes = [
      "image/jpeg",
      "image/png",
      "image/webp",
    ];

    if (!allowedTypes.includes(imageFile.type)) {
      errors.eventImage =
        "Only JPG, PNG and WEBP images are allowed.";
    } else if (imageFile.size > 5 * 1024 * 1024) {
      errors.eventImage = "Image size must not exceed 5 MB.";
    }
  }

  // Coordinator details
  const coordinators = [
    {
      name: formData.get("coordinator1Name"),
      email: formData.get("coordinator1Email"),
      phone: formData.get("coordinator1Phone"),
      designation: formData.get("coordinator1Designation"),
    },
    {
      name: formData.get("coordinator2Name"),
      email: formData.get("coordinator2Email"),
      phone: formData.get("coordinator2Phone"),
      designation: formData.get("coordinator2Designation"),
    },
  ];

  // Registration requirements
  const requireEmail = formData.get("requireEmail") === "on";
  const requirePhone = formData.get("requirePhone") === "on";
  const requireCollege = formData.get("requireCollege") === "on";

  const collectEmail =
    formData.get("collectEmail") === "on" || requireEmail;

  const collectPhone =
    formData.get("collectPhone") === "on" || requirePhone;

  const collectCollege =
    formData.get("collectCollege") === "on" || requireCollege;

  const validatedFields = createEventSchema.safeParse({
    title: formData.get("title"),
    description: formData.get("description"),
    category: formData.get("category"),
    location: formData.get("location"),
    startDate: formData.get("startDate"),
    endDate: formData.get("endDate"),
    capacity: formData.get("capacity"),
    ticketPrice: formData.get("ticketPrice"),
    coordinators,

    minTeamSize,
    maxTeamSize,
    requireTeamName,

    collectEmail,
    requireEmail,
    collectPhone,
    requirePhone,
    collectCollege,
    requireCollege,

    requireDocument: formData.get("requireDocument") === "on",
    documentLabel:
      formData.get("documentLabel")?.toString() || "",
  });

  if (!validatedFields.success) {
    for (const issue of validatedFields.error.issues) {
      const path = issue.path.join(".");

      const coordinatorMatch = path.match(
        /^coordinators\.(\d+)\.(name|email|phone|designation)$/
      );

      if (coordinatorMatch) {
        const coordinatorNumber =
          Number(coordinatorMatch[1]) + 1;

        const fieldName =
          coordinatorMatch[2].charAt(0).toUpperCase() +
          coordinatorMatch[2].slice(1);

        errors[`coordinator${coordinatorNumber}${fieldName}`] =
          issue.message;
      } else if (path && !errors[path]) {
        errors[path] = issue.message;
      }
    }
  }

  // Timezone validation
  const timezoneOffset = Number(
    formData.get("timezoneOffset")
  );

  if (
    !Number.isInteger(timezoneOffset) ||
    timezoneOffset < -840 ||
    timezoneOffset > 840
  ) {
    errors.timezoneOffset =
      "Invalid timezone. Please refresh the page.";
  }

  if (!validatedFields.success || Object.keys(errors).length > 0) {
  return { errors };
}

const data = validatedFields.data;

  // Convert local date/time to UTC
  function convertLocalDateTime(value: string) {
    const [datePart, timePart] = value.split("T");
    const [year, month, day] = datePart.split("-").map(Number);
    const [hours, minutes] = timePart.split(":").map(Number);

    return new Date(
      Date.UTC(year, month - 1, day, hours, minutes) +
        timezoneOffset * 60 * 1000
    );
  }

  const startDateValue = convertLocalDateTime(data.startDate);
  const endDateValue = convertLocalDateTime(data.endDate);

  const minimumStartDate = new Date(
    Date.now() + 5 * 24 * 60 * 60 * 1000
  );

  if (startDateValue < minimumStartDate) {
    return {
      errors: {
        startDate:
          "Events must be scheduled at least 5 days in advance.",
      },
    };
  }

  if (endDateValue <= startDateValue) {
    return {
      errors: {
        endDate: "End date must be after start date.",
      },
    };
  }

  if (!(imageFile instanceof File)) {
    return {
      errors: {
        eventImage: "Please select an event image.",
      },
    };
  }

  // Upload image to Cloudinary
  const imageBuffer = Buffer.from(
    await imageFile.arrayBuffer()
  );

  const base64Image = imageBuffer.toString("base64");
  const imageData =
    `data:${imageFile.type};base64,${base64Image}`;

  const uploadedImage = await cloudinary.uploader.upload(
    imageData,
    {
      folder: "eventsphere/events",
      resource_type: "image",
    }
  );

  // Create event and registration configuration
  await prisma.event.create({
    data: {
      title: data.title,
      description: data.description,
      category: data.category,
      location: data.location,
      startDate: startDateValue,
      endDate: endDateValue,
      capacity: data.capacity,
      ticketPrice: data.ticketPrice,
      organizerId: session.user.id,
      imageUrl: uploadedImage.secure_url,
      status: "PENDING_REVIEW",

      coordinators: {
        create: data.coordinators,
      },

      registrationConfig: {
        create: {
          requiresTeamSize,
          minTeamSize: requiresTeamSize
            ? data.minTeamSize
            : 1,
          maxTeamSize: requiresTeamSize
            ? data.maxTeamSize
            : 1,
          requireTeamName,

          collectEmail: data.collectEmail,
          requireEmail: data.requireEmail,

          collectPhone: data.collectPhone,
          requirePhone: data.requirePhone,

          collectCollege: data.collectCollege,
          requireCollege: data.requireCollege,

          requireDocument: data.requireDocument,
          documentLabel: data.documentLabel || null,
        },
      },
    },
  });

  revalidatePath("/organizer/dashboard");

  redirect("/organizer/dashboard?submitted=true");
}

// ==========================================
// PUBLISH APPROVED EVENT
// ==========================================

export async function publishEvent(formData: FormData) {
  const session = await auth();

  if (!session?.user?.id) redirect("/login");
  if (session.user.role !== "ORGANIZER") redirect("/");

  const eventId = formData.get("eventId")?.toString();

  if (!eventId) {
    redirect("/organizer/dashboard?error=invalid-event");
  }

  const result = await prisma.event.updateMany({
    where: {
      id: eventId,
      organizerId: session.user.id,
      status: "APPROVED",
    },
    data: {
      status: "PUBLISHED",
      publishedAt: new Date(),
    },
  });

  if (result.count === 0) {
    redirect("/organizer/dashboard?error=publish-failed");
  }

  revalidatePath("/organizer/dashboard");
  revalidatePath("/dashboard");
  revalidatePath("/admin/events/reviewed");
  revalidatePath(`/organizer/events/${eventId}`);
  revalidatePath(`/admin/events/${eventId}`);

  redirect("/organizer/dashboard?published=true");
}
