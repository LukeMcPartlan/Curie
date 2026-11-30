import type { Metadata } from "next";
import Link from "next/link";
import "katex/dist/katex.min.css";
import "./globals.css";
import { currentUser } from "@/lib/session";
import { signOut } from "@/lib/auth";

export const metadata: Metadata = {
  title: "Regents & AP Tutoring",
  description: "Find what to work on, practice real Regents questions, and book a 1-on-1 tutor.",
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const user = await currentUser();
  return (
    <html lang="en">
      <body>
        <header className="site">
          <Link href="/" className="brand">Regents &amp; AP Tutoring</Link>
          <nav>
            {user && <Link href="/dashboard">My work</Link>}
            {user && (user.role === "TUTOR" || user.role === "ADMIN") && <Link href="/tutor">Tutor</Link>}
            {user?.role === "ADMIN" && <Link href="/admin">Admin</Link>}
            {user ? (
              <form action={async () => { "use server"; await signOut({ redirectTo: "/" }); }}>
                <button className="small" type="submit">Sign out</button>
              </form>
            ) : (
              <Link href="/signin" className="btn primary">Sign in</Link>
            )}
          </nav>
        </header>
        <main>{children}</main>
      </body>
    </html>
  );
}
