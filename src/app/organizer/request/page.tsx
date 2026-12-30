
import { auth } from "@/auth";
import  prisma  from "@/lib/prisma";
import { redirect } from "next/navigation";
import OrganizerRequestForm from "@/components/organizer/OrganizerRequestForm";

export default async function OrganizerRequestPage() {
  const session = await auth();

  if (!session?.user?.id) {
    redirect("/login");
  }

  if (session.user.role !== "USER") {
    redirect("/dashboard");
  }

  const request = await prisma.organizerRequest.findUnique({
    where: {
      userId: session.user.id,
    },
  });

  // Pending request
  if (request?.status === "PENDING") {
    return (
      <div className="mx-auto max-w-xl p-8 text-center">
        <h1 className="text-2xl font-bold">
          Request Under Review
        </h1>

        <p className="mt-3 text-gray-500">
          Your organizer request has been submitted.
          Please wait for admin approval.
        </p>

        <p className="mt-4 font-semibold text-yellow-600">
          Status: PENDING
        </p>
      </div>
    );
  }

  // Show form if no request exists or request was rejected
  return (
    <main className="min-h-screen p-6">
      {request?.status === "REJECTED" && (
        <p className="mx-auto mb-4 max-w-xl text-red-600">
          Your previous request was rejected.
          You can submit a new request.
        </p>
      )}

      <OrganizerRequestForm />
    </main>
  );
}
