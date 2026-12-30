
import Link from "next/link";
import LoginForm from "./LoginForm";

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ registered?: string }>;
}) {

  const params = await searchParams;

  return (
    <main className="flex min-h-screen items-center justify-center p-4">

      <div className="w-full max-w-md space-y-6 rounded-xl border p-8 shadow">

        <div className="text-center">
          <h1 className="text-2xl font-bold">
            Welcome Back
          </h1>

          <p className="mt-2 text-gray-500">
            Login to your EventSphere account
          </p>
        </div>

        {params.registered === "true" && (
          <p className="rounded bg-green-100 p-3 text-green-700">
            Account created successfully. Please login.
          </p>
        )}

        <LoginForm />

        <p className="text-center text-sm">
          Do not have an account?{" "}
          <Link
            href="/signup"
            className="text-blue-600 underline"
          >
            Sign Up
          </Link>
        </p>

      </div>

    </main>
  );
}
