import type { Metadata } from "next";
import Link from "next/link";
import "katex/dist/katex.min.css";
import "./globals.css";
import { currentUser } from "@/lib/session";
import { signOut } from "@/lib/auth";
import { BUSINESS_NAME, CONTACT_EMAIL } from "@/lib/legal";
import { TEST_MODE } from "@/lib/test-mode";

export const metadata: Metadata = {
  title: `${BUSINESS_NAME} — Regents & AP Tutoring`,
  description: "Find what to work on, practice real Regents questions, and book a 1-on-1 tutor.",
  ...(TEST_MODE ? { robots: { index: false, follow: false } } : {}),
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const user = await currentUser();
  return (
    <html lang="en">
      <body>
        {TEST_MODE && (
          <div className="notice" style={{ borderRadius: 0, margin: 0, textAlign: "center" }}>
            Test site: payments are simulated, and data may be reset at any time.
          </div>
        )}
        <header className="site">
          <Link href="/" className="brand">{BUSINESS_NAME}</Link>
          <nav>
            {user?.role === "STUDENT" && <Link href="/dashboard">My work</Link>}
            {user?.role === "PARENT" && <Link href="/parent">My students</Link>}
            {user?.role === "TUTOR" && <Link href="/tutor">Tutor dashboard</Link>}
            {user?.role === "TUTOR" && <Link href="/tutor/stats">My stats</Link>}
            {user?.role === "ADMIN" && <Link href="/admin">Admin</Link>}
            {user?.role === "ADMIN" && <Link href="/admin/users">Users</Link>}
            {user?.role === "ADMIN" && <Link href="/admin/questions">Questions</Link>}
            {user && <Link href="/account">Account</Link>}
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
        <footer className="site">
          <span>© {new Date().getFullYear()} {BUSINESS_NAME}</span>
          <Link href="/terms">Terms of Service</Link>
          <Link href="/privacy">Privacy Policy</Link>
          <Link href="/refunds">Cancellation &amp; Refunds</Link>
          <a href={`mailto:${CONTACT_EMAIL}`}>Contact</a>
        </footer>
      </body>
    </html>
  );
}
