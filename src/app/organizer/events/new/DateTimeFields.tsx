
"use client";

import { useEffect, useState } from "react";

type DateTimeFieldsProps = {
  errors: Record<string, string>;
};

const baseInputClass =
  "w-full rounded-lg border px-4 py-3 outline-none focus:border-blue-500";

export default function DateTimeFields({
  errors,
}: DateTimeFieldsProps) {
  const [minStart, setMinStart] = useState("");
  const [startDate, setStartDate] = useState("");
  const [timezoneOffset, setTimezoneOffset] = useState(0);

  useEffect(() => {
    const minimumDate = new Date(
      Date.now() + 5 * 24 * 60 * 60 * 1000
    );

    const year = minimumDate.getFullYear();
    const month = String(
      minimumDate.getMonth() + 1
    ).padStart(2, "0");
    const day = String(
      minimumDate.getDate()
    ).padStart(2, "0");

    setMinStart(`${year}-${month}-${day}T00:00`);
    setTimezoneOffset(new Date().getTimezoneOffset());
  }, []);

  function getClass(field: string) {
    return errors[field]
      ? `${baseInputClass} border-red-500 focus:border-red-600`
      : `${baseInputClass} border-gray-300`;
  }

  return (
    <div className="grid gap-5 sm:grid-cols-2">
      <input
        type="hidden"
        name="timezoneOffset"
        value={timezoneOffset}
      />

      <div>
        <label className="mb-2 block text-sm font-medium text-gray-700">
          Start Date and Time
        </label>

        <input
          type="datetime-local"
          name="startDate"
          min={minStart}
          value={startDate}
          onChange={(event) => setStartDate(event.target.value)}
          className={getClass("startDate")}
        />

        {errors.startDate && (
          <p className="mt-1 text-sm text-red-600">
            {errors.startDate}
          </p>
        )}
      </div>

      <div>
        <label className="mb-2 block text-sm font-medium text-gray-700">
          End Date and Time
        </label>

        <input
          type="datetime-local"
          name="endDate"
          min={startDate || minStart}
          className={getClass("endDate")}
        />

        {errors.endDate && (
          <p className="mt-1 text-sm text-red-600">
            {errors.endDate}
          </p>
        )}
      </div>
    </div>
  );
}
