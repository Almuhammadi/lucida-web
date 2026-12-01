"use client";

import { useActionState } from "react";
import { createOwner } from "./actions";

export function SetupForm() {
  const [state, action, pending] = useActionState(createOwner, null);
  return (
    <form action={action} className="card w-full max-w-sm p-8">
      <p className="eyebrow">Lucida</p>
      <h1 className="mt-3 font-display text-3xl">Create the admin account</h1>
      <p className="mt-2 text-sm text-muted">This page works only once, before any admin exists.</p>
      <label className="mt-6 block"><span className="label">Name</span><input name="name" className="field" /></label>
      <label className="mt-4 block"><span className="label">Email</span><input name="email" type="email" required className="field" /></label>
      <label className="mt-4 block"><span className="label">Password (10+ characters)</span><input name="password" type="password" required minLength={10} className="field" /></label>
      {state?.error && <p className="mt-4 text-sm text-red-400">{state.error}</p>}
      <button className="btn-gold mt-6 w-full justify-center" disabled={pending}>{pending ? "Creating…" : "Create account"}</button>
    </form>
  );
}
