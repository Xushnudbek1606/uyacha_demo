import Link from "next/link";
import { quickDemoSwitchAction, toggleLangAction } from "@/app/actions";

const DEMO_ROLES = [
  { role: "DIRECTOR", phone: "+998901112233", label: "Direktor", badge: "Barcha huquqlar" },
  { role: "ACCOUNTANT", phone: "+998901112244", label: "Hisobchi", badge: "Moliya va oylik" },
  { role: "TEACHER", phone: "+998901112255", label: "Tarbiyachi", badge: "Yulduzcha guruhi" },
  { role: "COOK", phone: "+998901112266", label: "Oshpaz", badge: "Menyu va sarf" },
  { role: "STOREKEEPER", phone: "+998901112277", label: "Xo'jalik mudiri", badge: "Faqat ombor" },
  { role: "CLUB_TEACHER", phone: "+998901112288", label: "To'garak", badge: "To'garak davomati" },
  { role: "PARENT", phone: "+998909991122", label: "Ota-ona Portali", badge: "2 nafar farzand" },
];

export function DemoRoleBar({
  currentRole,
  currentPhone,
  lang = "uz",
}: {
  currentRole?: string;
  currentPhone?: string;
  lang?: "uz" | "ru";
}) {
  return (
    <div className="no-print bg-[#123833] text-white border-b border-white/10 px-3 py-2 text-xs">
      <div className="max-w-[1440px] mx-auto flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-brand-amber text-[#17302D] font-bold tracking-wide">
            <span className="w-2 h-2 rounded-full bg-[#17302D] animate-pulse" />
            DEMO REJIMI
          </span>
          <span className="hidden xl:inline text-white/75">
            1-bosishda rol almashtiring:
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {DEMO_ROLES.map((item) => {
            const isActive =
              currentPhone === item.phone ||
              (!currentPhone && currentRole === item.role);
            return (
              <form key={item.phone} action={quickDemoSwitchAction}>
                <input type="hidden" name="phone" value={item.phone} />
                <input type="hidden" name="role" value={item.role} />
                <button
                  type="submit"
                  title={`${item.label} (${item.badge})`}
                  className={`px-2.5 py-1 rounded-lg font-semibold transition flex items-center gap-1.5 ${
                    isActive
                      ? "bg-brand-yellow text-[#17302D] shadow-sm"
                      : "bg-white/10 text-white/90 hover:bg-white/20"
                  }`}
                >
                  <span>{item.label}</span>
                  {item.role === "PARENT" && (
                    <span className="text-[10px] px-1.5 py-0.2 rounded bg-brand-orange text-white">
                      Mobil
                    </span>
                  )}
                </button>
              </form>
            );
          })}

          <div className="h-4 w-px bg-white/20 mx-1 hidden sm:block" />

          <Link
            href="/"
            className="px-2.5 py-1 rounded-lg bg-white/10 hover:bg-white/20 text-white/90 font-medium transition"
          >
            Landing
          </Link>

          <form action={toggleLangAction} className="inline-flex rounded-lg overflow-hidden border border-white/20">
            <button
              type="submit"
              name="lang"
              value="uz"
              className={`px-2 py-0.5 font-bold ${
                lang === "uz" ? "bg-white text-[#123833]" : "text-white/75 hover:bg-white/10"
              }`}
            >
              O&apos;Z
            </button>
            <button
              type="submit"
              name="lang"
              value="ru"
              className={`px-2 py-0.5 font-bold ${
                lang === "ru" ? "bg-white text-[#123833]" : "text-white/75 hover:bg-white/10"
              }`}
            >
              RU
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
