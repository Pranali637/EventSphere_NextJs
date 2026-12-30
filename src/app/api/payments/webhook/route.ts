
import { NextRequest, NextResponse } from "next/server";
import { createHmac, timingSafeEqual } from "crypto";
import prisma from "@/lib/prisma";

export const runtime = "nodejs";

export async function POST(request: NextRequest) {
  try {
    const webhookSecret = process.env.RAZORPAY_WEBHOOK_SECRET;
    const signature = request.headers.get("x-razorpay-signature");

    if (!webhookSecret || !signature) {
      return NextResponse.json(
        { error: "Webhook configuration missing" },
        { status: 400 }
      );
    }

    // Read the original request body for signature verification
    const rawBody = await request.text();

    const expectedSignature = createHmac("sha256", webhookSecret)
      .update(rawBody)
      .digest("hex");

    const received = Buffer.from(signature, "hex");
    const expected = Buffer.from(expectedSignature, "hex");

    if (
      received.length !== expected.length ||
      !timingSafeEqual(received, expected)
    ) {
      return NextResponse.json(
        { error: "Invalid webhook signature" },
        { status: 400 }
      );
    }

    const event = JSON.parse(rawBody);

    // We only process successfully captured payments here
    if (event.event !== "payment.captured") {
      return NextResponse.json({ received: true });
    }

    const razorpayPayment = event.payload?.payment?.entity;

    if (
      !razorpayPayment?.id ||
      !razorpayPayment?.order_id ||
      razorpayPayment.status !== "captured"
    ) {
      return NextResponse.json({ received: true });
    }

    const payment = await prisma.payment.findFirst({
      where: {
        providerOrderId: razorpayPayment.order_id,
        provider: "RAZORPAY",
      },
    });

    if (!payment) {
      // Acknowledge the webhook; investigate unmatched orders in logs.
      console.error("No local payment found for Razorpay order");
      return NextResponse.json({ received: true });
    }

    if (
      Number(razorpayPayment.amount) !==
        Math.round(Number(payment.amount) * 100) ||
      razorpayPayment.currency !== payment.currency
    ) {
      console.error("Webhook payment amount/currency mismatch");
      return NextResponse.json({ received: true });
    }

    await prisma.$transaction(async (tx) => {
      const currentPayment = await tx.payment.findUnique({
        where: { id: payment.id },
      });

      if (!currentPayment || currentPayment.status === "SUCCESS") {
        return;
      }

      await tx.payment.update({
        where: { id: payment.id },
        data: {
          status: "SUCCESS",
          providerPaymentId: razorpayPayment.id,
        },
      });

      await tx.registration.update({
        where: { id: payment.registrationId },
        data: {
          status: "CONFIRMED",
        },
      });
    });

    return NextResponse.json({ received: true });
  } catch (error) {
    console.error("Razorpay webhook error:", error);

    return NextResponse.json(
      { error: "Webhook processing failed" },
      { status: 500 }
    );
  }
}
