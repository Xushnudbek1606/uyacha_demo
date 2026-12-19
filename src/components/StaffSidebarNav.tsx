"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  Baby,
  CalendarCheck2,
  UsersRound,
  Wallet,
  Boxes,
  Sparkles,
  UtensilsCrossed,
  MessageCircle,
  Video,
  Calculator,
  FileBarChart2,
  Settings,
  Inbox,
} from "lucide-react";
import type { StaffModule } from "@/lib/auth";

const NAV_ITEMS: {
  module: StaffModule;
  href: string;
  labelUz: string;
  labelRu: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { module: "dashboard", href: "/app", labelUz: "Boshqaruv paneli", labelRu: "Дашборд", icon: LayoutDashboard },
  { module: "children", href: "/app/children", labelUz: "Bolalar va to'lovlar", labelRu: "Дети и оплаты", icon: Baby },
  { module: "attendance", href: "/app/attendance", labelUz: "Davomat", labelRu: "Посещаемость", icon: CalendarCheck2 },
  { module: "staff", href: "/app/staff", labelUz: "Xodimlar va oylik", labelRu: "Сотрудники и ЗП", icon: UsersRound },
  { module: "finance", href: "/app/finance", labelUz: "Kassa va xarajatlar", labelRu: "Касса и расходы", icon: Wallet },
  { module: "inventory", href: "/app/inventory", labelUz: "Ombor va oshxona", labelRu: "Склад (FIFO)", icon: Boxes },
  { module: "clubs", href: "/app/clubs", labelUz: "To'garaklar", labelRu: "Кружки", icon: Sparkles },
  { module: "menu", href: "/app/menu", labelUz: "Haftalik taomnoma", labelRu: "Меню недели", icon: UtensilsCrossed },
  { module: "chat", href: "/app/chat", labelUz: "Chat va e'lonlar", labelRu: "Чат и объявления", icon: MessageCircle },
  { module: "videos", href: "/app/videos", labelUz: "Videolar va rozilik", labelRu: "Видео и логи", icon: Video },
  { module: "taxes", href: "/app/taxes", labelUz: "Soliq taxmini", labelRu: "Оценка налогов", icon: Calculator },
  { module: "reports", href: "/app/reports", labelUz: "Hisobotlar (Excel)", labelRu: "Отчёты (Excel)", icon: FileBarChart2 },
  { module: "leads", href: "/app/leads", labelUz: "Demo so'rovlari", labelRu: "Заявки с сайта", icon: Inbox },
  { module: "settings", href: "/app/settings", labelUz: "Sozlamalar", labelRu: "Настройки", icon: Settings },
];

export function StaffSidebarNav({
  allowedModules,
  lang = "uz",
}: {
  allowedModules: StaffModule[];
  lang?: "uz" | "ru";
}) {
  const pathname = usePathname();
  const visible = NAV_ITEMS.filter((item) => allowedModules.includes(item.module));

  return (
    <nav className="space-y-1">
      {visible.map((item) => {
        const active =
          item.href === "/app"
            ? pathname === "/app"
            : pathname.startsWith(item.href);
        const Icon = item.icon;
        return (
          <Link
            key={item.href}
            href={item.href}
            className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-semibold transition ${
              active
                ? "bg-brand-primary text-white shadow-sm"
                : "text-brand-text/80 hover:bg-brand-primary/10 hover:text-brand-primary"
            }`}
          >
            <Icon className={`w-4 h-4 shrink-0 ${active ? "text-brand-yellow" : ""}`} />
            <span className="truncate">
              {lang === "ru" ? item.labelRu : item.labelUz}
            </span>
          </Link>
        );
      })}
    </nav>
  );
}
