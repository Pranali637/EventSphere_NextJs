
import { auth } from "@/auth";
import prisma from "@/lib/prisma";
import { notFound, redirect } from "next/navigation";
import Link from "next/link";
import RegistrationForm from "./RegistrationForm";

export default async function EventRegistrationPage({
  params,
  searchParams,
}: {
  params: Promise<{ eventId: string }>;
  searchParams: Promise<{ error?: string }>;
}) {
  const { eventId } = await params;
  const { error } = await searchParams;

  const session = await auth();

  if (!session?.user?.id) {
    redirect("/login");
  }

  if (session.user.role !== "USER") {
    redirect("/");
  }

  const event = await prisma.event.findUnique({
    where: {
      id: eventId,
    },
    include: {
      organizer: {
        select: {
          name: true,
          email: true,
        },
      },
      registrationConfig: true,
    },
  });

  if (!event || event.status !== "PUBLISHED") {
    notFound();
  }

  const existingRegistration = await prisma.registration.findFirst({
    where: {
      userId: session.user.id,
      eventId,
    },
    include: {
      payments: {
        where: {
          status: "PENDING",
          provider: "RAZORPAY",
          providerOrderId: {
            not: null,
          },
        },
      },
    },
  });

  const registrationCount = await prisma.registration.count({
    where: {
      eventId,
      status: {
        not: "CANCELLED",
      },
    },
  });

  const isExpired = event.endDate < new Date();
  const isFull = registrationCount >= event.capacity;

  const alreadyRegistered =
    existingRegistration &&
    existingRegistration.status !== "CANCELLED";

  const isPaidEvent = Number(event.ticketPrice) > 0;

  const pendingPayment =
    existingRegistration?.payments[0] ?? null;

  const config = event.registrationConfig;

  const minTeamSize = Math.max(1, config?.minTeamSize ?? 1);
  const maxTeamSize = Math.max(
    minTeamSize,
    config?.maxTeamSize ?? 1
  );

  const registrationConfig = {
    requiresTeamSize: maxTeamSize > 1,
    minTeamSize,
    maxTeamSize,
    requireTeamName: config?.requireTeamName ?? false,
    collectEmail: config?.collectEmail ?? true,
    requireEmail: config?.requireEmail ?? true,
    collectPhone: config?.collectPhone ?? true,
    requirePhone: config?.requirePhone ?? true,
    collectCollege: config?.collectCollege ?? false,
    // College name is optional for every participant.
    requireCollege: false,
  };

  return (
    <div className="min-h-screen bg-black px-4 py-10 text-white">
      <div className="mx-auto max-w-4xl">
        <Link
          href="/dashboard"
          className="mb-6 inline-block font-semibold text-blue-400 hover:underline"
        >
          ← Back to Events
        </Link>

        <div className="overflow-hidden rounded-2xl border border-gray-800 bg-black shadow-sm">
          {event.imageUrl && (
            <div className="h-64 bg-black">
              <img
                src={event.imageUrl}
                alt={event.title}
                className="h-full w-full object-cover"
              />
            </div>
          )}

          <div className="p-6 md:p-8">
            <span className="rounded-full bg-blue-900 px-3 py-1 text-sm font-semibold text-blue-200">
              {event.category}
            </span>

            <h1 className="mt-4 text-3xl font-bold text-white">
              Register for {event.title}
            </h1>

            <p className="mt-3 text-gray-300">
              {event.description}
            </p>

            {/* Event Details */}
            <div className="mt-7 grid gap-4 rounded-xl border border-gray-800 bg-black p-5 sm:grid-cols-2">
              <div>
                <p className="text-sm text-gray-400">Location</p>
                <p className="font-semibold text-white">
                  {event.location}
                </p>
              </div>

              <div>
                <p className="text-sm text-gray-400">Organizer</p>
                <p className="font-semibold text-white">
                  {event.organizer.name}
                </p>
              </div>

              <div>
                <p className="text-sm text-gray-400">Start Date</p>
                <p className="font-semibold text-white">
                  {event.startDate.toLocaleString("en-IN")}
                </p>
              </div>

              <div>
                <p className="text-sm text-gray-400">End Date</p>
                <p className="font-semibold text-white">
                  {event.endDate.toLocaleString("en-IN")}
                </p>
              </div>

              <div>
                <p className="text-sm text-gray-400">Ticket Price</p>
                <p className="font-semibold text-white">
                  {isPaidEvent
                    ? `₹${Number(event.ticketPrice).toFixed(2)}`
                    : "Free"}
                </p>
              </div>

              <div>
                <p className="text-sm text-gray-400">
                  Available Capacity
                </p>
                <p className="font-semibold text-white">
                  {Math.max(event.capacity - registrationCount, 0)} seats
                </p>
              </div>
            </div>

            {/* Error Messages */}
            {error && (
              <div className="mt-6 rounded-lg border border-red-800 bg-red-950 p-4 text-sm text-red-300">
                {error === "already-registered" &&
                  "You have already registered for this event."}

                {error === "full" &&
                  "Sorry, this event is full. Registration is closed."}

                {error === "expired" &&
                  "This event has already ended."}

                {error === "invalid-members" &&
                  "Please enter valid participant details."}

                {error === "invalid-team-size" &&
                  "The selected team size is not allowed for this event."}

                {error === "team-name-required" &&
                  "Please enter your team name."}

                {error === "member-email-required" &&
                  "Email address is required for every participant."}

                {error === "member-phone-required" &&
                  "Phone number is required for every participant."}

                {error === "member-college-required" &&
                  "College name is required for every participant."}

                {error === "document-required" &&
                  "Every participant must upload an identity document."}

                {error === "documents-missing" &&
                  "Your registration is missing required documents. Please contact the organizer."}

                {error === "document-too-large" &&
                  "Each document must be smaller than 5 MB."}

                {error === "invalid-document-format" &&
                  "Please upload a PDF, JPG or PNG document."}

                {error === "invalid-document-type" &&
                  "Please select Aadhaar Card or College ID."}

                {error === "invalid-amount" &&
                  "The event payment amount is invalid."}

                {error === "payment-init" &&
                  "Unable to initialize payment. Please try again."}

                {error === "registration-failed" &&
                  "Registration could not be completed. Please try again."}
              </div>
            )}

            {/* Existing Registration */}
            {alreadyRegistered ? (
              <div className="mt-8 rounded-xl border border-green-800 bg-green-950 p-5">
                <h2 className="text-lg font-bold text-green-300">
                  You are already registered!
                </h2>

                <p className="mt-2 text-sm text-green-200">
                  Your registration status is:{" "}
                  <strong>{existingRegistration.status}</strong>
                </p>

                {existingRegistration.status === "CONFIRMED" && (
                  <p className="mt-2 text-sm text-green-200">
                    Your registration is confirmed successfully.
                  </p>
                )}

                {existingRegistration.status === "PENDING" && (
                  <>
                    {isPaidEvent ? (
                      <>
                        <p className="mt-2 text-sm text-green-200">
                          Your registration is pending because payment
                          has not been completed yet.
                        </p>

                        {pendingPayment?.providerOrderId ? (
                          <div className="mt-5">
                            <p className="mb-3 text-sm font-semibold text-green-200">
                              Amount to pay: ₹
                              {Number(pendingPayment.amount).toFixed(2)}
                            </p>

                            <Link
                              href={`/events/${eventId}/payment?registrationId=${existingRegistration.id}`}
                              className="inline-block rounded-lg bg-blue-600 px-6 py-3 font-semibold text-white transition hover:bg-blue-700"
                            >
                              Pay Now
                            </Link>
                          </div>
                        ) : (
                          <p className="mt-3 text-sm text-red-300">
                            No pending Razorpay order was found. Please
                            contact the event organizer.
                          </p>
                        )}
                      </>
                    ) : (
                      <p className="mt-2 text-sm text-green-200">
                        Your registration is awaiting confirmation.
                      </p>
                    )}
                  </>
                )}
              </div>
            ) : isExpired ? (
              <div className="mt-8 rounded-xl border border-red-800 bg-red-950 p-5 text-red-300">
                This event has ended. Registration is closed.
              </div>
            ) : isFull ? (
              <div className="mt-8 rounded-xl border border-red-800 bg-red-950 p-5 text-red-300">
                This event has reached its maximum capacity.
              </div>
            ) : (
              <div className="mt-8">
                <h2 className="text-2xl font-bold text-white">
                  Your Registration Details
                </h2>

                <p className="mt-2 text-sm text-gray-300">
                  Enter participant details and upload the required
                  identity proof for each participant.
                </p>

                <RegistrationForm
                  eventId={event.id}
                  config={registrationConfig}
                  userName={session.user.name ?? ""}
                  userEmail={session.user.email ?? ""}
                  isPaidEvent={isPaidEvent}
                />
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
