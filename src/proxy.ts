
import { auth } from "@/auth";
import { NextResponse } from "next/server";

export default auth((req) => {
  const user = req.auth?.user;
  const pathname = req.nextUrl.pathname;

  // Not logged in
  if (!user) {
    return NextResponse.redirect(
      new URL("/login", req.url)
    );
  }

  // Organizer request: USER can access
  if (pathname === "/organizer/request") {
    if (user.role === "USER") {
      return NextResponse.next();
    }

    if (user.role === "ORGANIZER") {
      return NextResponse.redirect(
        new URL("/organizer/dashboard", req.url)
      );
    }

    return NextResponse.redirect(
      new URL("/admin/events", req.url)
    );
  }

  // All other /organizer routes require ORGANIZER
  if (user.role !== "ORGANIZER") {
    return NextResponse.redirect(
      new URL("/dashboard", req.url)
    );
  }

  return NextResponse.next();
});

export const config = {
  matcher: ["/organizer/:path*"],
};
