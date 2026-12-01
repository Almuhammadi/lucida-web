import "server-only";

type Mail = { to: string; subject: string; html: string; replyTo?: string };

/** Sends through Resend when RESEND_API_KEY is set; otherwise logs (useful in development). */
export async function sendMail({ to, subject, html, replyTo }: Mail) {
  const key = process.env.RESEND_API_KEY;
  const from = process.env.EMAIL_FROM ?? "Lucida <no-reply@lucidatravelegypt.com>";
  if (!key) {
    console.info(`[email] (not sent, RESEND_API_KEY missing) to=${to} subject=${subject}`);
    return { ok: false as const, skipped: true };
  }
  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({ from, to, subject, html, reply_to: replyTo }),
    });
    if (!res.ok) console.error("[email] failed", res.status, await res.text());
    return { ok: res.ok };
  } catch (e) {
    console.error("[email] error", e);
    return { ok: false as const };
  }
}

export const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

export function adminEmail() {
  return process.env.ADMIN_NOTIFY_EMAIL || "info@lucidatravelegypt.com";
}
