
import { auth } from "@/auth";
import prisma from "@/lib/prisma";
import { notFound, redirect } from "next/navigation";
import Link from "next/link";
import Image from "next/image";

export default async function OrganizerEventDetailsPage({
  params,
}: {
  params: Promise<{ eventId: string }>;
}) {
  const { eventId } = await params;

  console.log("========== ORGANIZER EVENT DEBUG ==========");
  console.log("EVENT ID:", eventId);

  const session = await auth();

  console.log("SESSION:", session);

  if (!session?.user?.id) {
    console.log("No logged-in user. Redirecting to login.");
    redirect("/login");
  }

  if (session.user.role !== "ORGANIZER") {
    console.log("User is not an ORGANIZER:", session.user.role);
    redirect("/");
  }

  // Step 1: Find event using only event ID
  const event = await prisma.event.findUnique({
    where: {
      id: eventId,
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
      registrations: {
        include: {
          user: {
            select: {
              id: true,
              name: true,
              email: true,
            },
          },
          payments: true,
        },
        orderBy: {
          registeredAt: "desc",
        },
      },
    },
  });

  console.log("EVENT FOUND:", event);

  if (!event) {
    console.log("EVENT DOES NOT EXIST IN DATABASE.");
    notFound();
  }

  console.log("LOGGED-IN ORGANIZER ID:", session.user.id);
  console.log("EVENT ORGANIZER ID:", event.organizerId);

  const isOwner = event.organizerId === session.user.id;

  console.log("IS EVENT OWNER:", isOwner);
  console.log("===========================================");

  // Temporary diagnostic behavior:
  // If event exists but belongs to another organizer,
  // show the ownership information on the page.
  const totalRegistrations = event.registrations.length;

  const confirmedRegistrations = event.registrations.filter(
    (registration) => registration.status === "CONFIRMED"
  ).length;

  const successfulPayments = event.registrations.flatMap(
    (registration) =>
      registration.payments.filter((payment) => payment.status === "SUCCESS")
  );

  const totalRevenue = successfulPayments.reduce(
    (total, payment) => total + Number(payment.amount),
    0
  );

  return (
    <div className="min-h-screen bg-gray-50 px-4 py-8 text-gray-900">
      <div className="mx-auto max-w-6xl">

        <Link
          href="/organizer/dashboard"
          className="mb-6 inline-block font-medium text-blue-600 hover:underline"
        >
          ← Back to Dashboard
        </Link>

        {/* <div className="mb-6 rounded-xl border border-yellow-300 bg-yellow-50 p-5">
          <h2 className="text-lg font-bold text-yellow-900">
            Debug Information
          </h2>

          <p className="mt-2 text-sm">
            Event ID: {event.id}
          </p>

          <p className="text-sm">
            Logged-in Organizer ID: {session.user.id}
          </p>

          <p className="text-sm">
            Event Organizer ID: {event.organizerId}
          </p>

          <p className="text-sm font-bold">
            Ownership Match: {isOwner ? "YES" : "NO"}
          </p>
        </div> */}

        <div className="overflow-hidden rounded-2xl bg-white shadow">
          {event.imageUrl && (
            <div className="relative h-72 w-full">
              <Image
                src={event.imageUrl}
                alt={event.title}
                fill
                unoptimized
                priority
                className="object-cover"
              />
            </div>
          )}

          <div className="p-6">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <h1 className="text-3xl font-bold">{event.title}</h1>

              <span className="rounded-full bg-blue-100 px-4 py-2 text-sm font-semibold text-blue-700">
                {event.status}
              </span>
            </div>

            <p className="mb-6 text-gray-600">{event.description}</p>

            <h2 className="mb-4 text-xl font-bold">Event Details</h2>

            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              <Detail label="Category" value={event.category} />
              <Detail label="Location" value={event.location} />
              <Detail label="Capacity" value={String(event.capacity)} />
              <Detail
                label="Ticket Price"
                value={`₹${Number(event.ticketPrice).toFixed(2)}`}
              />
              <Detail
                label="Start Date"
                value={event.startDate.toLocaleString("en-IN")}
              />
              <Detail
                label="End Date"
                value={event.endDate.toLocaleString("en-IN")}
              />
            </div>

            <Section title="Organizer Details">
              <Detail label="Name" value={event.organizer.name} />
              <Detail label="Email" value={event.organizer.email} />
            </Section>

            <Section title="Coordinator Details">
              {event.coordinators.length === 0 ? (
                <p>No coordinators added.</p>
              ) : (
                <div className="grid gap-4 md:grid-cols-2">
                  {event.coordinators.map((coordinator) => (
                    <div
                      key={coordinator.id}
                      className="rounded-lg border p-4"
                    >
                      <h3 className="font-bold">{coordinator.name}</h3>
                      <p className="text-sm text-gray-600">
                        {coordinator.designation || "Coordinator"}
                      </p>
                      <p className="text-sm">{coordinator.email}</p>
                      <p className="text-sm">{coordinator.phone}</p>
                    </div>
                  ))}
                </div>
              )}
            </Section>

            <Section title="Registration Statistics">
              <div className="grid gap-4 sm:grid-cols-3">
                <StatCard
                  label="Total Registrations"
                  value={totalRegistrations}
                />
                <StatCard
                  label="Confirmed Registrations"
                  value={confirmedRegistrations}
                />
                <StatCard
                  label="Total Revenue"
                  value={`₹${totalRevenue.toFixed(2)}`}
                />
              </div>
            </Section>

            <Section title="Registered Participants">
              {event.registrations.length === 0 ? (
                <p className="text-gray-500">
                  No participants have registered yet.
                </p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full border-collapse text-left text-sm">
                    <thead>
                      <tr className="bg-gray-100">
                        <th className="p-3">Name</th>
                        <th className="p-3">Email</th>
                        <th className="p-3">Registration Date</th>
                        <th className="p-3">Status</th>
                        <th className="p-3">Payments</th>
                      </tr>
                    </thead>

                    <tbody>
                      {event.registrations.map((registration) => (
                        <tr key={registration.id} className="border-b">
                          <td className="p-3">
                            {registration.user.name}
                          </td>
                          <td className="p-3">
                            {registration.user.email}
                          </td>
                          <td className="p-3">
                            {registration.registeredAt.toLocaleDateString(
                              "en-IN"
                            )}
                          </td>
                          <td className="p-3">
                            {registration.status}
                          </td>
                          <td className="p-3">
                            {registration.payments.length === 0
                              ? "No payment"
                              : registration.payments.map((payment) => (
                                  <div key={payment.id}>
                                    ₹{Number(payment.amount).toFixed(2)}
                                    {" - "}
                                    {payment.status}
                                  </div>
                                ))}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </Section>
          </div>
        </div>
      </div>
    </div>
  );
}

function Section({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section className="mt-8 border-t pt-6">
      <h2 className="mb-4 text-xl font-bold">{title}</h2>
      {children}
    </section>
  );
}

function Detail({
  label,
  value,
}: {
  label: string;
  value: string;
}) {
  return (
    <div className="rounded-lg border bg-gray-50 p-4">
      <p className="text-sm text-gray-500">{label}</p>
      <p className="mt-1 font-semibold break-words">{value}</p>
    </div>
  );
}

function StatCard({
  label,
  value,
}: {
  label: string;
  value: string | number;
}) {
  return (
    <div className="rounded-lg border bg-gray-50 p-5">
      <p className="text-sm text-gray-500">{label}</p>
      <p className="mt-2 text-2xl font-bold">{value}</p>
    </div>
  );
}
