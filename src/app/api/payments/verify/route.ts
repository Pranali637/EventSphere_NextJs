
import { NextRequest, NextResponse } from "next/server";
import { createHmac, timingSafeEqual } from "crypto";
import { auth } from "@/auth";
import prisma from "@/lib/prisma";
import razorpay from "@/lib/razorpay";

export const runtime = "nodejs";

export async function POST(request: NextRequest) {
  try {
    const session = await auth();

    if (!session?.user?.id || session.user.role !== "USER") {
      return NextResponse.json(
        { error: "Unauthorized" },
        { status: 401 }
      );
    }

    const body = await request.json();

    const {
      razorpay_order_id,
      razorpay_payment_id,
      razorpay_signature,
    } = body;

    if (
      typeof razorpay_order_id !== "string" ||
      typeof razorpay_payment_id !== "string" ||
      typeof razorpay_signature !== "string"
    ) {
      return NextResponse.json(
        { error: "Invalid payment details" },
        { status: 400 }
      );
    }

    const payment = await prisma.payment.findFirst({
      where: {
        providerOrderId: razorpay_order_id,
        provider: "RAZORPAY",
      },
      include: {
        registration: true,
      },
    });

    if (
      !payment ||
      payment.registration.userId !== session.user.id
    ) {
      return NextResponse.json(
        { error: "Payment record not found" },
        { status: 404 }
      );
    }

    if (payment.status === "SUCCESS") {
      if (payment.providerPaymentId === razorpay_payment_id) {
        return NextResponse.json({
          success: true,
          message: "Payment already verified",
        });
      }

      return NextResponse.json(
        { error: "This order has already been paid" },
        { status: 409 }
      );
    }

    const secret = process.env.RAZORPAY_KEY_SECRET;

    if (!secret) {
      throw new Error("Razorpay secret is missing");
    }

    // Verify Razorpay HMAC signature
    const expectedSignature = createHmac("sha256", secret)
      .update(`${razorpay_order_id}|${razorpay_payment_id}`)
      .digest("hex");

    const receivedBuffer = Buffer.from(razorpay_signature, "hex");
    const expectedBuffer = Buffer.from(expectedSignature, "hex");

    if (
      receivedBuffer.length !== expectedBuffer.length ||
      !timingSafeEqual(receivedBuffer, expectedBuffer)
    ) {
      return NextResponse.json(
        { error: "Invalid payment signature" },
        { status: 400 }
      );
    }

    // Fetch the actual payment from Razorpay
    const razorpayPayment = await razorpay.payments.fetch(
      razorpay_payment_id
    );

    if (
      razorpayPayment.order_id !== razorpay_order_id ||
      Number(razorpayPayment.amount) !==
        Math.round(Number(payment.amount) * 100) ||
      razorpayPayment.currency !== payment.currency
    ) {
      return NextResponse.json(
        { error: "Payment details do not match" },
        { status: 400 }
      );
    }

    // Only captured payments can confirm registrations
    if (razorpayPayment.status !== "captured") {
      return NextResponse.json(
        {
          error: "Payment is not captured yet. Please try again later.",
        },
        { status: 409 }
      );
    }

    // Update payment and registration together
    await prisma.$transaction(async (tx) => {
      const currentPayment = await tx.payment.findUnique({
        where: { id: payment.id },
      });

      if (!currentPayment) {
        throw new Error("Payment record no longer exists");
      }

      if (currentPayment.status === "SUCCESS") {
        if (
          currentPayment.providerPaymentId === razorpay_payment_id
        ) {
          return;
        }

        throw new Error("Payment was already completed");
      }

      await tx.payment.update({
        where: { id: payment.id },
        data: {
          status: "SUCCESS",
          providerPaymentId: razorpay_payment_id,
        },
      });

      await tx.registration.update({
        where: { id: payment.registrationId },
        data: {
          status: "CONFIRMED",
        },
      });
    });

    return NextResponse.json({
      success: true,
      message: "Payment verified successfully",
    });
  } catch (error) {
    console.error("Payment verification error:", error);

    return NextResponse.json(
      { error: "Unable to verify payment" },
      { status: 500 }
    );
  }
}
