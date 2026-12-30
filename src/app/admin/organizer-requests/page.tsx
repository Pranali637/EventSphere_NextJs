import { auth } from "@/auth";
import prisma from "@/lib/prisma";
import { redirect } from "next/navigation";
import {
  approveOrganizerRequest,
  rejectOrganizerRequest,
} from "./request-actions";

export default async function OrganizerRequestsPage() {
  const session = await auth();

  if (!session?.user?.id) {
    redirect("/login");
  }

  if (session.user.role !== "ADMIN") {
    redirect("/dashboard");
  }

  const requests = await prisma.organizerRequest.findMany({
    where: {
      status: "PENDING",
    },
    include: {
      user: {
        select: {
          name: true,
          email: true,
        },
      },
    },
    orderBy: {
      createdAt: "desc",
    },
  });

  return (
    <main className="min-h-screen bg-gray-950 p-8 text-white">
      <div className="mx-auto max-w-5xl">

        <h1 className="text-3xl font-bold">
          Organizer Applications
        </h1>

        <p className="mt-2 text-gray-400">
          Review applications submitted by users.
        </p>

        <div className="mt-8 space-y-5">

          {requests.length === 0 ? (
            <p className="rounded-xl border border-gray-800 p-8 text-center text-gray-400">
              No pending organizer requests.
            </p>
          ) : (
            requests.map((request) => (
              <div
                key={request.id}
                className="rounded-xl border border-gray-800 bg-gray-900 p-6"
              >
                <div className="flex flex-wrap justify-between gap-3">

                  <div>
                    <h2 className="text-xl font-semibold">
                      {request.user.name}
                    </h2>

                    <p className="text-sm text-gray-400">
                      {request.user.email}
                    </p>
                  </div>

                  <span className="h-fit rounded-full bg-yellow-500/10 px-3 py-1 text-sm text-yellow-400">
                    PENDING
                  </span>

                </div>

                <div className="my-5">
                  <h3 className="font-medium">
                    Application Description
                  </h3>

                  <p className="mt-2 whitespace-pre-wrap text-gray-400">
                    {request.message}
                  </p>
                </div>

                <p className="mb-5 text-xs text-gray-500">
                  Submitted on:{" "}
                  {request.createdAt.toLocaleDateString("en-IN")}
                </p>

                <div className="flex gap-3">

                  <form action={approveOrganizerRequest}>
                    <input
                      type="hidden"
                      name="requestId"
                      value={request.id}
                    />

                    <button
                      type="submit"
                      className="rounded-lg bg-green-600 px-5 py-2 font-medium hover:bg-green-700"
                    >
                      Approve
                    </button>
                  </form>

                  <form action={rejectOrganizerRequest}>
                    <input
                      type="hidden"
                      name="requestId"
                      value={request.id}
                    />

                    <button
                      type="submit"
                      className="rounded-lg bg-red-600 px-5 py-2 font-medium hover:bg-red-700"
                    >
                      Reject
                    </button>
                  </form>

                </div>
              </div>
            ))
          )}

        </div>
      </div>
    </main>
  );
}
