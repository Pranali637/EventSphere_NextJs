
"use client";

import { useState } from "react";
import { registerForEvent } from "@/app/actions/registeration";

type RegistrationConfig = {
  requiresTeamSize: boolean;
  minTeamSize: number;
  maxTeamSize: number;
  requireTeamName: boolean;
  collectEmail: boolean;
  requireEmail: boolean;
  collectPhone: boolean;
  requirePhone: boolean;
  collectCollege: boolean;
  requireCollege: boolean;
};

type Member = {
  name: string;
  email: string;
  phone: string;
  collegeName: string;
  documentType: "AADHAAR" | "COLLEGE_ID";
};

type Props = {
  eventId: string;
  config: RegistrationConfig;
  userName: string;
  userEmail: string;
  isPaidEvent: boolean;
};

function createEmptyMember(): Member {
  return {
    name: "",
    email: "",
    phone: "",
    collegeName: "",
    documentType: "COLLEGE_ID",
  };
}

export default function RegistrationForm({
  eventId,
  config,
  userName,
  userEmail,
  isPaidEvent,
}: Props) {
  // A maximum team size greater than one means team registration is enabled.
  const isTeamEvent = config.maxTeamSize > 1;

  const minSize = isTeamEvent
    ? Math.max(1, config.minTeamSize)
    : 1;

  const maxSize = isTeamEvent
    ? Math.max(minSize, config.maxTeamSize)
    : 1;

  const [members, setMembers] = useState<Member[]>(() =>
    Array.from({ length: minSize }, (_, index) => {
      if (index === 0) {
        return {
          ...createEmptyMember(),
          name: userName,
          email: userEmail,
        };
      }

      return createEmptyMember();
    })
  );

  const [teamName, setTeamName] = useState("");

  const teamSize = members.length;

  function updateMember(
    index: number,
    field: keyof Member,
    value: string
  ) {
    setMembers((previous) =>
      previous.map((member, memberIndex) =>
        memberIndex === index
          ? { ...member, [field]: value }
          : member
      )
    );
  }

  function changeTeamSize(size: number) {
    const safeSize = Math.max(
      minSize,
      Math.min(maxSize, size)
    );

    setMembers((previous) =>
      Array.from(
        { length: safeSize },
        (_, index) => previous[index] ?? createEmptyMember()
      )
    );
  }

  function addPerson() {
    if (teamSize >= maxSize) return;

    setMembers((previous) => [
      ...previous,
      createEmptyMember(),
    ]);
  }

  function removePerson(index: number) {
    if (teamSize <= minSize) return;

    setMembers((previous) =>
      previous.filter((_, memberIndex) => memberIndex !== index)
    );
  }

  const inputClass =
    "w-full rounded-lg border border-gray-700 bg-gray-950 px-4 py-3 text-white placeholder:text-gray-500 outline-none focus:border-blue-500";

  const selectClass =
    "mt-2 w-full rounded-lg border border-gray-700 bg-black px-4 py-3 text-white outline-none focus:border-blue-500 [color-scheme:dark]";

  const labelClass =
    "mb-2 block text-sm font-semibold text-gray-300";

  return (
    <form action={registerForEvent} className="mt-6 space-y-6">
      <input type="hidden" name="eventId" value={eventId} />

      {/* Send all participant details to the server action. */}
      <input
        type="hidden"
        name="members"
        value={JSON.stringify(members)}
      />

      {/* Team registration settings */}
      {isTeamEvent && (
        <div className="rounded-xl border border-gray-800 bg-gray-950 p-5">
          <h3 className="text-lg font-bold text-white">
            Team Registration
          </h3>

          <p className="mt-1 text-sm text-gray-400">
            This event allows teams with {minSize} to {maxSize} members.
          </p>

          <label className="mt-4 block text-sm font-semibold text-gray-300">
            Select Team Size *
          </label>

          <select
            value={teamSize}
            onChange={(e) =>
              changeTeamSize(Number(e.target.value))
            }
            className={selectClass}
          >
            {Array.from(
              { length: maxSize - minSize + 1 },
              (_, index) => minSize + index
            ).map((size) => (
              <option
                key={size}
                value={size}
                className="bg-black text-white"
              >
                {size} {size === 1 ? "Member" : "Members"}
              </option>
            ))}
          </select>

          {config.requireTeamName && (
            <div className="mt-4">
              <label className={labelClass}>
                Team Name *
              </label>

              <input
                type="text"
                name="teamName"
                value={teamName}
                onChange={(e) => setTeamName(e.target.value)}
                required
                maxLength={100}
                placeholder="Enter your team name"
                className={inputClass}
              />
            </div>
          )}

          <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm font-medium text-gray-300">
              Current team size: {teamSize}/{maxSize}
            </p>

            <button
              type="button"
              onClick={addPerson}
              disabled={teamSize >= maxSize}
              className="rounded-lg bg-blue-600 px-4 py-2 font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:bg-gray-600"
            >
              + Add Person
            </button>
          </div>
        </div>
      )}

      {/* Participant forms */}
      {members.map((member, index) => (
        <div
          key={index}
          className="space-y-4 rounded-xl border border-gray-800 bg-gray-950 p-5"
        >
          <div className="flex items-center justify-between gap-3">
            <h3 className="text-lg font-bold text-white">
              {isTeamEvent
                ? `Member ${index + 1} Details`
                : "Your Details"}
            </h3>

            {isTeamEvent && teamSize > minSize && (
              <button
                type="button"
                onClick={() => removePerson(index)}
                className="text-sm font-semibold text-red-400 hover:text-red-300"
              >
                Remove
              </button>
            )}
          </div>

          {/* Name */}
          <div>
            <label className={labelClass}>
              Full Name *
            </label>

            <input
              type="text"
              value={member.name}
              onChange={(e) =>
                updateMember(index, "name", e.target.value)
              }
              required
              maxLength={100}
              placeholder="Enter full name"
              className={inputClass}
            />
          </div>

          {/* Email */}
          {config.collectEmail && (
            <div>
              <label className={labelClass}>
                Email Address
                {config.requireEmail ? " *" : ""}
              </label>

              <input
                type="email"
                value={member.email}
                onChange={(e) =>
                  updateMember(index, "email", e.target.value)
                }
                required={config.requireEmail}
                placeholder="Enter email address"
                className={inputClass}
              />
            </div>
          )}

          {/* Phone */}
          {config.collectPhone && (
            <div>
              <label className={labelClass}>
                Phone Number
                {config.requirePhone ? " *" : ""}
              </label>

              <input
                type="tel"
                value={member.phone}
                onChange={(e) =>
                  updateMember(index, "phone", e.target.value)
                }
                required={config.requirePhone}
                maxLength={20}
                placeholder="Enter phone number"
                className={inputClass}
              />
            </div>
          )}

          {/* College name is always optional */}
          {config.collectCollege && (
            <div>
              <label className={labelClass}>
                College Name (Optional)
              </label>

              <input
                type="text"
                value={member.collegeName}
                onChange={(e) =>
                  updateMember(index, "collegeName", e.target.value)
                }
                maxLength={150}
                placeholder="Enter college name (optional)"
                className={inputClass}
              />
            </div>
          )}

          {/* Identity document */}
          <div className="rounded-lg border border-gray-800 bg-gray-900 p-4">
            <h4 className="font-semibold text-blue-300">
              Identity Proof *
            </h4>

            <p className="mt-1 text-sm text-gray-300">
              Upload one document for this participant.
              Aadhaar Card or College ID Card is accepted.
            </p>

            <label className="mt-4 block text-sm font-semibold text-gray-300">
              Document Type *
            </label>

            <select
              value={member.documentType}
              onChange={(e) =>
                updateMember(
                  index,
                  "documentType",
                  e.target.value
                )
              }
              required
              className={selectClass}
            >
              <option
                value="AADHAAR"
                className="bg-black text-white"
              >
                Aadhaar Card
              </option>

              <option
                value="COLLEGE_ID"
                className="bg-black text-white"
              >
                College ID Card
              </option>
            </select>

            <label className="mt-4 block text-sm font-semibold text-gray-300">
              Upload Document *
            </label>

            <input
              type="file"
              name={`document_${index}`}
              accept=".pdf,image/jpeg,image/png"
              required
              className="mt-2 block w-full rounded-lg border border-gray-700 bg-black p-3 text-sm text-white file:mr-4 file:rounded-md file:border-0 file:bg-blue-600 file:px-4 file:py-2 file:font-semibold file:text-white hover:file:bg-blue-700"
            />

            <p className="mt-2 text-xs text-gray-400">
              Accepted formats: PDF, JPG and PNG. Maximum size: 5 MB.
            </p>
          </div>
        </div>
      ))}

      {/* Confirmation */}
      <div className="rounded-lg border border-gray-800 bg-gray-950 p-4">
        <label className="flex items-start gap-3 text-sm text-gray-300">
          <input
            type="checkbox"
            name="confirmation"
            value="yes"
            required
            className="mt-1 h-4 w-4 accent-blue-600"
          />

          <span>
            I confirm that the provided participant details and
            uploaded identity documents are correct, and I want to
            register for this event.
          </span>
        </label>
      </div>

      {isPaidEvent && (
        <div className="rounded-lg border border-yellow-800 bg-yellow-950 p-4 text-sm text-yellow-300">
          This is a paid event. You will be redirected to Razorpay
          Checkout after submitting your registration.
        </div>
      )}

      <button
        type="submit"
        className="w-full rounded-lg bg-blue-600 px-5 py-3 font-semibold text-white transition hover:bg-blue-700"
      >
        Confirm Registration
      </button>
    </form>
  );
}
