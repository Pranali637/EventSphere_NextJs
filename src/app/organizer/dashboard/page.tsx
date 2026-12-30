
import Link from "next/link";
import { redirect } from "next/navigation";
import { auth } from "@/auth";
import prisma from "@/lib/prisma";
import { publishEvent } from "@/app/actions/event";
import Navbar from "@/components/Navbar";

export default async function OrganizerDashboard({
  searchParams,
}: {
  searchParams: Promise<{
    published?: string;
    error?: string;
    submitted?: string;
  }>;
}) {
  // 1. Check authentication
  const session = await auth();

  if (!session?.user?.id) {
    redirect("/login");
  }

  // 2. Check organizer role
  if (session.user.role !== "ORGANIZER") {
    redirect("/dashboard");
  }

  // 3. Get URL query parameters
  const params = await searchParams;

  // 4. Get current date and time
  const now = new Date();

  // 5. Fetch events created by this organizer
  const events = await prisma.event.findMany({
    where: {
      organizerId: session.user.id,
    },
    include: {
      _count: {
        select: {
          registrations: {
            where: {
              status: "CONFIRMED",
            },
          },
        },
      },
    },
    orderBy: {
      startDate: "asc",
    },
  });

  // 6. Separate current/upcoming and previous events
  const currentEvents = events.filter(
    (event) => event.endDate >= now
  );

  const previousEvents = events
    .filter((event) => event.endDate < now)
    .sort(
      (a, b) =>
        b.startDate.getTime() - a.startDate.getTime()
    );

  // 7. Calculate dashboard statistics
  const totalEvents = events.length;

  const totalEnrollments = events.reduce(
    (total, event) => total + event._count.registrations,
    0
  );

  const upcomingEvents = currentEvents.length;
  const pastEvents = previousEvents.length;

  // 8. Reusable event card
  function EventCard({
    event,
    expired = false,
  }: {
    event: (typeof events)[number];
    expired?: boolean;
  }) {
    const statusStyles: Record<string, string> = {
      PENDING_REVIEW: "bg-yellow-100 text-yellow-800",
      APPROVED: "bg-blue-100 text-blue-800",
      PUBLISHED: "bg-green-100 text-green-800",
      REJECTED: "bg-red-100 text-red-800",
      CANCELLED: "bg-gray-100 text-gray-700",
      DRAFT: "bg-gray-100 text-gray-700",
    };

    return (
      <div className="rounded-xl border border-gray-200 bg-black p-5 transition hover:shadow-md">

        {/* Event Heading */}
        <div className="flex items-start justify-between gap-3">
          <div>
            <h3 className="text-lg font-semibold text-gray-900">
              {event.title}
            </h3>

            <p className="mt-1 text-sm text-gray-500">
              {event.category} · {event.location}
            </p>
          </div>

          {expired ? (
            <span className="shrink-0 rounded-full bg-red-100 px-3 py-1 text-xs font-semibold text-red-700">
              EXPIRED
            </span>
          ) : (
            <span
              className={`shrink-0 rounded-full px-3 py-1 text-xs font-semibold ${
                statusStyles[event.status] ??
                "bg-gray-100 text-gray-700"
              }`}
            >
              {event.status.replaceAll("_", " ")}
            </span>
          )}
        </div>

        {/* Event Information */}
        <div className="mt-4 space-y-2 text-sm text-gray-600">
          <p>
            Start: {event.startDate.toLocaleString("en-IN")}
          </p>

          <p>
            End: {event.endDate.toLocaleString("en-IN")}
          </p>

          <p>
            Confirmed enrollments: {event._count.registrations}
          </p>

          <p>
            Ticket Price:{" "}
            {Number(event.ticketPrice) === 0
              ? "Free"
              : `₹${Number(event.ticketPrice).toFixed(2)}`}
          </p>
        </div>

        {/* View Event Details */}
        <Link
          href={`/organizer/events/${event.id}`}
          className="mt-4 block text-sm font-semibold text-blue-600 hover:text-blue-800"
        >
          View Event Details →
        </Link>

        {/* Publish Button */}
        {!expired && event.status === "APPROVED" && (
          <form action={publishEvent} className="mt-4">
            <input
              type="hidden"
              name="eventId"
              value={event.id}
            />

            <button
              type="submit"
              className="w-full rounded-lg bg-green-600 px-4 py-3 font-semibold text-white transition hover:bg-green-700"
            >
              Publish Event
            </button>
          </form>
        )}

        {/* Published Message */}
        {event.status === "PUBLISHED" && (
          <div className="mt-4 rounded-lg bg-green-50 p-3 text-center text-sm font-medium text-green-700">
            This event is live and visible to users.
          </div>
        )}

        {/* Pending Message */}
        {event.status === "PENDING_REVIEW" && (
          <div className="mt-4 rounded-lg bg-yellow-50 p-3 text-center text-sm text-yellow-800">
            Waiting for admin approval.
          </div>
        )}

        {/* Rejected Message */}
        {event.status === "REJECTED" && (
          <div className="mt-4 rounded-lg bg-red-50 p-3 text-center text-sm text-red-700">
            This event was rejected by the admin.
          </div>
        )}

      </div>
    );
  }

  // 9. Main Dashboard UI
  return (
    <>
      {/* Common Role-Based Navbar */}
      <Navbar />

      <main className="min-h-screen bg-gray-50 px-6 py-10">
        <div className="mx-auto max-w-7xl">

          {/* Header */}
          <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div>
              <h1 className="text-3xl font-bold text-gray-900">
                Organizer Dashboard
              </h1>

              <p className="mt-2 text-gray-500">
                Manage your events and track enrollments.
              </p>
            </div>

            <Link
              href="/organizer/events/new"
              className="rounded-lg bg-blue-600 px-5 py-3 text-center font-medium text-white hover:bg-blue-700"
            >
              + Create Event
            </Link>
          </div>

          {/* Success and Error Messages */}
          {params.published === "true" && (
            <div className="mb-6 rounded-lg border border-green-200 bg-green-50 p-4 font-medium text-green-800">
              Your event has been published successfully! It is now visible on the User Home Page.
            </div>
          )}

          {params.submitted === "true" && (
            <div className="mb-6 rounded-lg border border-blue-200 bg-blue-50 p-4 font-medium text-blue-800">
              Your event has been submitted successfully and is waiting for admin review.
            </div>
          )}

          {params.error === "publish-failed" && (
            <div className="mb-6 rounded-lg border border-red-200 bg-red-50 p-4 font-medium text-red-800">
              Event could not be published. Make sure it is approved and belongs to your account.
            </div>
          )}

          {params.error === "invalid-event" && (
            <div className="mb-6 rounded-lg border border-red-200 bg-red-50 p-4 font-medium text-red-800">
              Invalid event selected.
            </div>
          )}

          {/* Statistics */}
          <div className="mb-10 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">

            <StatCard
              title="Total Events"
              value={totalEvents}
            />

            <StatCard
              title="Current & Upcoming"
              value={upcomingEvents}
            />

            <StatCard
              title="Previous Events"
              value={pastEvents}
            />

            <StatCard
              title="Total Enrollments"
              value={totalEnrollments}
            />

          </div>

          {/* Current and Upcoming Events */}
          <section className="mb-12">
            <h2 className="mb-5 text-2xl font-bold text-gray-900">
              Current & Upcoming Events
            </h2>

            {currentEvents.length === 0 ? (
              <p className="rounded-xl border border-dashed border-gray-300 bg-white p-8 text-center text-gray-500">
                You have no current or upcoming events.
              </p>
            ) : (
              <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
                {currentEvents.map((event) => (
                  <EventCard
                    key={event.id}
                    event={event}
                  />
                ))}
              </div>
            )}
          </section>

          {/* Previous Events */}
          <section>
            <h2 className="mb-5 text-2xl font-bold text-gray-900">
              Previous Events
            </h2>

            {previousEvents.length === 0 ? (
              <p className="rounded-xl border border-dashed border-gray-300 bg-white p-8 text-center text-gray-500">
                You have no previous events yet.
              </p>
            ) : (
              <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
                {previousEvents.map((event) => (
                  <EventCard
                    key={event.id}
                    event={event}
                    expired
                  />
                ))}
              </div>
            )}
          </section>

        </div>
      </main>
    </>
  );
}

// Statistics card component
function StatCard({
  title,
  value,
}: {
  title: string;
  value: number;
}) {
  return (
    <div className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
      <p className="text-sm font-medium text-gray-500">
        {title}
      </p>

      <p className="mt-3 text-3xl font-bold text-gray-900">
        {value}
      </p>
    </div>
  );
}
