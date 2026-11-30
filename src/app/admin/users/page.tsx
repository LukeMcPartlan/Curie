import Link from "next/link";
import { Prisma, Role } from "@prisma/client";
import { db } from "@/lib/db";
import { requireRole } from "@/lib/session";
import { LocalTime } from "@/components/LocalTime";

export const dynamic = "force-dynamic";
const PAGE = 50;
const ROLES: Role[] = ["STUDENT", "PARENT", "TUTOR", "ADMIN"];

export default async function UsersPage({ searchParams }: { searchParams: Promise<{ q?: string; role?: string; page?: string }> }) {
  await requireRole("ADMIN");
  const sp = await searchParams;
  const role = ROLES.find((r) => r === sp.role);
  const page = Math.max(1, Number(sp.page ?? 1));
  const where: Prisma.UserWhereInput = {
    deletedAt: null,
    ...(role ? { role } : {}),
    ...(sp.q ? { email: { contains: sp.q.trim(), mode: "insensitive" } } : {}),
  };
  const [total, users, counts] = await Promise.all([
    db.user.count({ where }),
    db.user.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * PAGE,
      take: PAGE,
      include: {
        tutorProfile: { select: { status: true, displayName: true, aggregateRating: true } },
        consents: { orderBy: { createdAt: "desc" }, take: 1, select: { ageBracket: true, parentVerifiedAt: true } },
        _count: { select: { practiceAttempts: true, bookingsAsStudent: true, childLinks: true, parentLinks: true } },
      },
    }),
    db.user.groupBy({ by: ["role"], where: { deletedAt: null }, _count: true }),
  ]);
  const countFor = (r: Role) => counts.find((c) => c.role === r)?._count ?? 0;
  const href = (o: Record<string, string | undefined>) =>
    "/admin/users?" + new URLSearchParams(Object.entries({ q: sp.q, role, ...o }).filter(([, v]) => v) as [string, string][]);

  return (
    <>
      <div className="small"><Link href="/admin">← Admin</Link></div>
      <h1>Users</h1>
      <div className="row" style={{ marginBottom: 12 }}>
        <Link className={`btn small ${!role ? "primary" : ""}`} href={href({ role: undefined, page: undefined })}>All ({counts.reduce((n, c) => n + c._count, 0)})</Link>
        {ROLES.map((r) => (
          <Link key={r} className={`btn small ${role === r ? "primary" : ""}`} href={href({ role: r, page: undefined })}>
            {r.charAt(0) + r.slice(1).toLowerCase()}s ({countFor(r)})
          </Link>
        ))}
      </div>
      <form className="row card" action="/admin/users">
        {role && <input type="hidden" name="role" value={role} />}
        <input name="q" defaultValue={sp.q} placeholder="Search by email" aria-label="Search by email" style={{ flex: 1, minWidth: 200 }} />
        <button>Search</button>
      </form>

      <div style={{ overflowX: "auto" }}>
        <table>
          <thead><tr><th>Email</th><th>Type</th><th>Details</th><th>Joined</th></tr></thead>
          <tbody>
            {users.map((u) => {
              const c = u.consents[0];
              return (
                <tr key={u.id}>
                  <td><Link href={`/admin/users/${u.id}`}>{u.email}</Link></td>
                  <td><span className="badge">{u.role.toLowerCase()}</span></td>
                  <td className="small muted">
                    {u.role === "STUDENT" && <>
                      {c ? (c.ageBracket === "ADULT" ? "18+" : c.ageBracket === "TEEN" ? "13–17" : "under 13") : "not onboarded"}
                      {c?.ageBracket === "UNDER_13" && !c.parentVerifiedAt && <span className="badge warn" style={{ marginLeft: 6 }}>awaiting parent</span>}
                      {` · ${u._count.practiceAttempts} practice answers · ${u._count.bookingsAsStudent} sessions`}
                      {u._count.parentLinks > 0 && ` · ${u._count.parentLinks} parent link${u._count.parentLinks > 1 ? "s" : ""}`}
                    </>}
                    {u.role === "PARENT" && `${u._count.childLinks} linked student${u._count.childLinks === 1 ? "" : "s"}`}
                    {u.tutorProfile && `${u.tutorProfile.displayName} · ${u.tutorProfile.status.toLowerCase()} · ★ ${u.tutorProfile.aggregateRating.toFixed(2)}`}
                  </td>
                  <td className="small"><LocalTime iso={u.createdAt.toISOString()} style="short" /></td>
                </tr>
              );
            })}
            {users.length === 0 && <tr><td colSpan={4} className="muted">No users match.</td></tr>}
          </tbody>
        </table>
      </div>
      <div className="row" style={{ marginTop: 12 }}>
        <span className="small muted" style={{ marginRight: "auto" }}>{total} user{total === 1 ? "" : "s"}</span>
        {page > 1 && <Link className="btn" href={href({ page: String(page - 1) })}>← Previous</Link>}
        {page * PAGE < total && <Link className="btn" href={href({ page: String(page + 1) })}>Next →</Link>}
      </div>
    </>
  );
}
