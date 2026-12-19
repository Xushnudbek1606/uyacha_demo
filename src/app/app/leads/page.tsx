import { prisma } from "@/lib/db";
import { requireStaffUser } from "@/lib/auth";
import { AccessDeniedCard } from "@/components/AccessDeniedCard";
import { formatDateTimeUz } from "@/lib/format";
import { Inbox, Phone, Building } from "lucide-react";

export default async function LeadsPage() {
  const { user, allowed } = await requireStaffUser("leads");
  if (!allowed) return <AccessDeniedCard role={user.role} />;

  const leads = await prisma.lead.findMany({
    orderBy: { createdAt: "desc" },
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-heading text-2xl sm:text-3xl font-black text-brand-text">
          Landing sahifadan kelgan demo so&apos;rovlari (Leads)
        </h1>
        <p className="text-sm text-brand-text/70 mt-1">
          Bosh sahifadagi &laquo;Bepul demo so&apos;rash&raquo; formasi orqali qoldirilgan barcha murojaatlar shu yerga tushadi.
        </p>
      </div>

      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {leads.map((lead) => (
          <div
            key={lead.id}
            className="bg-white rounded-2xl p-5 border border-brand-primary/15 shadow-sm space-y-3"
          >
            <div className="flex items-center justify-between">
              <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-brand-yellow/50 text-brand-text">
                {lead.status}
              </span>
              <span className="text-xs text-brand-text/55">
                {formatDateTimeUz(lead.createdAt)}
              </span>
            </div>
            <div className="font-heading font-extrabold text-lg text-brand-text">
              {lead.name}
            </div>
            <div className="text-sm text-brand-primary font-semibold flex items-center gap-2">
              <Building className="w-4 h-4 shrink-0" />
              <span>{lead.kindergartenName}</span>
            </div>
            <div className="text-sm font-mono flex items-center gap-2">
              <Phone className="w-4 h-4 text-brand-orange shrink-0" />
              <span>{lead.phone}</span>
            </div>
            {lead.note && (
              <p className="text-xs text-brand-text/70 bg-brand-bg p-3 rounded-xl">
                {lead.note}
              </p>
            )}
          </div>
        ))}

        {leads.length === 0 && (
          <div className="col-span-full bg-white rounded-2xl p-10 text-center text-brand-text/60">
            <Inbox className="w-10 h-10 mx-auto mb-2 opacity-40" />
            Hozircha so&apos;rovlar yo&apos;q.
          </div>
        )}
      </div>
    </div>
  );
}
