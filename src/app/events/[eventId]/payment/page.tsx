
import { auth } from "@/auth";
import prisma from "@/lib/prisma";
import { notFound, redirect } from "next/navigation";
import RazorpayCheckout from "./RazorpayCheckout";

export default async function PaymentPage({
  params,
  searchParams,
}: {
  params: Promise<{ eventId: string }>;
  searchParams: Promise<{ registrationId?: string }>;
}) {
  const { eventId } = await params;
  const { registrationId } = await searchParams;

  const session = await auth();

  if (!session?.user?.id) {
    redirect("/login");
  }

  if (session.user.role !== "USER") {
    redirect("/");
  }

  if (!registrationId) {
    notFound();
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
      payments: {
        where: {
          provider: "RAZORPAY",
          status: "PENDING",
          providerOrderId: { not: null },
        },
        orderBy: { createdAt: "desc" },
        take: 1,
      },
    },
  });

  if (!registration || registration.payments.length === 0) {
    notFound();
  }

  const payment = registration.payments[0];

  if (!process.env.RAZORPAY_KEY_ID) {
    throw new Error("Razorpay Key ID is missing");
  }

  return (
    <main className="min-h-screen bg-black px-4 py-12">
      <div className="mx-auto max-w-lg rounded-2xl border bg-black p-8 shadow-sm">
        <h1 className="text-2xl font-bold text-gray-900">
          Complete Your Payment
        </h1>

        <p className="mt-2 text-gray-600">
          You are registering for:
        </p>

        <h2 className="mt-2 text-xl font-semibold text-blue-700">
          {registration.event.title}
        </h2>

        <div className="mt-6 space-y-3 rounded-xl bg-gray-50 p-5">
          <div className="flex justify-between gap-4">
            <span className="text-gray-600">Registration ID</span>
            <span className="font-medium">{registration.id}</span>
          </div>

          <div className="flex justify-between">
            <span className="text-gray-600">Payment Status</span>
            <span className="font-semibold text-yellow-600">
              PENDING
            </span>
          </div>

          <div className="flex justify-between border-t pt-3">
            <span className="font-semibold">Total Amount</span>
            <span className="text-xl font-bold">
              ₹{Number(payment.amount).toFixed(2)}
            </span>
          </div>
        </div>

        <RazorpayCheckout
          keyId={process.env.RAZORPAY_KEY_ID}
          orderId={payment.providerOrderId!}
          amount={Math.round(Number(payment.amount) * 100)}
          currency={payment.currency}
          eventName={registration.event.title}
        />

        <p className="mt-5 text-center text-xs text-gray-500">
          Your registration will be confirmed only after the
          payment is verified by our server.
        </p>
      </div>
    </main>
  );
}
