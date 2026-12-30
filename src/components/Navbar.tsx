
import Link from "next/link";
import { auth, signOut } from "@/auth";
import prisma from "@/lib/prisma";
import { redirect } from "next/navigation";

export default async function Navbar() {
  const session = await auth();

  if (!session?.user?.id) {
    redirect("/login");
  }

  const userId = session.user.id;
  const role = session.user.role;

  // Check organizer request only for normal users
  let hasOrganizerRequest = false;

  if (role === "USER") {
    const request = await prisma.organizerRequest.findUnique({
      where: {
        userId: userId,
      },
      select: {
        id: true,
        status: true,
      },
    });

    hasOrganizerRequest = !!request;
  }

  // Home route according to role
  const homeHref =
    role === "ADMIN"
      ? "/admin/events"
      : role === "ORGANIZER"
        ? "/organizer/dashboard"
        : "/dashboard";

  // Navigation links according to role
  let navLinks: { label: string; href: string }[] = [];

  if (role === "ADMIN") {
    navLinks = [
      {
        label: "Manage Events",
        href: "/admin/events",
      },
      {
        label: "Reviewed Events",
        href: "/admin/events/reviewed",
      },
      {
        label: "Organizer Requests",
        href: "/admin/organizer-requests",
      },
    ];
  } else if (role === "ORGANIZER") {
    navLinks = [
      {
        label: "Dashboard",
        href: "/organizer/dashboard",
      },
      {
        label: "Create Event",
        href: "/organizer/events/new",
      },
    ];
  } else {
    navLinks = [
      {
        label: "Explore Events",
        href: "/dashboard",
      },
    ];

    // Show only if the user has never submitted a request
    if (!hasOrganizerRequest) {
      navLinks.push({
        label: "Become an Organizer",
        href: "/organizer/request",
      });
    }
  }

  return (
    <nav className="border-b bg-gray-300 shadow-sm">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-6 py-4">

        {/* Logo */}
        <Link
          href={homeHref}
          className="text-2xl font-bold text-blue-700"
        >
          EventSphere
        </Link>

        {/* Navigation Links */}
        <div className="flex flex-wrap items-center gap-5">
          {navLinks.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className="font-semibold text-gray-700 transition hover:text-blue-700"
            >
              {link.label}
            </Link>
          ))}
        </div>

        {/* User Details and Sign Out */}
        <div className="flex items-center gap-4">
          <div className="text-right">
            <p className="font-semibold text-gray-800">
              {session.user.name || "User"}
            </p>

            <p className="text-sm text-gray-600">
              {session.user.email}
            </p>

            <p className="text-xs font-semibold text-blue-700">
              {role}
            </p>
          </div>

          <form
            action={async () => {
              "use server";
              await signOut({ redirectTo: "/login" });
            }}
          >
            <button
              type="submit"
              className="rounded-lg border border-gray-400 px-4 py-2 text-sm font-semibold text-gray-700 transition hover:bg-gray-100"
            >
              Sign Out
            </button>
          </form>
        </div>

      </div>
    </nav>
  );
}
