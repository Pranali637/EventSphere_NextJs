
"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

declare global {
  interface Window {
    Razorpay: any;
  }
}

type Props = {
  keyId: string;
  orderId: string;
  amount: number;
  currency: string;
  eventName: string;
};

export default function RazorpayCheckout({
  keyId,
  orderId,
  amount,
  currency,
  eventName,
}: Props) {
  const router = useRouter();

  const [scriptLoaded, setScriptLoaded] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const script = document.createElement("script");

    script.src = "https://checkout.razorpay.com/v1/checkout.js";
    script.async = true;

    script.onload = () => setScriptLoaded(true);
    script.onerror = () => setError("Unable to load Razorpay Checkout.");

    document.body.appendChild(script);

    return () => {
      document.body.removeChild(script);
    };
  }, []);

  async function handlePayment() {
    if (!window.Razorpay || !scriptLoaded) {
      setError("Payment gateway is still loading. Please try again.");
      return;
    }

    setLoading(true);
    setError("");

    const options = {
      key: keyId,
      amount,
      currency,
      name: "EventSphere",
      description: `Registration for ${eventName}`,
      order_id: orderId,

      handler: async function (response: any) {
        try {
          const result = await fetch("/api/payments/verify", {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
            },
            body: JSON.stringify({
              razorpay_order_id: response.razorpay_order_id,
              razorpay_payment_id: response.razorpay_payment_id,
              razorpay_signature: response.razorpay_signature,
            }),
          });

          const data = await result.json();

          if (!result.ok) {
            setError(data.error || "Payment verification failed.");
            setLoading(false);
            return;
          }

          router.push("/dashboard?payment=success");
          router.refresh();
        } catch {
          setError(
            "Unable to verify payment. Please check your registration status."
          );
          setLoading(false);
        }
      },

      modal: {
        ondismiss: function () {
          setLoading(false);
        },
      },

      theme: {
        color: "#2563eb",
      },
    };

    const razorpayInstance = new window.Razorpay(options);

    razorpayInstance.on("payment.failed", function () {
      setError("Payment failed. Please try again.");
      setLoading(false);
    });

    razorpayInstance.open();
  }

  return (
    <div className="mt-7">
      {error && (
        <div className="mb-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">
          {error}
        </div>
      )}

      <button
        type="button"
        onClick={handlePayment}
        disabled={!scriptLoaded || loading}
        className="w-full rounded-lg bg-blue-600 px-5 py-3 font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
      >
        {loading
          ? "Processing..."
          : !scriptLoaded
            ? "Loading Payment Gateway..."
            : `Pay ₹${(amount / 100).toFixed(2)} Now`}
      </button>
    </div>
  );
}
