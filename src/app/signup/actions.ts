
"use server";

import bcrypt from "bcryptjs";
import { redirect } from "next/navigation";

import prisma from "@/lib/prisma";
import { signupSchema } from "@/lib/validations/auth";

export type SignupState = {
  error?: string;
};

export async function signUp(
  _prevState: SignupState,
  formData: FormData
): Promise<SignupState> {
  // Step 1: Get form values
  const values = {
    name: formData.get("name"),
    email: formData.get("email"),
    password: formData.get("password"),
    confirmPassword: formData.get("confirmPassword"),
  };

  // Step 2: Validate values
  const validatedFields = signupSchema.safeParse(values);

  if (!validatedFields.success) {
    return {
      error:
        validatedFields.error.issues[0]?.message ??
        "Invalid input",
    };
  }

  const { name, email, password } = validatedFields.data;

  const normalizedEmail = email.toLowerCase().trim();

  try {
    // Step 3: Check existing user
    const existingUser = await prisma.user.findUnique({
      where: {
        email: normalizedEmail,
      },
    });

    if (existingUser) {
      return {
        error: "An account with this email already exists",
      };
    }

    // Step 4: Determine role
    const adminEmail = process.env.ADMIN_EMAIL
      ?.toLowerCase()
      .trim();

    const role =
      adminEmail && normalizedEmail === adminEmail
        ? "ADMIN"
        : "USER";

    // Step 5: Hash password
    const hashedPassword = await bcrypt.hash(password, 12);

    // Step 6: Create user
    await prisma.user.create({
      data: {
        name,
        email: normalizedEmail,
        password: hashedPassword,
        role,
      },
    });

  } catch (error) {
    console.error("Signup error:", error);

    return {
      error: "Unable to create account. Please try again.",
    };
  }

  // Step 7: Redirect after successful signup
  redirect("/login?registered=true");
}
