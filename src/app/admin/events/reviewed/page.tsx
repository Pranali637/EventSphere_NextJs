
import { auth } from "@/auth";
import prisma from "@/lib/prisma";
import { redirect } from "next/navigation";
import Image from "next/image";
import Link from "next/link";

export default async function ReviewedEventsPage() {
  const session = await auth();

  if (!session?.user?.id) {
    redirect("/login");
  }

  if (session.user.role !== "ADMIN") {
    redirect("/");
  }

  // Fetch events already reviewed by admin
  const events = await prisma.event.findMany({
    where: {
      status: {
        in: ["APPROVED", "PUBLISHED", "REJECTED"],
      },
    },
    include: {
      organizer: {
        select: {
          name: true,
          email: true,
        },
      },
      coordinators: true,
    },
    orderBy: {
      updatedAt: "desc",
    },
  });

  // Separate approved/published and rejected events
  const approvedEvents = events.filter(
    (event) =>
      event.status === "APPROVED" || event.status === "PUBLISHED"
  );

  const rejectedEvents = events.filter(
    (event) => event.status === "REJECTED"
  );

  return (
    <main className="min-h-screen bg-gray-50 px-6 py-10">
      <div className="mx-auto max-w-7xl">

        {/* Page Heading */}
        <div className="mb-10">
          <h1 className="text-3xl font-bold text-gray-900">
            Reviewed Events
          </h1>

          <p className="mt-2 text-gray-500">
            View all events approved or rejected by the admin.
          </p>
        </div>

        {/* Summary Cards */}
        <div className="mb-10 grid gap-5 sm:grid-cols-2">

          <div className="rounded-xl border border-green-200 bg-white p-6 shadow-sm">
            <p className="text-sm font-medium text-green-700">
              Approved Events
            </p>

            <p className="mt-2 text-3xl font-bold text-gray-900">
              {approvedEvents.length}
            </p>
          </div>

          <div className="rounded-xl border border-red-200 bg-white p-6 shadow-sm">
            <p className="text-sm font-medium text-red-700">
              Rejected Events
            </p>

            <p className="mt-2 text-3xl font-bold text-gray-900">
              {rejectedEvents.length}
            </p>
          </div>

        </div>

        {/* APPROVED EVENTS */}
        <section className="mb-14">

          <div className="mb-6 flex items-center justify-between">
            <div>
              <h2 className="text-2xl font-bold text-gray-900">
                Approved Events
              </h2>

              <p className="mt-1 text-sm text-gray-500">
                Events accepted by the admin.
              </p>
            </div>

            <span className="rounded-full bg-green-100 px-4 py-2 text-sm font-semibold text-green-700">
              {approvedEvents.length} Events
            </span>
          </div>

          {approvedEvents.length === 0 ? (
            <EmptyState message="No approved events yet." />
          ) : (
            <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">
              {approvedEvents.map((event) => (
                <EventCard key={event.id} event={event} />
              ))}
            </div>
          )}

        </section>

        {/* REJECTED EVENTS */}
        <section>

          <div className="mb-6 flex items-center justify-between">
            <div>
              <h2 className="text-2xl font-bold text-gray-900">
                Rejected Events
              </h2>

              <p className="mt-1 text-sm text-gray-500">
                Events that were not accepted by the admin.
              </p>
            </div>

            <span className="rounded-full bg-red-100 px-4 py-2 text-sm font-semibold text-red-700">
              {rejectedEvents.length} Events
            </span>
          </div>

          {rejectedEvents.length === 0 ? (
            <EmptyState message="No rejected events yet." />
          ) : (
            <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">
              {rejectedEvents.map((event) => (
                <EventCard key={event.id} event={event} />
              ))}
            </div>
          )}

        </section>

      </div>
    </main>
  );
}

// -----------------------------------------
// Event Card Component
// -----------------------------------------

function EventCard({ event }: { event: any }) {
  return (
    <article className="overflow-hidden rounded-xl border bg-white shadow-sm transition hover:shadow-md">

      {/* Event Image */}
      <div className="relative h-52 w-full bg-gray-100">
        {event.imageUrl ? (
          <Image
            src={event.imageUrl}
            alt={event.title}
            fill
            unoptimized
            className="object-cover"
          />
        ) : (
          <div className="flex h-full items-center justify-center text-gray-400">
            No Event Image
          </div>
        )}
      </div>

      <div className="space-y-4 p-5">

        {/* Title and Status */}
        <div className="flex items-start justify-between gap-3">
          <h3 className="text-xl font-bold text-gray-900">
            {event.title}
          </h3>

          <span
            className={`shrink-0 rounded-full px-3 py-1 text-xs font-semibold ${
              event.status === "REJECTED"
                ? "bg-red-100 text-red-700"
                : event.status === "PUBLISHED"
                  ? "bg-blue-100 text-blue-700"
                  : "bg-green-100 text-green-700"
            }`}
          >
            {event.status.replace("_", " ")}
          </span>
        </div>

        <p className="text-sm text-gray-500">
          {event.category} · {event.location}
        </p>

        {/* Event Information */}
        <div className="space-y-2 border-t pt-4 text-sm">

          <Info
            label="Organizer"
            value={event.organizer.name}
          />

          <Info
            label="Organizer Email"
            value={event.organizer.email}
          />

          <Info
            label="Start Date"
            value={event.startDate.toLocaleString("en-IN")}
          />

          <Info
            label="End Date"
            value={event.endDate.toLocaleString("en-IN")}
          />

          <Info
            label="Capacity"
            value={`${event.capacity} participants`}
          />

          <Info
            label="Ticket Price"
            value={
              Number(event.ticketPrice) > 0
                ? `₹${Number(event.ticketPrice).toLocaleString("en-IN")}`
                : "Free Event"
            }
          />

          <Info
            label="Reviewed On"
            value={
              event.reviewedAt
                ? event.reviewedAt.toLocaleString("en-IN")
                : "Not available"
            }
          />

        </div>

        {/* Admin Review Comment */}
        <div
          className={`rounded-lg p-4 ${
            event.status === "REJECTED"
              ? "bg-red-50"
              : "bg-green-50"
          }`}
        >
          <h4
            className={`mb-2 text-sm font-semibold ${
              event.status === "REJECTED"
                ? "text-red-800"
                : "text-green-800"
            }`}
          >
            Admin Review Comment
          </h4>

          <p className="whitespace-pre-line text-sm leading-6 text-gray-700">
            {event.reviewMessage?.trim()
              ? event.reviewMessage
              : "No review comment was added."}
          </p>
        </div>

        {/* Coordinator Count */}
        <div className="border-t pt-3">
          <p className="text-sm text-gray-600">
            <span className="font-semibold text-gray-900">
              {event.coordinators.length}
            </span>{" "}
            Event Coordinators
          </p>
        </div>

        {/* View Details Button */}
        <div className="border-t pt-4">
          <Link
            href={`/admin/events/${event.id}`}
            className="block rounded-lg bg-blue-600 px-4 py-3 text-center font-semibold text-white transition hover:bg-blue-700"
          >
            View Event Details →
          </Link>
        </div>

      </div>
    </article>
  );
}

// -----------------------------------------
// Reusable Information Component
// -----------------------------------------

function Info({
  label,
  value,
}: {
  label: string;
  value: string;
}) {
  return (
    <div className="flex flex-col justify-between gap-1 sm:flex-row sm:gap-3">
      <span className="text-gray-500">{label}</span>

      <span className="break-words font-medium text-gray-900 sm:text-right">
        {value}
      </span>
    </div>
  );
}

// -----------------------------------------
// Empty State Component
// -----------------------------------------

function EmptyState({ message }: { message: string }) {
  return (
    <div className="rounded-xl border border-dashed bg-white p-10 text-center">
      <p className="font-medium text-gray-700">
        {message}
      </p>
    </div>
  );
}
