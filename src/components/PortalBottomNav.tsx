"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Home,
  CreditCard,
  CalendarDays,
  Utensils,
  Sparkles,
  MessageCircle,
  Video,
} from "lucide-react";

const TABS = [
  { href: "/portal", label: "Asosiy", icon: Home },
  { href: "/portal/payments", label: "To'lov", icon: CreditCard },
  { href: "/portal/attendance", label: "Davomat", icon: CalendarDays },
  { href: "/portal/menu", label: "Menyu", icon: Utensils },
  { href: "/portal/clubs", label: "To'garak", icon: Sparkles },
  { href: "/portal/chat", label: "Chat", icon: MessageCircle },
  { href: "/portal/videos", label: "Video", icon: Video },
];

export function PortalBottomNav() {
  const pathname = usePathname();

  return (
    <nav className="no-print sticky bottom-0 z-30 bg-white border-t border-brand-primary/15 px-1.5 py-1.5">
      <div className="grid grid-cols-7 gap-0.5 max-w-xl mx-auto">
        {TABS.map((tab) => {
          const active =
            tab.href === "/portal"
              ? pathname === "/portal"
              : pathname.startsWith(tab.href);
          const Icon = tab.icon;
          return (
            <Link
              key={tab.href}
              href={tab.href}
              className={`flex flex-col items-center justify-center py-1.5 px-1 rounded-xl text-[10px] sm:text-[11px] font-bold transition ${
                active
                  ? "bg-brand-primary text-white shadow-sm"
                  : "text-brand-text/70 hover:bg-brand-bg"
              }`}
            >
              <Icon
                className={`w-4 h-4 mb-0.5 ${
                  active ? "text-brand-yellow" : "text-brand-primary"
                }`}
              />
              <span className="truncate max-w-full">{tab.label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
