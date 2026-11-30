"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";

const TABS = [
  { href: "/admin", label: "Overview" },
  { href: "/admin/users", label: "Users" },
  { href: "/admin/tutors", label: "Tutors" },
  { href: "/admin/sessions", label: "Sessions" },
  { href: "/admin/recordings", label: "Recordings" },
  { href: "/admin/questions", label: "Questions" },
  { href: "/admin/maintenance", label: "Maintenance" },
];

export function AdminNav({ badges }: { badges: Record<string, number> }) {
  const path = usePathname();
  return (
    <nav className="admin-tabs" aria-label="Admin sections">
      {TABS.map((t) => {
        const active = t.href === "/admin" ? path === "/admin" : path.startsWith(t.href);
        const n = badges[t.href] ?? 0;
        return (
          <Link key={t.href} href={t.href} className={active ? "active" : ""} aria-current={active ? "page" : undefined}>
            {t.label}{n > 0 && <span className="count" aria-label={`${n} need attention`}>{n}</span>}
          </Link>
        );
      })}
    </nav>
  );
}
