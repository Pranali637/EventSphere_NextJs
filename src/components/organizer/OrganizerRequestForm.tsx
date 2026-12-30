
"use client";

import { useActionState } from "react";
import {
  submitOrganizerRequest,
  type OrganizerRequestState,
} from "@/app/actions/organizer";

const initialState: OrganizerRequestState = {
  success: false,
  message: "",
};

export default function OrganizerRequestForm() {
  const [state, formAction, isPending] = useActionState(
    submitOrganizerRequest,
    initialState
  );

  return (
    <div className="mx-auto max-w-xl rounded-xl border p-6 shadow-sm">
      <h2 className="text-2xl font-bold">
        Become an Organizer
      </h2>

      <p className="mt-2 text-gray-500">
        Submit your request to become an EventSphere organizer.
        Our admin team will review your application.
      </p>

      <form action={formAction} className="mt-6 space-y-4">

        <div>
          <label
            htmlFor="message"
            className="mb-2 block font-medium"
          >
            Why do you want to become an organizer?
          </label>

          <textarea
            id="message"
            name="message"
            rows={5}
            minLength={20}
            maxLength={500}
            required
            placeholder="Tell us about your event management experience..."
            className="w-full rounded-lg border p-3 outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>

        {state.message && (
          <p
            className={
              state.success
                ? "text-green-600"
                : "text-red-600"
            }
          >
            {state.message}
          </p>
        )}

        <button
          type="submit"
          disabled={isPending}
          className="w-full rounded-lg bg-blue-600 px-4 py-3 font-medium text-white hover:bg-blue-700 disabled:opacity-50"
        >
          {isPending
            ? "Submitting..."
            : "Submit Organizer Request"}
        </button>

      </form>
    </div>
  );
}
