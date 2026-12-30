
import Link from "next/link";
import SignupForm from "./SignupForm";

export default function SignupPage() {
  return (
    <main className="flex min-h-screen items-center justify-center p-4">

      <div className="w-full max-w-md space-y-6 rounded-xl border p-8 shadow">

        <div className="text-center">
          <h1 className="text-2xl font-bold">
            Create an Account
          </h1>

          <p className="mt-2 text-gray-500">
            Join EventSphere today
          </p>
        </div>

        <SignupForm />

        <p className="text-center text-sm">
          Already have an account?{" "}
          <Link
            href="/login"
            className="text-blue-600 underline"
          >
            Login
          </Link>
        </p>

      </div>

    </main>
  );
}
