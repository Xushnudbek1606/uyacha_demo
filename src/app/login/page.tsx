import Link from "next/link";
import { ArrowLeft, Sparkles, Smartphone, Shield } from "lucide-react";
import { LoginFormClient } from "@/components/LoginFormClient";
import { quickDemoSwitchAction } from "@/app/actions";

const DEMO_ACCOUNTS = [
  {
    title: "Direktor / Muassis",
    name: "Dilnoza Karimova",
    phone: "+998901112233",
    desc: "To'liq boshqaruv: moliya, sof foyda, barcha chatlar, video jurnallar va sozlamalar",
    tag: "Xodim",
  },
  {
    title: "Bosh hisobchi",
    name: "Jamshid Toshmatov",
    phone: "+998901112244",
    desc: "To'lovlar, qarzdorlar, oylik ish haqi, kassa, soliq taxmini va Excel eksport",
    tag: "Xodim",
  },
  {
    title: "Tarbiyachi (Yulduzcha guruhi)",
    name: "Malika Rustamova",
    phone: "+998901112255",
    desc: "Faqat o'z guruhi uchun 1-bosishda davomat, ota-onalar chati va video yuklash",
    tag: "Xodim",
  },
  {
    title: "Bosh oshpaz",
    name: "Zulfiya Xolmatova",
    phone: "+998901112266",
    desc: "Haftalik taomnoma muharriri va kunlik ovqat mahsulotlari chiqimi",
    tag: "Xodim",
  },
  {
    title: "Xo'jalik mudiri (Omborchi)",
    name: "Bahodir Sobirov",
    phone: "+998901112277",
    desc: "Faqat oziq-ovqat FIFO kirimi/qoldig'i va guruh jihozlari inventarizatsiyasi",
    tag: "Xodim",
  },
  {
    title: "To'garak rahbari",
    name: "Azizbek Nurmatov",
    phone: "+998901112288",
    desc: "Faqat o'z to'garaklari (Kids English va Shaxmat) a'zolari va davomati",
    tag: "Xodim",
  },
  {
    title: "Ota-ona (2 nafar farzandli)",
    name: "Nargiza Abdullayeva",
    phone: "+998909991122",
    desc: "Amirbek (allergiyali) va Yasmina (10% chegirmali) — bola almashtirgich bilan",
    tag: "Ota-ona Portali",
  },
  {
    title: "Ota-ona (Qarzdorlik namunasi)",
    name: "Sherzod Rahimov",
    phone: "+998909993344",
    desc: "Muhammadali otasi — qizil qarzdorlik kartasi va to'lov tafsilotini ko'rish uchun",
    tag: "Ota-ona Portali",
  },
];

export default function LoginPage() {
  return (
    <div className="min-h-screen bg-brand-bg py-10 px-4">
      <div className="max-w-6xl mx-auto">
        <div className="flex items-center justify-between mb-8">
          <Link
            href="/"
            className="inline-flex items-center gap-2 text-sm font-bold text-brand-primary hover:underline"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Bosh sahifaga qaytish</span>
          </Link>
          <span className="text-xs font-bold px-3 py-1 rounded-full bg-brand-yellow/60 text-brand-text">
            «Quyoshcha» NTM Demo bazasi
          </span>
        </div>

        <div className="grid lg:grid-cols-12 gap-8 items-start">
          {/* Standard Login Form */}
          <div className="lg:col-span-5 bg-white rounded-3xl p-7 sm:p-8 shadow-md border border-brand-primary/15">
            <div className="flex items-center gap-3 mb-6">
              <img src="/logo.svg" alt="Uyacha" className="w-12 h-12 rounded-2xl" />
              <div>
                <h1 className="font-heading text-2xl font-black text-brand-text">
                  Uyacha tizimiga kirish
                </h1>
                <p className="text-xs text-brand-text/65">
                  Xodimlar va Ota-onalar yagona kirish oynasi
                </p>
              </div>
            </div>

            <LoginFormClient />

            <div className="mt-6 pt-5 border-t border-brand-bg text-xs text-brand-text/65 flex items-start gap-2">
              <Shield className="w-4 h-4 text-brand-primary shrink-0 mt-0.5" />
              <span>
                Parollar bcrypt yordamida xeshlanadi. Ota-ona hisoblari bola
                kartochkasidan direktor tomonidan ochiladi.
              </span>
            </div>
          </div>

          {/* 1-Click Demo Role Switcher Cards */}
          <div className="lg:col-span-7 bg-white rounded-3xl p-7 sm:p-8 shadow-md border border-brand-primary/15">
            <div className="flex items-center gap-2 text-brand-orange font-extrabold text-xs uppercase tracking-wider mb-1">
              <Sparkles className="w-4 h-4" />
              <span>Taqdimot uchun tezkor kirish</span>
            </div>
            <h2 className="font-heading text-2xl font-black text-brand-text mb-1">
              1-bosishda istalgan rolga kiring
            </h2>
            <p className="text-sm text-brand-text/70 mb-5">
              Parol terib o&apos;tirmasdan har bir xodim va ota-onaning ruxsatlarini
              tekshirib ko&apos;ring:
            </p>

            <div className="grid sm:grid-cols-2 gap-3">
              {DEMO_ACCOUNTS.map((acc) => {
                const isParent = acc.tag.includes("Ota-ona");
                return (
                  <form key={acc.phone} action={quickDemoSwitchAction}>
                    <input type="hidden" name="phone" value={acc.phone} />
                    <button
                      type="submit"
                      className={`w-full text-left p-4 rounded-2xl border transition hover:shadow-md group ${
                        isParent
                          ? "bg-amber-50/50 border-brand-amber/40 hover:border-brand-orange"
                          : "bg-brand-bg/60 border-brand-primary/15 hover:border-brand-primary"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 mb-1">
                        <span className="font-heading font-extrabold text-sm text-brand-text group-hover:text-brand-primary">
                          {acc.title}
                        </span>
                        <span
                          className={`text-[10px] font-bold px-2 py-0.5 rounded-full flex items-center gap-1 ${
                            isParent
                              ? "bg-brand-orange text-white"
                              : "bg-brand-primary/10 text-brand-primary"
                          }`}
                        >
                          {isParent && <Smartphone className="w-2.5 h-2.5" />}
                          {acc.tag}
                        </span>
                      </div>
                      <div className="text-xs font-semibold text-brand-primary mb-1">
                        {acc.name} • {acc.phone}
                      </div>
                      <p className="text-[11px] text-brand-text/70 leading-snug">
                        {acc.desc}
                      </p>
                    </button>
                  </form>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
