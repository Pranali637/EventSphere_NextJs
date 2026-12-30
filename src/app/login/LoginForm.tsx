
"use client";

import { useActionState } from "react";//useActionState() connects our Server Action to the React component.
import { login } from "./actions";

const initialState = {
  error: "",
};

export default function LoginForm() {

  const [state, formAction, isPending] = useActionState(//formAction:Function that submits the form to the Server Action
    login,
    initialState
  );

  return (
    <form action={formAction} className="space-y-4">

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
          placeholder="Enter your password"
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
        {isPending ? "Logging in..." : "Login"}
      </button>

    </form>
  );
}
