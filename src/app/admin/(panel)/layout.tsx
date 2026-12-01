import Link from "next/link";
import { CalendarCheck, Car, Coins, LayoutDashboard, LogOut, Mail, MapPin, Settings, ExternalLink } from "lucide-react";
import { requireAdmin } from "@/lib/admin/auth";
import { logout } from "../login/actions";

const NAV = [
  { href: "/admin", label: "Dashboard", Icon: LayoutDashboard },
  { href: "/admin/bookings", label: "Bookings", Icon: CalendarCheck },
  { href: "/admin/prices", label: "Prices", Icon: Coins },
  { href: "/admin/locations", label: "Locations", Icon: MapPin },
  { href: "/admin/vehicles", label: "Vehicles", Icon: Car },
  { href: "/admin/messages", label: "Messages", Icon: Mail },
  { href: "/admin/settings", label: "Settings", Icon: Settings },
];

export default async function PanelLayout({ children }: { children: React.ReactNode }) {
  const admin = await requireAdmin();
  return (
    <div className="min-h-screen lg:grid lg:grid-cols-[240px_1fr]">
      <aside className="border-b border-line bg-ink-2 p-4 lg:sticky lg:top-0 lg:h-screen lg:border-b-0 lg:border-e">
        <p className="px-3 font-display text-2xl text-gold-gradient">Lucida</p>
        <p className="px-3 text-xs text-muted">{admin.email}</p>
        <nav className="mt-6 flex gap-1 overflow-x-auto lg:flex-col">
          {NAV.map(({ href, label, Icon }) => (
            <Link key={href} href={href} className="flex shrink-0 items-center gap-3 rounded-xl px-3 py-2 text-sm text-ivory/80 hover:bg-ivory/5 hover:text-ivory">
              <Icon size={16} className="text-gold" />{label}
            </Link>
          ))}
          <a href="/en" target="_blank" className="flex shrink-0 items-center gap-3 rounded-xl px-3 py-2 text-sm text-ivory/60 hover:text-ivory"><ExternalLink size={16} />View site</a>
          <form action={logout}>
            <button className="flex items-center gap-3 rounded-xl px-3 py-2 text-sm text-ivory/60 hover:text-ivory"><LogOut size={16} />Sign out</button>
          </form>
        </nav>
      </aside>
      <main className="p-5 lg:p-10">{children}</main>
    </div>
  );
}
