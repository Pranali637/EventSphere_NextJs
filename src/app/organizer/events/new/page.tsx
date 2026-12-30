
"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import {
  createEvent,
  type CreateEventResult,
} from "@/app/actions/event";
import DateTimeFields from "./DateTimeFields";

const inputClass =
  "w-full rounded-lg border border-gray-300 px-4 py-3 outline-none focus:border-blue-500";

const labelClass =
  "mb-2 block text-sm font-medium text-gray-700";

function FieldError({ error }: { error?: string }) {
  if (!error) return null;

  return (
    <p className="mt-1 text-sm text-red-600">{error}</p>
  );
}

export default function CreateEventPage() {
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [requiresTeamSize, setRequiresTeamSize] =
    useState(false);
  const [isPending, startTransition] = useTransition();

  function getInputClass(field: string) {
    return errors[field]
      ? "w-full rounded-lg border border-red-500 px-4 py-3 outline-none focus:border-red-600"
      : inputClass;
  }

  function handleSubmit(
    event: React.FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();

    setErrors({});

    const formData = new FormData(event.currentTarget);

    startTransition(async () => {
      try {
        const result: CreateEventResult =
          await createEvent(formData);

        if (result?.errors) {
          setErrors(result.errors);
        }
      } catch {
        setErrors({
          form: "Something went wrong. Please try again.",
        });
      }
    });
  }

  return (
    <main className="min-h-screen bg-black px-6 py-10">
      <div className="mx-auto max-w-3xl">
        <Link
          href="/organizer/dashboard"
          className="text-sm font-medium text-blue-600 hover:underline"
        >
          ← Back to Dashboard
        </Link>

        <div className="mb-8 mt-6">
          <h1 className="text-3xl font-bold text-green-300">
            Create New Event
          </h1>

          <p className="mt-2 text-gray-500">
            Submit your event details and configure its registration
            requirements for admin approval.
          </p>
        </div>

        {errors.form && (
          <div className="mb-5 rounded-lg bg-red-100 p-4 text-sm text-red-700">
            {errors.form}
          </div>
        )}

        <form
          onSubmit={handleSubmit}
          noValidate
          className="space-y-8 rounded-xl border bg-black p-6 shadow-sm"
        >
          {/* 1. EVENT INFORMATION */}
          <section className="space-y-5">
            <h2 className="border-b pb-3 text-xl font-semibold text-gray-200">
              1. Event Information
            </h2>

            <div>
              <label className={labelClass}>Event Title</label>
              <input
                type="text"
                name="title"
                placeholder="Enter event title"
                className={getInputClass("title")}
              />
              <FieldError error={errors.title} />
            </div>

            <div>
              <label className={labelClass}>Description</label>
              <textarea
                name="description"
                rows={5}
                placeholder="Describe your event..."
                className={getInputClass("description")}
              />
              <FieldError error={errors.description} />
            </div>

<div>
  <label className={labelClass}>Category</label>

  <select
    name="category"
    defaultValue=""
    className={`${getInputClass("category")} bg-black text-white`}
  >
    <option value="" disabled className="bg-black text-white">
      Select category
    </option>
    <option value="Technical" className="bg-black text-white">Technical</option>
    <option value="Cultural" className="bg-black text-white">Cultural</option>
    <option value="Sports" className="bg-black text-white">Sports</option>
    <option value="Workshop" className="bg-black text-white">Workshop</option>
    <option value="Seminar" className="bg-black text-white">Seminar</option>
    <option value="Other" className="bg-black text-white">Other</option>
  </select>

  <FieldError error={errors.category} />
</div>

            <div>
              <label className={labelClass}>Location</label>
              <input
                type="text"
                name="location"
                placeholder="Enter event location"
                className={getInputClass("location")}
              />
              <FieldError error={errors.location} />
            </div>

            <div>
              <label className={labelClass}>Event Image</label>
              <input
                type="file"
                name="eventImage"
                accept="image/jpeg,image/png,image/webp"
                className={`${getInputClass("eventImage")} file:mr-4 file:rounded-md file:border-0 file:bg-blue-50 file:px-4 file:py-2 file:font-medium file:text-blue-700`}
              />
              <p className="mt-2 text-xs text-gray-500">
                Supported formats: JPG, PNG and WEBP.
                Maximum size: 5 MB.
              </p>
              <FieldError error={errors.eventImage} />
            </div>
          </section>

          {/* 2. EVENT SCHEDULE */}
          <section className="space-y-5">
            <h2 className="border-b pb-3 text-xl font-semibold text-gray-300">
              2. Event Schedule
            </h2>

            <DateTimeFields errors={errors} />
          </section>

          {/* 3. CAPACITY AND TICKETS */}
          <section className="space-y-5">
            <h2 className="border-b pb-3 text-xl font-semibold text-gray-300">
              3. Capacity and Tickets
            </h2>

            <div className="grid gap-5 sm:grid-cols-2">
              <div>
                <label className={labelClass}>
                  Maximum Capacity
                </label>
                <input
                  type="number"
                  name="capacity"
                  min="1"
                  placeholder="e.g. 100"
                  className={getInputClass("capacity")}
                />
                <p className="mt-1 text-xs text-gray-500">
                  Maximum number of participants or registrations.
                </p>
                <FieldError error={errors.capacity} />
              </div>

              <div>
                <label className={labelClass}>
                  Ticket Price (₹)
                </label>
                <input
                  type="number"
                  name="ticketPrice"
                  min="0"
                  step="0.01"
                  defaultValue="0"
                  className={getInputClass("ticketPrice")}
                />
                <p className="mt-1 text-xs text-gray-500">
                  Enter 0 for a free event.
                </p>
                <FieldError error={errors.ticketPrice} />
              </div>
            </div>
          </section>

          {/* 4. REGISTRATION REQUIREMENTS */}
          <section className="space-y-5">
            <div>
              <h2 className="border-b pb-3 text-xl font-semibold text-gray-300">
                4. Registration Requirements
              </h2>
              <p className="mt-2 text-sm text-gray-500">
                Configure the registration form participants will fill
                out when registering for your event.
              </p>
            </div>

            {/* TEAM REGISTRATION */}
            <div className="rounded-lg border border-gray-200 p-5">
              <h3 className="mb-4 font-semibold text-gray-800">
                Team Registration
              </h3>

              <p className="mb-4 text-sm text-gray-400">
                Does this event require participants to register as a team?
              </p>

              <div className="flex flex-wrap gap-6">
                <label className="flex items-center gap-2 text-sm text-gray-700">
                  <input
                    type="radio"
                    name="requiresTeamSize"
                    value="no"
                    checked={!requiresTeamSize}
                    onChange={() => setRequiresTeamSize(false)}
                    className="h-4 w-4 accent-blue-600"
                  />
                  No, individual registration
                </label>

                <label className="flex items-center gap-2 text-sm text-gray-300">
                  <input
                    type="radio"
                    name="requiresTeamSize"
                    value="yes"
                    checked={requiresTeamSize}
                    onChange={() => setRequiresTeamSize(true)}
                    className="h-4 w-4 accent-blue-600"
                  />
                  Yes, team registration
                </label>
              </div>

              {!requiresTeamSize && (
                <p className="mt-4 rounded-md bg-blue-50 p-3 text-sm text-blue-700">
                  Participants will register individually. Team-size
                  fields will not be shown on the registration form.
                </p>
              )}

              {requiresTeamSize && (
                <div className="mt-5 space-y-4">
                  <div className="grid gap-5 sm:grid-cols-2">
                    <div>
                      <label className={labelClass}>
                        Minimum Team Size
                      </label>
                      <select
                        name="minTeamSize"
                        defaultValue="2"
                        className={getInputClass("minTeamSize")}
                      >
                        {[1, 2, 3, 4].map((size) => (
                          <option key={size} value={size}>
                            {size} {size === 1 ? "Member" : "Members"}
                          </option>
                        ))}
                      </select>
                      <FieldError error={errors.minTeamSize} />
                    </div>

                    <div>
                      <label className={labelClass}>
                        Maximum Team Size
                      </label>
                      <select
                        name="maxTeamSize"
                        defaultValue="4"
                        className={getInputClass("maxTeamSize")}
                      >
                        {[1, 2, 3, 4].map((size) => (
                          <option key={size} value={size}>
                            {size} {size === 1 ? "Member" : "Members"}
                          </option>
                        ))}
                      </select>
                      <FieldError error={errors.maxTeamSize} />
                    </div>
                  </div>

                  <p className="text-xs text-gray-500">
                    Example: Minimum 2 and maximum 4 allows teams
                    containing 2, 3 or 4 members.
                  </p>

                  <label className="flex items-center gap-3">
                    <input
                      type="checkbox"
                      name="requireTeamName"
                      className="h-4 w-4 accent-blue-600"
                    />
                    <span className="text-sm text-gray-700">
                      Require a team name
                    </span>
                  </label>
                </div>
              )}
            </div>

            {/* MEMBER INFORMATION */}
            <div className="space-y-4 rounded-lg border border-gray-200 p-5">
              <h3 className="font-semibold text-gray-300">
                Member Information
              </h3>

              <p className="text-sm text-gray-500">
                Every registrant must provide their full name.
                Choose which additional information you need.
              </p>

              <div className="border-t pt-4">
                <h4 className="mb-3 font-medium text-gray-700">
                  Email Address
                </h4>

                <label className="mb-3 flex items-center gap-3 text-sm text-gray-700">
                  <input
                    type="checkbox"
                    name="collectEmail"
                    defaultChecked
                    className="h-4 w-4 accent-blue-600"
                  />
                  Collect email address
                </label>

                <label className="flex items-center gap-3 text-sm text-gray-700">
                  <input
                    type="checkbox"
                    name="requireEmail"
                    defaultChecked
                    className="h-4 w-4 accent-blue-600"
                  />
                  Make email address required
                </label>
              </div>

              <div className="border-t pt-4">
                <h4 className="mb-3 font-medium text-gray-700">
                  Phone Number
                </h4>

                <label className="mb-3 flex items-center gap-3 text-sm text-gray-700">
                  <input
                    type="checkbox"
                    name="collectPhone"
                    defaultChecked
                    className="h-4 w-4 accent-blue-600"
                  />
                  Collect phone number
                </label>

                <label className="flex items-center gap-3 text-sm text-gray-700">
                  <input
                    type="checkbox"
                    name="requirePhone"
                    defaultChecked
                    className="h-4 w-4 accent-blue-600"
                  />
                  Make phone number required
                </label>
              </div>

              <div className="border-t pt-4">
                <h4 className="mb-3 font-medium text-gray-700">
                  College Name
                </h4>

                <label className="mb-3 flex items-center gap-3 text-sm text-gray-700">
                  <input
                    type="checkbox"
                    name="collectCollege"
                    className="h-4 w-4 accent-blue-600"
                  />
                  Collect college name
                </label>

                <label className="flex items-center gap-3 text-sm text-gray-700">
                  <input
                    type="checkbox"
                    name="requireCollege"
                    className="h-4 w-4 accent-blue-600"
                  />
                  Make college name required
                </label>
              </div>
            </div>

            {/* DOCUMENT REQUIREMENTS */}
            <div className="space-y-4 rounded-lg border border-gray-200 p-5">
              <h3 className="font-semibold text-gray-800">
                Member Document Requirements
              </h3>

              <p className="text-sm text-gray-500">
                Decide whether participants must upload an identity
                document or another required document.
              </p>

              <label className="flex items-center gap-3 text-sm text-gray-700">
                <input
                  type="checkbox"
                  name="requireDocument"
                  className="h-4 w-4 accent-blue-600"
                />
                Require every member to upload a document
              </label>

              <div>
                <label className={labelClass}>
                  Document Name / Type
                </label>
                <input
                  type="text"
                  name="documentLabel"
                  maxLength={100}
                  placeholder="e.g. College ID Card"
                  className={getInputClass("documentLabel")}
                />
                <FieldError error={errors.documentLabel} />
                <p className="mt-2 text-xs text-gray-500">
                  Examples: College ID Card, Student ID, Government ID.
                </p>
              </div>

              <div className="rounded-md bg-blue-50 p-3">
                <p className="text-sm font-medium text-blue-800">
                  Accepted document formats
                </p>
                <p className="mt-1 text-xs text-blue-700">
                  PDF, JPG and PNG.
                </p>
              </div>
            </div>

            <div className="rounded-lg bg-gray-50 p-4">
              <p className="text-sm text-gray-600">
                These requirements will be saved with your event.
                The participant registration form will use these
                settings to decide which fields to display.
              </p>
            </div>
          </section>

          {/* 5. EVENT COORDINATORS */}
          <section className="space-y-5">
            <div>
              <h2 className="border-b pb-3 text-xl font-semibold text-gray-900">
                5. Event Coordinators
              </h2>
              <p className="mt-2 text-sm text-gray-500">
                At least two coordinators are required for every event.
              </p>
            </div>

            {[1, 2].map((number) => (
              <div
                key={number}
                className="space-y-4 rounded-lg border border-gray-200 p-5"
              >
                <h3 className="font-semibold text-gray-800">
                  Coordinator {number}
                </h3>

                <div>
                  <label className={labelClass}>Full Name</label>
                  <input
                    type="text"
                    name={`coordinator${number}Name`}
                    placeholder="Enter coordinator name"
                    className={getInputClass(
                      `coordinator${number}Name`
                    )}
                  />
                  <FieldError
                    error={errors[`coordinator${number}Name`]}
                  />
                </div>

                <div>
                  <label className={labelClass}>Email</label>
                  <input
                    type="text"
                    name={`coordinator${number}Email`}
                    placeholder="coordinator@example.com"
                    className={getInputClass(
                      `coordinator${number}Email`
                    )}
                  />
                  <FieldError
                    error={errors[`coordinator${number}Email`]}
                  />
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className={labelClass}>
                      Phone Number
                    </label>
                    <input
                      type="text"
                      name={`coordinator${number}Phone`}
                      placeholder="Enter phone number"
                      className={getInputClass(
                        `coordinator${number}Phone`
                      )}
                    />
                    <FieldError
                      error={errors[`coordinator${number}Phone`]}
                    />
                  </div>

                  <div>
                    <label className={labelClass}>
                      Designation (Optional)
                    </label>
                    <input
                      type="text"
                      name={`coordinator${number}Designation`}
                      placeholder="Event Coordinator"
                      className={getInputClass(
                        `coordinator${number}Designation`
                      )}
                    />
                    <FieldError
                      error={
                        errors[`coordinator${number}Designation`]
                      }
                    />
                  </div>
                </div>
              </div>
            ))}
          </section>

          {/* 6. SUBMIT */}
          <div className="border-t pt-5">
            <p className="mb-4 text-sm text-gray-500">
              Your event details, image, coordinator information
              and registration requirements will be submitted
              to the Admin for review. You can publish your
              event after approval.
            </p>

            <button
              type="submit"
              disabled={isPending}
              className="w-full rounded-lg bg-blue-600 px-5 py-3 font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isPending
                ? "Submitting..."
                : "Submit Event for Approval"}
            </button>
          </div>
        </form>
      </div>
    </main>
  );
}
