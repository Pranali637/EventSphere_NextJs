
import { auth } from "@/auth";
import { redirect } from "next/navigation";

export default async function LoginRedirectPage() {
  const session = await auth();

  if (!session?.user?.id) {
    redirect("/login");
  }

  switch (session.user.role) {
    case "ADMIN":
      redirect("/admin/events");

    case "ORGANIZER":
      redirect("/organizer/dashboard");

    case "USER":
      redirect("/dashboard");

    default:
      redirect("/login");
  }
}