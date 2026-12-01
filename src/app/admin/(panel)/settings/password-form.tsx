"use client";

import { useActionState } from "react";
import { changePassword } from "./actions";

export function PasswordForm() {
  const [state, action, pending] = useActionState(changePassword, null);
  return (
    <form action={action} className="card grid gap-3 p-6">
      <h2 className="font-display text-lg">Change your password</h2>
      <label><span className="label">Current password</span><input type="password" name="current" required className="field" /></label>
      <label><span className="label">New password</span><input type="password" name="next" required minLength={10} className="field" /></label>
      {state?.error && <p className="text-sm text-red-400">{state.error}</p>}
      {state?.ok && <p className="text-sm text-emerald-400">{state.ok}</p>}
      <button className="btn-gold justify-self-start" disabled={pending}>Update password</button>
    </form>
  );
}
