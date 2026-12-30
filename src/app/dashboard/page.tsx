
import { auth } from "@/auth";
import prisma from "@/lib/prisma";
import { redirect } from "next/navigation";
import Link from "next/link";
import Navbar from "@/components/Navbar";

export default async function UserDashboardPage() {
  const session = await auth();

  if (!session?.user?.id) {
    redirect("/login");
  }

  if (session.user.role === "ADMIN") {
    redirect("/admin/dashboard");
  }

  if (session.user.role === "ORGANIZER") {
    redirect("/organizer/dashboard");
  }

  const events = await prisma.event.findMany({
    where: {
      status: "PUBLISHED",
    },
    orderBy: {
      startDate: "asc",
    },
  });

  const now = new Date();

  return (
    <div className="min-h-screen bg-white">

      {/* Common Role-Based Navbar */}
      <Navbar />

      {/* Main Content */}
      <main className="mx-auto max-w-7xl px-6 py-10">
        <div className="mb-10">
          <p className="mb-2 font-semibold text-blue-600">
            DISCOVER EVENTS
          </p>

          <h1 className="text-3xl font-bold text-gray-900 md:text-4xl">
            Welcome, {session.user.name}!
          </h1>

          <p className="mt-3 text-gray-600">
            Explore upcoming events and register for the ones you love.
          </p>
        </div>

        <div className="mb-6 flex items-center justify-between">
          <h2 className="text-2xl font-bold text-gray-900">
            Explore Events
          </h2>

          <span className="rounded-full bg-blue-100 px-4 py-2 text-sm font-semibold text-blue-700">
            {events.length} Events
          </span>
        </div>

        {events.length === 0 ? (
          <div className="rounded-xl border bg-white px-6 py-16 text-center">
            <h3 className="text-xl font-bold text-gray-800">
              No Published Events Yet
            </h3>

            <p className="mt-2 text-gray-500">
              New events will appear here once organizers publish them.
            </p>
          </div>
        ) : (
          <div className="grid gap-7 sm:grid-cols-2 lg:grid-cols-3">
            {events.map((event) => {
              const isExpired = event.endDate < now;

              return (
                <div
                  key={event.id}
                  className="overflow-hidden rounded-2xl border bg-white shadow-sm transition hover:-translate-y-1 hover:shadow-lg"
                >
                  {/* Event Image */}
                  <div className="h-52 bg-gray-200">
                    {event.imageUrl ? (
                      <img
                        src={event.imageUrl}
                        alt={event.title}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <div className="flex h-full items-center justify-center text-gray-500">
                        No Event Image
                      </div>
                    )}
                  </div>

                  {/* Event Information */}
                  <div className="p-5">
                    <div className="mb-3 flex items-center justify-between gap-2">
                      <span className="rounded-full bg-blue-100 px-3 py-1 text-xs font-semibold text-blue-700">
                        {event.category}
                      </span>

                      {isExpired && (
                        <span className="rounded-full bg-red-100 px-3 py-1 text-xs font-semibold text-red-700">
                          EXPIRED
                        </span>
                      )}
                    </div>

                    <h3 className="mb-2 text-xl font-bold text-gray-900">
                      {event.title}
                    </h3>

                    <p className="mb-4 line-clamp-3 text-sm text-gray-600">
                      {event.description}
                    </p>

                    <div className="space-y-2 text-sm text-gray-600">
                      <p>
                        <span className="font-semibold text-gray-800">
                          Location:
                        </span>{" "}
                        {event.location}
                      </p>

                      <p>
                        <span className="font-semibold text-gray-800">
                          Starts:
                        </span>{" "}
                        {event.startDate.toLocaleString("en-IN")}
                      </p>

                      <p>
                        <span className="font-semibold text-gray-800">
                          Ends:
                        </span>{" "}
                        {event.endDate.toLocaleString("en-IN")}
                      </p>

                      <p>
                        <span className="font-semibold text-gray-800">
                          Capacity:
                        </span>{" "}
                        {event.capacity} Participants
                      </p>

                      <p>
                        <span className="font-semibold text-gray-800">
                          Ticket Price:
                        </span>{" "}
                        {Number(event.ticketPrice) === 0
                          ? "Free"
                          : `₹${Number(event.ticketPrice).toFixed(2)}`}
                      </p>
                    </div>

                    {/* Register Button */}
                    {isExpired ? (
                      <button
                        disabled
                        className="mt-5 w-full cursor-not-allowed rounded-lg bg-gray-300 px-4 py-3 font-semibold text-gray-600"
                      >
                        Event Ended
                      </button>
                    ) : (
                      <Link
                        href={`/events/${event.id}/register`}
                        className="mt-5 block w-full rounded-lg bg-blue-600 px-4 py-3 text-center font-semibold text-white transition hover:bg-blue-700"
                      >
                        Register Now
                      </Link>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </main>
    </div>
  );
}
