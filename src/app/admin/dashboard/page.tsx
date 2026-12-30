
import { auth } from "@/auth";
import prisma from "@/lib/prisma";
import { redirect } from "next/navigation";
import Link from "next/link";
import Navbar from "@/components/Navbar";

export default async function AdminDashboardPage() {
  const session = await auth();

  if (!session?.user?.id) {
    redirect("/login");
  }

  if (session.user.role !== "ADMIN") {
    redirect("/dashboard");
  }

  // Fetch event statistics
  const [
    totalEvents,
    pendingEvents,
    approvedEvents,
    rejectedEvents,
    publishedEvents,
    totalOrganizerRequests,
    pendingOrganizerRequests,
    recentEvents,
  ] = await Promise.all([
    prisma.event.count(),

    prisma.event.count({
      where: { status: "PENDING_REVIEW" },
    }),

    // Count both approved and published events
    prisma.event.count({
      where: {
        status: {
          in: ["APPROVED", "PUBLISHED"],
        },
      },
    }),

    prisma.event.count({
      where: { status: "REJECTED" },
    }),

    prisma.event.count({
      where: { status: "PUBLISHED" },
    }),

    prisma.organizerRequest.count(),

    prisma.organizerRequest.count({
      where: { status: "PENDING" },
    }),

    prisma.event.findMany({
      take: 5,
      orderBy: { createdAt: "desc" },
      include: {
        organizer: {
          select: {
            name: true,
            email: true,
          },
        },
      },
    }),
  ]);

  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar />

      <main className="mx-auto max-w-7xl px-6 py-10">

        {/* Heading */}
        <div className="mb-10">
          <p className="mb-2 text-sm font-semibold uppercase tracking-wider text-blue-600">
            Administration
          </p>

          <h1 className="text-3xl font-bold text-gray-900 md:text-4xl">
            Admin Dashboard
          </h1>

          <p className="mt-3 text-gray-600">
            Welcome, {session.user.name}. Manage events and organizer requests
            from one place.
          </p>
        </div>

        {/* Event Statistics */}
        <section className="mb-10">
          <h2 className="mb-5 text-xl font-bold text-gray-900">
            Event Overview
          </h2>

          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">

            <StatCard
              title="Total Events"
              count={totalEvents}
              description="All submitted events"
              color="blue"
              href="/admin/events/reviewed"
            />

            <StatCard
              title="Pending Review"
              count={pendingEvents}
              description="Waiting for approval"
              color="yellow"
              href="/admin/events"
            />

            <StatCard
              title="Approved Events"
              count={approvedEvents}
              description="Accepted by admin (including published)"
              color="green"
              href="/admin/events/reviewed"
            />

            <StatCard
              title="Rejected"
              count={rejectedEvents}
              description="Rejected by admin"
              color="red"
              href="/admin/events/reviewed"
            />

          </div>
        </section>

        {/* Published Events */}
        <section className="mb-10">
          <div className="rounded-xl border border-blue-200 bg-blue-50 p-6">
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
              <div>
                <p className="text-sm font-semibold text-blue-700">
                  Published Events
                </p>

                <p className="mt-2 text-3xl font-bold text-blue-900">
                  {publishedEvents}
                </p>

                <p className="mt-1 text-sm text-blue-700">
                  Events currently published on EventSphere
                </p>
              </div>

              <Link
                href="/admin/events/reviewed"
                className="rounded-lg bg-blue-600 px-5 py-3 text-center font-semibold text-white transition hover:bg-blue-700"
              >
                View Reviewed Events
              </Link>
            </div>
          </div>
        </section>

        {/* Organizer Statistics */}
        <section className="mb-10">
          <h2 className="mb-5 text-xl font-bold text-gray-900">
            Organizer Requests
          </h2>

          <div className="grid gap-5 sm:grid-cols-2">

            <StatCard
              title="Total Requests"
              count={totalOrganizerRequests}
              description="All organizer applications"
              color="purple"
              href="/admin/organizer-requests"
            />

            <StatCard
              title="Pending Requests"
              count={pendingOrganizerRequests}
              description="Applications awaiting review"
              color="yellow"
              href="/admin/organizer-requests"
            />

          </div>
        </section>

        {/* Quick Actions */}
        <section className="mb-10">
          <h2 className="mb-5 text-xl font-bold text-gray-900">
            Quick Actions
          </h2>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">

            <ActionCard
              title="Review Pending Events"
              description="Approve or reject submitted events."
              href="/admin/events"
            />

            <ActionCard
              title="Reviewed Events"
              description="View approved and rejected events."
              href="/admin/events/reviewed"
            />

            <ActionCard
              title="Organizer Requests"
              description="Manage organizer applications."
              href="/admin/organizer-requests"
            />

          </div>
        </section>

        {/* Recent Events */}
        <section>
          <div className="mb-5 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
            <div>
              <h2 className="text-xl font-bold text-gray-900">
                Recent Event Submissions
              </h2>

              <p className="mt-1 text-sm text-gray-500">
                Latest events submitted by organizers.
              </p>
            </div>

            <Link
              href="/admin/events"
              className="text-sm font-semibold text-blue-600 hover:text-blue-800"
            >
              View Pending Events →
            </Link>
          </div>

          <div className="overflow-hidden rounded-xl border bg-white shadow-sm">

            {recentEvents.length === 0 ? (
              <div className="p-10 text-center text-gray-500">
                No events have been submitted yet.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">

                  <thead className="bg-gray-100 text-gray-600">
                    <tr>
                      <th className="px-5 py-4 font-semibold">Event</th>
                      <th className="px-5 py-4 font-semibold">Organizer</th>
                      <th className="px-5 py-4 font-semibold">Submitted</th>
                      <th className="px-5 py-4 font-semibold">Status</th>
                    </tr>
                  </thead>

                  <tbody className="divide-y">
                    {recentEvents.map((event) => (
                      <tr key={event.id} className="hover:bg-gray-50">

                        <td className="px-5 py-4">
                          <p className="font-semibold text-gray-900">
                            {event.title}
                          </p>
                          <p className="mt-1 text-xs text-gray-500">
                            {event.category}
                          </p>
                        </td>

                        <td className="px-5 py-4">
                          <p className="font-medium text-gray-800">
                            {event.organizer.name}
                          </p>
                          <p className="text-xs text-gray-500">
                            {event.organizer.email}
                          </p>
                        </td>

                        <td className="px-5 py-4 text-gray-600">
                          {event.createdAt.toLocaleDateString("en-IN")}
                        </td>

                        <td className="px-5 py-4">
                          <StatusBadge status={event.status} />
                        </td>

                      </tr>
                    ))}
                  </tbody>

                </table>
              </div>
            )}

          </div>
        </section>

      </main>
    </div>
  );
}

// Statistics Card
function StatCard({
  title,
  count,
  description,
  color,
  href,
}: {
  title: string;
  count: number;
  description: string;
  color: string;
  href: string;
}) {
  const colors: Record<string, string> = {
    blue: "border-blue-200 bg-blue-50 text-blue-700",
    yellow: "border-yellow-200 bg-yellow-50 text-yellow-700",
    green: "border-green-200 bg-green-50 text-green-700",
    red: "border-red-200 bg-red-50 text-red-700",
    purple: "border-purple-200 bg-purple-50 text-purple-700",
  };

  return (
    <Link
      href={href}
      className={`block rounded-xl border p-6 shadow-sm transition hover:-translate-y-1 hover:shadow-md ${colors[color]}`}
    >
      <p className="text-sm font-semibold">{title}</p>

      <p className="mt-3 text-3xl font-bold text-gray-900">
        {count}
      </p>

      <p className="mt-2 text-sm opacity-80">
        {description}
      </p>

      <p className="mt-4 text-xs font-bold">
        View Details →
      </p>
    </Link>
  );
}

// Quick Action Card
function ActionCard({
  title,
  description,
  href,
}: {
  title: string;
  description: string;
  href: string;
}) {
  return (
    <Link
      href={href}
      className="rounded-xl border bg-white p-6 shadow-sm transition hover:-translate-y-1 hover:border-blue-300 hover:shadow-md"
    >
      <h3 className="font-bold text-gray-900">{title}</h3>

      <p className="mt-2 text-sm leading-6 text-gray-500">
        {description}
      </p>

      <p className="mt-4 text-sm font-semibold text-blue-600">
        Open Section →
      </p>
    </Link>
  );
}

// Event Status Badge
function StatusBadge({ status }: { status: string }) {
  const styles: Record<string, string> = {
    PENDING_REVIEW: "bg-yellow-100 text-yellow-800",
    APPROVED: "bg-green-100 text-green-800",
    PUBLISHED: "bg-blue-100 text-blue-800",
    REJECTED: "bg-red-100 text-red-800",
    DRAFT: "bg-gray-100 text-gray-700",
    CANCELLED: "bg-gray-200 text-gray-700",
  };

  return (
    <span
      className={`rounded-full px-3 py-1 text-xs font-semibold ${
        styles[status] ?? "bg-gray-100 text-gray-700"
      }`}
    >
      {status.replaceAll("_", " ")}
    </span>
  );
}
