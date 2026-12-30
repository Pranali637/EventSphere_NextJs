
import {
  approveOrganizerRequest,
  rejectOrganizerRequest,
} from "@/app/admin/organizer-requests/request-actions";

type OrganizerRequestCardProps = {
  request: {
    id: string;
    message: string | null;
    createdAt: Date;
    user: {
      name: string | null;
      email: string;
    };
  };
};

export default function OrganizerRequestCard({
  request,
}: OrganizerRequestCardProps) {
  return (
    <div className="rounded-xl border bg-black p-6 shadow-sm">

      <div className="flex flex-wrap items-start justify-between gap-3">

        <div>
          <h3 className="text-lg font-semibold">
            {request.user.name || "Unnamed User"}
          </h3>

          <p className="text-sm text-gray-500">
            {request.user.email}
          </p>
        </div>

        <span className="rounded-full bg-yellow-100 px-3 py-1 text-sm text-yellow-700">
          PENDING
        </span>

      </div>

      <div className="my-5">
        <h4 className="font-medium">
          Application Message
        </h4>

        <p className="mt-2 whitespace-pre-wrap text-gray-600">
          {request.message || "No message provided."}
        </p>
      </div>

      <p className="mb-5 text-xs text-gray-400">
        Applied on: {request.createdAt.toLocaleDateString("en-IN")}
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
            className="rounded-lg bg-green-600 px-5 py-2 text-white hover:bg-green-700"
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
            className="rounded-lg bg-red-600 px-5 py-2 text-white hover:bg-red-700"
          >
            Reject
          </button>
        </form>

      </div>

    </div>
  );
}
