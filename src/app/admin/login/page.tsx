"use client";

import { useActionState } from "react";
import { login } from "./actions";

export default function LoginPage() {
  const [state, action, pending] = useActionState(login, null);
  return (
    <main className="grid min-h-screen place-items-center p-6">
      <form action={action} className="card w-full max-w-sm p-8">
        <p className="eyebrow">Lucida</p>
        <h1 className="mt-3 font-display text-3xl">Admin sign in</h1>
        <label className="mt-6 block"><span className="label">Email</span><input name="email" type="email" required className="field" /></label>
        <label className="mt-4 block"><span className="label">Password</span><input name="password" type="password" required className="field" /></label>
        {state?.error && <p className="mt-4 text-sm text-red-400">{state.error}</p>}
        <button className="btn-gold mt-6 w-full justify-center" disabled={pending}>{pending ? "Signing in…" : "Sign in"}</button>
      </form>
    </main>
  );
}
