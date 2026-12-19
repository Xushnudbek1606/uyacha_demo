"use client";

import { useActionState } from "react";
import { submitLeadAction } from "@/app/actions";
import { CheckCircle2, Send } from "lucide-react";

export function LeadFormClient() {
  const [state, formAction, pending] = useActionState(submitLeadAction, null);

  if (state?.success) {
    return (
      <div className="rounded-2xl bg-emerald-50 border border-emerald-200 p-8 text-center">
        <CheckCircle2 className="w-12 h-12 text-emerald-600 mx-auto mb-3" />
        <h3 className="text-xl font-extrabold text-brand-text mb-2">
          So&apos;rovingiz qabul qilindi!
        </h3>
        <p className="text-sm text-brand-text/75">
          Mutaxassisimiz tez orada siz bilan bog&apos;lanib, bog&apos;changiz uchun
          shaxsiy taqdimot o&apos;tkazib beradi. (So&apos;rov Direktor panelidagi
          &laquo;Demo so&apos;rovlari&raquo; bo&apos;limiga tushdi).
        </p>
      </div>
    );
  }

  return (
    <form action={formAction} className="space-y-4">
      {state?.error && (
        <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm font-medium">
          {state.error}
        </div>
      )}
      <div>
        <label className="block text-sm font-semibold text-brand-text mb-1">
          Ism-sharifingiz *
        </label>
        <input
          name="name"
          required
          placeholder="Masalan: Sardor Rahmonov"
          className="w-full px-4 py-3 rounded-xl border border-brand-primary/20 bg-brand-bg/50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-brand-primary"
        />
      </div>
      <div>
        <label className="block text-sm font-semibold text-brand-text mb-1">
          Bog&apos;changiz nomi va shahri *
        </label>
        <input
          name="kindergartenName"
          required
          placeholder="Masalan: Bolajon NTM (Toshkent)"
          className="w-full px-4 py-3 rounded-xl border border-brand-primary/20 bg-brand-bg/50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-brand-primary"
        />
      </div>
      <div>
        <label className="block text-sm font-semibold text-brand-text mb-1">
          Telefon raqamingiz *
        </label>
        <input
          name="phone"
          required
          defaultValue="+998 "
          placeholder="+998 90 123 45 67"
          className="w-full px-4 py-3 rounded-xl border border-brand-primary/20 bg-brand-bg/50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-brand-primary"
        />
      </div>
      <div>
        <label className="block text-sm font-semibold text-brand-text mb-1">
          Bolalar soni yoki izoh (ixtiyoriy)
        </label>
        <input
          name="note"
          placeholder="Masalan: 85 nafar bola, 4 ta guruh"
          className="w-full px-4 py-3 rounded-xl border border-brand-primary/20 bg-brand-bg/50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-brand-primary"
        />
      </div>
      <button
        type="submit"
        disabled={pending}
        className="w-full py-3.5 px-6 rounded-xl bg-brand-orange hover:bg-[#d6732c] text-white font-bold text-base shadow-md transition flex items-center justify-center gap-2 disabled:opacity-60"
      >
        <Send className="w-4 h-4" />
        <span>{pending ? "Yuborilmoqda..." : "Bepul demo so'rash"}</span>
      </button>
    </form>
  );
}
