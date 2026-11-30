import { redirect } from "next/navigation";
import { AuthError } from "next-auth";
import { signIn, enabledProviders } from "@/lib/auth";
import { loginCodeRequired, TEST_MODE } from "@/lib/test-mode";

export default async function SignIn({ searchParams }: { searchParams: Promise<{ callbackUrl?: string; error?: string }> }) {
  const { callbackUrl = "/dashboard", error } = await searchParams;
  const safeCallback = callbackUrl.startsWith("/") ? callbackUrl : "/dashboard";
  return (
    <div className="card" style={{ maxWidth: 420, margin: "40px auto" }}>
      <h1>Sign in</h1>
      <p className="small muted">
        We keep only your email address so you can get back to your progress. We don&apos;t
        store your name, photo, or anything else from your account.
      </p>
      <p className="small muted">
        By continuing you agree to our <a href="/terms">Terms</a> and <a href="/privacy">Privacy Policy</a>.
      </p>
      {enabledProviders.filter((p) => p.id !== "dev").map((p) => (
        <form key={p.id} action={async () => { "use server"; await signIn(p.id, { redirectTo: safeCallback }); }}>
          <button type="submit" className="choice">Continue with {p.name}</button>
        </form>
      ))}
      {enabledProviders.some((p) => p.id === "dev") && (
        <form
          action={async (fd: FormData) => {
            "use server";
            try {
              await signIn("dev", { email: fd.get("email"), code: fd.get("code") ?? "", redirectTo: safeCallback });
            } catch (e) {
              if (e instanceof AuthError) redirect(`/signin?error=1&callbackUrl=${encodeURIComponent(safeCallback)}`);
              throw e;
            }
          }}
        >
          <label htmlFor="email">{TEST_MODE ? "Test login" : "Dev login (local only)"}</label>
          <input id="email" name="email" type="email" required placeholder="you@example.com" style={{ width: "100%" }} />
          {loginCodeRequired && (
            <>
              <label htmlFor="code">Access code</label>
              <input id="code" name="code" type="password" required style={{ width: "100%" }} />
            </>
          )}
          {error && <p className="feedback bad small">That email or access code didn&apos;t work.</p>}
          <div style={{ marginTop: 10 }}><button type="submit" className="primary">Sign in</button></div>
        </form>
      )}
      {enabledProviders.length === 0 && <p>No sign-in providers are configured. See README.</p>}
    </div>
  );
}
