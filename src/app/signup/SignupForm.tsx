
"use client";

import { useActionState } from "react";
import { signUp } from "./actions";

const initialState = {
  error: "",
};

export default function SignupForm() {

  const [state, formAction, isPending] = useActionState(
    signUp,
    initialState
  );

  return (
    <form action={formAction} className="space-y-4">

      <div>
        <label htmlFor="name">Full Name</label>
        <input
          id="name"
          name="name"
          type="text"
          placeholder="Enter your name"
          required
          className="w-full rounded border p-2"
        />
      </div>

      <div>
        <label htmlFor="email">Email</label>
        <input
          id="email"
          name="email"
          type="email"
          placeholder="Enter your email"
          required
          className="w-full rounded border p-2"
        />
      </div>

      <div>
        <label htmlFor="password">Password</label>
        <input
          id="password"
          name="password"
          type="password"
          placeholder="Create a password"
          required
          className="w-full rounded border p-2"
        />
      </div>

      <div>
        <label htmlFor="confirmPassword">
          Confirm Password
        </label>
        <input
          id="confirmPassword"
          name="confirmPassword"
          type="password"
          placeholder="Confirm your password"
          required
          className="w-full rounded border p-2"
        />
      </div>

      {state.error && (
        <p className="text-red-500">
          {state.error}
        </p>
      )}

      <button
        type="submit"
        disabled={isPending}
        className="w-full rounded bg-blue-600 p-2 text-white disabled:opacity-50"
      >
        {isPending ? "Creating account..." : "Sign Up"}
      </button>

    </form>
  );
}
