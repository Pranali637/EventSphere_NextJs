
import { auth } from "@/auth";
import prisma from "@/lib/prisma";
import { redirect } from "next/navigation";
import Image from "next/image";
import {
  approveEvent,
  rejectEvent,
} from "./actions";

export default async function AdminEventsPage({
  searchParams,
}: {
  searchParams: Promise<{
    success?: string;
    error?: string;
  }>;
}) {
  const session = await auth();

  if (!session?.user?.id) {
    redirect("/login");
  }

  if (session.user.role !== "ADMIN") {
    redirect("/");
  }

  const params = await searchParams;

  const events = await prisma.event.findMany({
    where: {
      status: "PENDING_REVIEW",
    },
    include: {
      organizer: {
        select: {
          id: true,
          name: true,
          email: true,
        },
      },
      coordinators: true,
    },
    orderBy: {
      createdAt: "desc",
    },
  });

  return (
    <main className="min-h-screen bg-gray-50 px-6 py-10">
      <div className="mx-auto max-w-6xl">

        {/* Heading */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900">
            Event Review Dashboard
          </h1>

          <p className="mt-2 text-gray-500">
            Review submitted events and approve or reject them.
          </p>
        </div>

        {/* Success Messages */}
        {params.success === "approved" && (
          <div className="mb-6 rounded-lg bg-green-100 p-4 text-sm text-green-700">
            Event approved successfully. The organizer can now publish it.
          </div>
        )}

        {params.success === "rejected" && (
          <div className="mb-6 rounded-lg bg-green-100 p-4 text-sm text-green-700">
            Event rejected successfully.
          </div>
        )}

        {params.error === "message" && (
          <div className="mb-6 rounded-lg bg-red-100 p-4 text-sm text-red-700">
            Please provide a reason before rejecting an event.
          </div>
        )}

        {/* Pending Count */}
        <div className="mb-8 rounded-xl border bg-white p-6 shadow-sm">
          <p className="text-sm text-gray-500">
            Events Waiting for Review
          </p>

          <p className="mt-2 text-3xl font-bold text-gray-900">
            {events.length}
          </p>
        </div>

        {/* Event List */}
        {events.length === 0 ? (
          <div className="rounded-xl border border-dashed bg-white p-12 text-center">
            <h2 className="text-xl font-semibold text-gray-800">
              No Pending Events
            </h2>

            <p className="mt-2 text-gray-500">
              All submitted events have been reviewed.
            </p>
          </div>
        ) : (
          <div className="space-y-8">

            {events.map((event) => (
              <article
                key={event.id}
                className="overflow-hidden rounded-xl border bg-white shadow-sm"
              >

                {/* Event Image */}
                {event.imageUrl && (
                  <div className="relative h-64 w-full bg-gray-100">
                    <Image
                      src={event.imageUrl}
                      alt={event.title}
                      fill
                      className="object-cover"
                      unoptimized
                    />
                  </div>
                )}

                <div className="space-y-7 p-6">

                  {/* Event Header */}
                  <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
                    <div>
                      <h2 className="text-2xl font-bold text-gray-900">
                        {event.title}
                      </h2>

                      <p className="mt-2 text-sm text-gray-500">
                        {event.category} · {event.location}
                      </p>
                    </div>

                    <span className="w-fit rounded-full bg-yellow-100 px-4 py-2 text-sm font-semibold text-yellow-700">
                      PENDING REVIEW
                    </span>
                  </div>

                  {/* Event Description */}
                  <section>
                    <h3 className="mb-3 text-lg font-semibold">
                      Event Description
                    </h3>

                    <p className="whitespace-pre-line leading-7 text-gray-600">
                      {event.description}
                    </p>
                  </section>

                  <div className="border-t" />

                  {/* Event Details */}
                  <section>
                    <h3 className="mb-4 text-lg font-semibold">
                      Event Details
                    </h3>

                    <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">

                      <Detail
                        label="Start Date & Time"
                        value={event.startDate.toLocaleString("en-IN")}
                      />

                      <Detail
                        label="End Date & Time"
                        value={event.endDate.toLocaleString("en-IN")}
                      />

                      <Detail
                        label="Location"
                        value={event.location}
                      />

                      <Detail
                        label="Maximum Capacity"
                        value={`${event.capacity} participants`}
                      />

                      <Detail
                        label="Ticket Price"
                        value={
                          Number(event.ticketPrice) > 0
                            ? `₹${Number(event.ticketPrice).toLocaleString("en-IN")}`
                            : "Free Event"
                        }
                      />

                      <Detail
                        label="Submitted On"
                        value={event.createdAt.toLocaleString("en-IN")}
                      />

                    </div>
                  </section>

                  <div className="border-t" />

                  {/* Organizer Details */}
                  <section>
                    <h3 className="mb-4 text-lg font-semibold">
                      Organizer Details
                    </h3>

                    <div className="rounded-lg bg-gray-50 p-5">
                      <p className="font-semibold text-gray-900">
                        {event.organizer.name}
                      </p>

                      <p className="mt-2 text-sm text-gray-600">
                        Email: {event.organizer.email}
                      </p>
                    </div>
                  </section>

                  <div className="border-t" />

                  {/* Coordinator Details */}
                  <section>
                    <h3 className="mb-4 text-lg font-semibold">
                      Event Coordinators
                    </h3>

                    {event.coordinators.length === 0 ? (
                      <p className="rounded-lg bg-red-50 p-4 text-sm text-red-700">
                        No coordinators have been added.
                      </p>
                    ) : (
                      <div className="grid gap-5 sm:grid-cols-2">
                        {event.coordinators.map((coordinator, index) => (
                          <div
                            key={coordinator.id}
                            className="rounded-lg border p-5"
                          >
                            <h4 className="font-semibold text-gray-900">
                              Coordinator {index + 1}: {coordinator.name}
                            </h4>

                            {coordinator.designation && (
                              <p className="mt-2 text-sm text-gray-500">
                                {coordinator.designation}
                              </p>
                            )}

                            <p className="mt-3 text-sm text-gray-600">
                              Email: {coordinator.email}
                            </p>

                            <p className="mt-2 text-sm text-gray-600">
                              Phone: {coordinator.phone}
                            </p>
                          </div>
                        ))}
                      </div>
                    )}
                  </section>

                  <div className="border-t" />

                  {/* Admin Review Actions */}
                  <section>
                    <h3 className="mb-3 text-lg font-semibold">
                      Review This Event
                    </h3>

                    <p className="mb-4 text-sm text-gray-500">
                      Add a message for the organizer. A rejection
                      reason is required when rejecting an event.
                    </p>

                    <form className="space-y-4">

                      <input
                        type="hidden"
                        name="eventId"
                        value={event.id}
                      />

                      <textarea
                        name="reviewMessage"
                        rows={3}
                        placeholder="Enter your review message..."
                        className="w-full rounded-lg border border-gray-300 px-4 py-3 outline-none focus:border-blue-500"
                      />

                      <div className="flex flex-col gap-3 sm:flex-row">

                        <button
                          formAction={approveEvent}
                          className="rounded-lg bg-green-600 px-6 py-3 font-semibold text-white transition hover:bg-green-700"
                        >
                          Approve Event
                        </button>

                        <button
                          formAction={rejectEvent}
                          className="rounded-lg bg-red-600 px-6 py-3 font-semibold text-white transition hover:bg-red-700"
                        >
                          Reject Event
                        </button>

                      </div>
                    </form>
                  </section>

                </div>
              </article>
            ))}

          </div>
        )}

      </div>
    </main>
  );
}

// Reusable detail component
function Detail({
  label,
  value,
}: {
  label: string;
  value: string;
}) {
  return (
    <div>
      <p className="text-sm text-gray-500">
        {label}
      </p>

      <p className="mt-1 font-medium text-gray-900">
        {value}
      </p>
    </div>
  );
}
