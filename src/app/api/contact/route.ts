import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { adminEmail, esc, sendMail } from "@/lib/email";

const schema = z.object({
  name: z.string().trim().min(2).max(120),
  email: z.string().trim().email().max(200),
  phone: z.string().trim().max(40).optional(),
  message: z.string().trim().min(5).max(5000),
  locale: z.string().max(5).default("en"),
  website: z.string().max(0).optional(), // honeypot
});

export async function POST(req: Request) {
  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "invalid" }, { status: 400 });
  const { website: _hp, ...data } = parsed.data;
  void _hp;
  await db.contactMessage.create({ data });
  await sendMail({
    to: adminEmail(),
    replyTo: data.email,
    subject: `New message from ${data.name}`,
    html: `<p><b>${esc(data.name)}</b> &lt;${esc(data.email)}&gt; ${esc(data.phone ?? "")}</p><p>${esc(data.message).replace(/\n/g, "<br>")}</p>`,
  });
  return NextResponse.json({ ok: true });
}
