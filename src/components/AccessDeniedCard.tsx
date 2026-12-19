import Link from "next/link";
import { ShieldAlert } from "lucide-react";
import { ROLE_LABELS } from "@/lib/format";
import { getDefaultRouteForRole } from "@/lib/auth";

export function AccessDeniedCard({ role }: { role: string }) {
  return (
    <div className="max-w-lg mx-auto my-12 bg-white rounded-2xl border border-red-200 p-8 text-center shadow-sm">
      <div className="w-14 h-14 rounded-2xl bg-red-50 text-red-600 flex items-center justify-center mx-auto mb-4">
        <ShieldAlert className="w-7 h-7" />
      </div>
      <h2 className="text-xl font-extrabold text-brand-text mb-2">
        Ushbu bo&apos;limga kirish cheklangan
      </h2>
      <p className="text-sm text-brand-text/75 mb-6">
        Siz hozir <strong>{ROLE_LABELS[role] || role}</strong> sifatida tizimga
        kirgansiz. Uyacha xavfsizlik qoidalariga ko&apos;ra, ish haqlari, moliya
        va boshqa guruh ma&apos;lumotlari server darajasida himoyalangan.
      </p>
      <Link
        href={getDefaultRouteForRole(role)}
        className="inline-flex items-center justify-center px-5 py-2.5 rounded-xl bg-brand-primary text-white font-semibold hover:bg-brand-primaryDark transition"
      >
        O&apos;z ish oynangizga qaytish
      </Link>
    </div>
  );
}
