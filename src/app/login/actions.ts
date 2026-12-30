
"use server";

import { AuthError } from "next-auth";
import { signIn } from "@/auth";

export type LoginState = {
  error?: string;
};

export async function login(
  _prevState: LoginState,
  formData: FormData
): Promise<LoginState> {

  try {

    await signIn("credentials", {
      email: formData.get("email"),
      password: formData.get("password"),
      redirectTo: "/dashboard",
    });

    return {};

  } catch (error) {

    if (error instanceof AuthError) {
      return {
        error: "Invalid email or password",
      };
    }

    // Next.js redirects are handled through thrown errors.
    throw error;
  }
}


