
import { auth } from "@/auth";
import { redirect } from "next/navigation";

type UserRole = "USER" | "ORGANIZER" | "ADMIN";

export async function requireUser() {

  const session = await auth();

  if (!session?.user) {
    redirect("/login");
  }

  return session.user;
}

export async function requireRole(allowedRoles: UserRole[]) {

  const user = await requireUser();

  if (!allowedRoles.includes(user.role)) {
    redirect("/dashboard");
  }

  return user;
}
