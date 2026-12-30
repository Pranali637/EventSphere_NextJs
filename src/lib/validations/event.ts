
import { z } from "zod";

const coordinatorSchema = z.object({
  name: z.string().trim().min(2, "Coordinator name is required"),
  email: z.string().trim().email("Enter a valid coordinator email"),
  phone: z.string().trim().min(10, "Enter a valid phone number"),
  designation: z.string().trim().optional(),
});

export const createEventSchema = z
  .object({
    title: z.string().trim().min(3, "Title must contain at least 3 characters"),

    description: z.string().trim().min(20, "Description must contain at least 20 characters"),

    category: z.string().trim().min(1, "Please select a category"),

    location: z.string().trim().min(3, "Please enter the event location"),

    startDate: z.string().min(1, "Start date is required"),

    endDate: z.string().min(1, "End date is required"),

    capacity: z.coerce.number().int().positive("Capacity must be greater than 0"),

    ticketPrice: z.coerce.number().min(0, "Ticket price cannot be negative"),

    coordinators: z
      .array(coordinatorSchema)
      .min(2, "At least two coordinators are required"),

    // Dynamic registration configuration
    minTeamSize: z.coerce.number().int().min(1).max(4),

    maxTeamSize: z.coerce.number().int().min(1).max(4),

    requireTeamName: z.boolean(),

    collectEmail: z.boolean(),
    requireEmail: z.boolean(),

    collectPhone: z.boolean(),
    requirePhone: z.boolean(),

    collectCollege: z.boolean(),
    requireCollege: z.boolean(),

    requireDocument: z.boolean(),

    documentLabel: z.string().trim().max(100).optional(),
  })
  .refine(
    (data) =>
      !Number.isNaN(new Date(data.startDate).getTime()) &&
      !Number.isNaN(new Date(data.endDate).getTime()),
    {
      message: "Please enter valid event dates",
      path: ["startDate"],
    }
  )
  .refine(
    (data) => new Date(data.endDate) > new Date(data.startDate),
    {
      message: "End date must be after start date",
      path: ["endDate"],
    }
  )
  .refine(
    (data) => data.maxTeamSize >= data.minTeamSize,
    {
      message: "Maximum team size must be greater than or equal to minimum team size",
      path: ["maxTeamSize"],
    }
  )
  .refine(
    (data) => !data.requireEmail || data.collectEmail,
    {
      message: "Email must be collected if it is required",
      path: ["requireEmail"],
    }
  )
  .refine(
    (data) => !data.requirePhone || data.collectPhone,
    {
      message: "Phone must be collected if it is required",
      path: ["requirePhone"],
    }
  )
  .refine(
    (data) => !data.requireCollege || data.collectCollege,
    {
      message: "College must be collected if it is required",
      path: ["requireCollege"],
    }
  );
