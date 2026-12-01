import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { SetupForm } from "./setup-form";

export default async function SetupPage() {
  if ((await db.adminUser.count()) > 0) redirect("/admin/login");
  return (
    <main className="grid min-h-screen place-items-center p-6">
      <SetupForm />
    </main>
  );
}
