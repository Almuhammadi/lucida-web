import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/admin/auth";
import { cn } from "@/lib/utils";
import { PageTitle } from "@/components/admin/ui";

async function markRead(id: string) {
  "use server";
  await requireAdmin();
  await db.contactMessage.update({ where: { id }, data: { isRead: true } });
  revalidatePath("/admin/messages");
}

export default async function MessagesPage() {
  const messages = await db.contactMessage.findMany({ orderBy: { createdAt: "desc" }, take: 200 });
  return (
    <>
      <PageTitle title="Messages" />
      <div className="grid gap-3">
        {messages.map((m) => (
          <div key={m.id} className={cn("card p-5", !m.isRead && "border-gold/50")}>
            <div className="flex flex-wrap items-center justify-between gap-3 text-sm">
              <p><span className="font-medium">{m.name}</span> · <a href={`mailto:${m.email}`} className="text-gold">{m.email}</a> {m.phone && <span dir="ltr">· {m.phone}</span>}</p>
              <p className="text-muted">{m.createdAt.toLocaleString("en-GB", { timeZone: "Africa/Cairo" })} · {m.locale.toUpperCase()}</p>
            </div>
            <p className="mt-3 whitespace-pre-wrap text-sm text-ivory/85">{m.message}</p>
            {!m.isRead && <form action={markRead.bind(null, m.id)} className="mt-3"><button className="text-xs text-gold">Mark as read</button></form>}
          </div>
        ))}
        {!messages.length && <p className="text-muted">No messages yet.</p>}
      </div>
    </>
  );
}
