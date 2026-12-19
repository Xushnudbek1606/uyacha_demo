import Link from "next/link";
import {
  TrendingUp,
  Smartphone,
  ShieldCheck,
  Utensils,
  Users,
  Video,
  Check,
  ArrowRight,
  FileSpreadsheet,
  MessageSquareWarning,
  Wallet,
  PackageCheck,
} from "lucide-react";
import { DemoRoleBar } from "@/components/DemoRoleBar";
import { LeadFormClient } from "@/components/LeadFormClient";
import { getCurrentUser, getCurrentLang } from "@/lib/auth";
import { quickDemoSwitchAction } from "@/app/actions";

export default async function LandingPage() {
  const user = await getCurrentUser();
  const lang = await getCurrentLang();

  return (
    <div className="min-h-screen flex flex-col bg-brand-bg text-brand-text">
      <DemoRoleBar currentRole={user?.role} currentPhone={user?.phone} lang={lang} />

      {/* Header */}
      <header className="sticky top-0 z-30 bg-white/90 backdrop-blur-md border-b border-brand-primary/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-18 py-3.5 flex items-center justify-between gap-4">
          <Link href="/" className="flex items-center gap-3">
            <img src="/logo.svg" alt="Uyacha logo" className="w-10 h-10 rounded-xl shadow-sm" />
            <div>
              <span className="font-heading text-2xl font-black text-brand-primary tracking-tight">
                Uyacha
              </span>
              <span className="hidden sm:block text-[11px] text-brand-text/65 -mt-1">
                Xususiy bog&apos;chalar platformasi
              </span>
            </div>
          </Link>

          <nav className="hidden md:flex items-center gap-7 text-sm font-semibold text-brand-text/80">
            <a href="#muammo" className="hover:text-brand-primary transition">Muammolar</a>
            <a href="#imkoniyatlar" className="hover:text-brand-primary transition">Imkoniyatlar</a>
            <a href="#ombor" className="hover:text-brand-primary transition">Ombor &amp; Menyu</a>
            <a href="#narxlar" className="hover:text-brand-primary transition">Tariflar</a>
            <a href="#faq" className="hover:text-brand-primary transition">Savollar</a>
          </nav>

          <div className="flex items-center gap-2.5">
            <Link
              href="/login"
              className="px-4 py-2.5 rounded-xl border border-brand-primary/25 text-brand-primary font-bold text-sm hover:bg-brand-primary/5 transition"
            >
              Kirish
            </Link>
            <a
              href="#demo"
              className="hidden sm:inline-flex px-4 py-2.5 rounded-xl bg-brand-primary text-white font-bold text-sm hover:bg-brand-primaryDark shadow-sm transition"
            >
              Demo ko&apos;rish
            </a>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="relative overflow-hidden pt-12 pb-20 sm:pt-18 sm:pb-24">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 grid lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-7 space-y-6">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-brand-yellow/40 border border-brand-amber/40 text-brand-primary font-bold text-xs">
              <span>🇺🇿 O&apos;zbekistondagi xususiy bog&apos;chalar (NTM) uchun maxsus</span>
            </div>

            <h1 className="font-heading text-4xl sm:text-5xl lg:text-[54px] font-black text-brand-text leading-[1.12]">
              Bog&apos;changiz pul topyaptimi?{" "}
              <span className="text-brand-primary underline decoration-brand-amber decoration-4 underline-offset-4">
                Endi har kuni bilib turasiz.
              </span>
            </h1>

            <p className="text-lg text-brand-text/80 max-w-2xl leading-relaxed">
              Qog&apos;oz daftarlar, murakkab Excel jadvallar va betartib Telegram
              guruhlar o&apos;rniga yagona tizim. Rahbar uchun aniq moliya va ombor
              hisobi — ota-onalar uchun esa farzandining to&apos;lovi, davomati,
              taomnomasi va himoyalangan videolari bitta mobil portalda.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <form action={quickDemoSwitchAction}>
                <input type="hidden" name="phone" value="+998901112233" />
                <button
                  type="submit"
                  className="px-6 py-4 rounded-2xl bg-brand-primary hover:bg-brand-primaryDark text-white font-extrabold text-base shadow-lg transition inline-flex items-center gap-2"
                >
                  <span>Direktor demosini ochish</span>
                  <ArrowRight className="w-5 h-5" />
                </button>
              </form>

              <form action={quickDemoSwitchAction}>
                <input type="hidden" name="phone" value="+998909991122" />
                <button
                  type="submit"
                  className="px-6 py-4 rounded-2xl bg-white hover:bg-brand-yellow/25 text-brand-primary border-2 border-brand-primary/20 font-extrabold text-base shadow-sm transition inline-flex items-center gap-2"
                >
                  <Smartphone className="w-5 h-5 text-brand-orange" />
                  <span>Ota-ona portalini ko&apos;rish</span>
                </button>
              </form>
            </div>

            <div className="grid grid-cols-3 gap-4 pt-4 border-t border-brand-primary/10 max-w-lg text-xs sm:text-sm">
              <div>
                <div className="font-heading text-2xl font-black text-brand-primary">1 bosishda</div>
                <div className="text-brand-text/70">Telefondan davomat</div>
              </div>
              <div>
                <div className="font-heading text-2xl font-black text-brand-primary">100% FIFO</div>
                <div className="text-brand-text/70">Oshxona tannarxi</div>
              </div>
              <div>
                <div className="font-heading text-2xl font-black text-brand-primary">UZ Qonuniga mos</div>
                <div className="text-brand-text/70">Shaxsiy ma&apos;lumot himoyasi</div>
              </div>
            </div>
          </div>

          {/* Live Financial Snapshot Mockup Card */}
          <div className="lg:col-span-5">
            <div className="bg-white rounded-3xl p-6 sm:p-7 shadow-xl border border-brand-primary/15 space-y-5">
              <div className="flex items-center justify-between border-b border-brand-bg pb-4">
                <div>
                  <span className="text-xs font-bold uppercase tracking-wider text-brand-primary/70">
                    «Quyoshcha» NTM • Dekabr 2026
                  </span>
                  <h3 className="font-heading text-xl font-black text-brand-text">
                    Bugungi moliyaviy holat
                  </h3>
                </div>
                <span className="px-3 py-1 rounded-full bg-emerald-100 text-emerald-800 text-xs font-bold">
                  +Foydada
                </span>
              </div>

              <div className="grid grid-cols-2 gap-3.5">
                <div className="p-4 rounded-2xl bg-brand-primary text-white">
                  <div className="text-xs text-white/75">Sof foyda (soliqdan so&apos;ng)</div>
                  <div className="font-heading text-2xl font-black mt-1 text-brand-yellow">
                    21 840 000 so&apos;m
                  </div>
                </div>
                <div className="p-4 rounded-2xl bg-brand-bg">
                  <div className="text-xs text-brand-text/65">1 bolaga kunlik ovqat</div>
                  <div className="font-heading text-2xl font-black mt-1 text-brand-text">
                    19 450 so&apos;m
                  </div>
                </div>
              </div>

              <div className="space-y-2.5 text-sm">
                <div className="flex items-center justify-between p-3 rounded-xl bg-amber-50 border border-amber-200/70">
                  <span className="font-semibold text-amber-950">Sababli kunlar qayta hisobi</span>
                  <span className="font-bold text-amber-900">Avtomatik</span>
                </div>
                <div className="flex items-center justify-between p-3 rounded-xl bg-emerald-50/70 border border-emerald-200/70">
                  <span className="font-semibold text-emerald-950">Bugungi bolalar davomati</span>
                  <span className="font-bold text-emerald-800">22 / 25 keldi</span>
                </div>
                <div className="flex items-center justify-between p-3 rounded-xl bg-brand-bg">
                  <span className="font-semibold">Ota-ona video suv belgisi</span>
                  <span className="text-xs font-bold px-2.5 py-1 rounded-md bg-brand-primary text-white">
                    Himoyalangan
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 3 Pain Points */}
      <section id="muammo" className="py-16 bg-white border-y border-brand-primary/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="text-center max-w-2xl mx-auto mb-12">
            <h2 className="font-heading text-3xl sm:text-4xl font-black text-brand-text">
              Tanish holatmi? Bog&apos;cha rahbarining 3 ta asosiy og&apos;rig&apos;i
            </h2>
          </div>

          <div className="grid md:grid-cols-3 gap-6">
            <div className="p-7 rounded-3xl bg-brand-bg border border-brand-primary/10">
              <div className="w-12 h-12 rounded-2xl bg-brand-orange/15 text-brand-orange flex items-center justify-center mb-4">
                <FileSpreadsheet className="w-6 h-6" />
              </div>
              <h3 className="font-heading text-xl font-extrabold mb-2">
                1. Daftar va Excel chalkashligi
              </h3>
              <p className="text-sm text-brand-text/75 leading-relaxed">
                Kim qancha to&apos;ladi, kim necha kun sababli qoldi, aka-uka chegirmasi
                va to&apos;garak puli qancha bo&apos;ldi — oy oxirida hisobchi va ota-onalar
                o&apos;rtasida tushunmovchilik kelib chiqadi.
              </p>
            </div>

            <div className="p-7 rounded-3xl bg-brand-bg border border-brand-primary/10">
              <div className="w-12 h-12 rounded-2xl bg-brand-amber/20 text-amber-700 flex items-center justify-center mb-4">
                <MessageSquareWarning className="w-6 h-6" />
              </div>
              <h3 className="font-heading text-xl font-extrabold mb-2">
                2. Telegram guruhlardagi shovqin
              </h3>
              <p className="text-sm text-brand-text/75 leading-relaxed">
                Umumiy guruhda shaxsiy e&apos;tirozlar yoziladi, yuborilgan videolar
                begona kanallarga tarqalib ketadi, tarbiyachi esa dam olish vaqtida ham
                tinimsiz xabarlarga javob berishga majbur bo&apos;ladi.
              </p>
            </div>

            <div className="p-7 rounded-3xl bg-brand-bg border border-brand-primary/10">
              <div className="w-12 h-12 rounded-2xl bg-brand-primary/15 text-brand-primary flex items-center justify-center mb-4">
                <Wallet className="w-6 h-6" />
              </div>
              <h3 className="font-heading text-xl font-extrabold mb-2">
                3. Ko&apos;rinmas xarajat va ombor sızıntisi
              </h3>
              <p className="text-sm text-brand-text/75 leading-relaxed">
                Oshxonaga olingan go&apos;sht, sut va yog&apos; necha kunga yetishi kerak edi?
                Bir bolaga kunlik ovqat necha so&apos;mga tushyapti? Haqiqiy sof foyda
                qancha? Uyacha buni har kuni ko&apos;rsatadi.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Feature Cards */}
      <section id="imkoniyatlar" className="py-18 max-w-7xl mx-auto px-4 sm:px-6">
        <div className="text-center max-w-3xl mx-auto mb-12">
          <span className="text-xs font-bold uppercase tracking-wider text-brand-orange">
            Barchasi yagona ekotizimda
          </span>
          <h2 className="font-heading text-3xl sm:text-4xl font-black mt-1">
            Bog&apos;cha boshqaruvi va Ota-onalar portali
          </h2>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {[
            {
              icon: TrendingUp,
              title: "Aniq hisob-kitob va Qarzdorlar",
              desc: "1 tugma bilan oylik hisob: Tarif − Chegirma − Sababli kunlar + To'garaklar. Qarzdorlarga 1 bosishda o'zbekcha eslatma matni.",
            },
            {
              icon: Smartphone,
              title: "Alohida Ota-onalar Portali (PWA)",
              desc: "Ota-ona faqat o'z farzandlarini ko'radi: balans, kvitansiya (PDF), davomat kalendari, allergiya ogohlantirishi va chat.",
            },
            {
              icon: Users,
              title: "Bir bosishda Davomat va Oylik",
              desc: "Tarbiyachi telefondan davomat oladi. Xodimlar davomati avtomatik ravishda oylik vedomosti (12% JShODS va ijtimoiy soliq) ga ulanadi.",
            },
            {
              icon: Video,
              title: "Himoyalangan Video Lavhalar",
              desc: "Yuklab olish yopiq, ekran ustida ota-onaning ismi va raqami suzib yuradi (watermark), har bir ko'rish vaqti jurnalga yoziladi.",
            },
            {
              icon: Utensils,
              title: "Haftalik Menyu va Allergenlar",
              desc: "4 mahal ovqat taomnomasi. Agar taomda bolaga mumkin bo'lmagan mahsulot (sut, yong'oq, tuxum) bo'lsa, portalda qizil ogohlantirish chiqadi.",
            },
            {
              icon: ShieldCheck,
              title: "Soliq Taxmini va Excel Eksport",
              desc: "Aylanma soliq (4%) yoki QQS+Foyda solig'i bo'yicha oylik taxminiy hisob. Barcha hisobotlarni bir bosishda Excel (.xlsx) ga yuklash.",
            },
          ].map((f) => (
            <div
              key={f.title}
              className="bg-white rounded-3xl p-6 border border-brand-primary/10 shadow-sm hover:shadow-md transition"
            >
              <div className="w-11 h-11 rounded-2xl bg-brand-primary text-brand-yellow flex items-center justify-center mb-4">
                <f.icon className="w-5 h-5" />
              </div>
              <h3 className="font-heading text-lg font-extrabold mb-2">{f.title}</h3>
              <p className="text-sm text-brand-text/75 leading-relaxed">{f.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Inventory Highlight & Roles */}
      <section id="ombor" className="py-16 bg-brand-primary text-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 grid lg:grid-cols-2 gap-10 items-center">
          <div className="space-y-5">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-brand-yellow text-[#17302D] text-xs font-extrabold">
              <PackageCheck className="w-4 h-4" />
              OSHXONA VA OMBOR (FIFO)
            </span>
            <h2 className="font-heading text-3xl sm:text-4xl font-black leading-tight">
              Har bir kilogramm go&apos;sht va har bir bolaning kunlik ovqat tannarxi nazoratda
            </h2>
            <p className="text-white/80 leading-relaxed text-sm sm:text-base">
              Omborga kirim qilingan mahsulot avtomatik kassa xarajatiga tushadi. Oshpaz
              kunlik ovqatga mahsulot chiqarganda tizim FIFO (birinchi kelgan partiya
              birinchi sarflanadi) usulida hisoblab, bugun kelgan bolalar soniga bo&apos;ladi.
            </p>
            <ul className="space-y-2.5 text-sm">
              <li className="flex items-center gap-2.5">
                <Check className="w-5 h-5 text-brand-yellow shrink-0" />
                <span>Minimal qoldiqdan kamayganda va yaroqlilik muddati yaqinlashganda signal</span>
              </li>
              <li className="flex items-center gap-2.5">
                <Check className="w-5 h-5 text-brand-yellow shrink-0" />
                <span>Guruhlardagi ko&apos;rpa-to&apos;shak, karavot va o&apos;yinchoqlar inventarizatsiyasi</span>
              </li>
            </ul>
          </div>

          {/* 7 Roles highlight */}
          <div className="bg-white/10 backdrop-blur-sm rounded-3xl p-6 sm:p-8 border border-white/15">
            <h3 className="font-heading text-2xl font-black text-brand-yellow mb-4">
              7 ta rol — qat&apos;iy server himoyasi
            </h3>
            <div className="grid sm:grid-cols-2 gap-3 text-xs sm:text-sm">
              {[
                ["Direktor / Muassis", "Barcha moliya, chatlar, video loglar va sozlamalar"],
                ["Hisobchi", "To'lovlar, oylik ish haqi, kassa, soliq va Excel hisobotlar"],
                ["Tarbiyachi", "Faqat o'z guruhi davomati, 1:1 chat, e'lon va videolar"],
                ["Oshpaz", "Haftalik menyu, oshxona sarfi va oziq-ovqat qoldig'i"],
                ["Xo'jalik mudiri", "Faqat oziq-ovqat ombori va jihozlar hisobi"],
                ["To'garak rahbari", "Faqat o'z to'garagi guruhlari va davomati"],
                ["Ota-ona", "Faqat o'z farzand(lar)i ma'lumotlari (mobil portal)"],
              ].map(([r, d]) => (
                <div key={r} className="p-3.5 rounded-2xl bg-black/20 border border-white/10">
                  <div className="font-bold text-white">{r}</div>
                  <div className="text-white/70 text-xs mt-0.5">{d}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Pricing Tiers with [NARX] placeholders */}
      <section id="narxlar" className="py-18 max-w-7xl mx-auto px-4 sm:px-6">
        <div className="text-center max-w-2xl mx-auto mb-12">
          <h2 className="font-heading text-3xl sm:text-4xl font-black">
            Bog&apos;changiz hajmiga mos shaffof tariflar
          </h2>
          <p className="text-sm text-brand-text/70 mt-2">
            Barcha ma&apos;lumotlar O&apos;zbekiston hududidagi himoyalangan serverlarda saqlanadi.
          </p>
        </div>

        <div className="grid md:grid-cols-3 gap-6">
          {[
            {
              name: "Oilaviy bog'cha",
              sub: "50 nafargacha tarbiyalanuvchi • 1 ta filial",
              price: "[NARX] so'm / oy",
              popular: false,
              features: [
                "Davomat va avtomatik oylik to'lov hisobi",
                "Kassa va xarajatlar nazorati",
                "Haftalik taomnoma va Ota-onalar portali",
                "1:1 tarbiyachi va ota-ona chati",
              ],
            },
            {
              name: "Xususiy bog'cha",
              sub: "150 nafargacha tarbiyalanuvchi • To'liq paket",
              price: "[NARX] so'm / oy",
              popular: true,
              features: [
                "Oilaviy tarifdagi barcha imkoniyatlar",
                "FIFO oziq-ovqat ombori va kunlik bola tannarxi",
                "Xodimlar oyligi (Payroll), soliq taxmini va Excel",
                "To'garaklar va Himoyalangan suv belgili videolar",
              ],
            },
            {
              name: "Tarmoq",
              sub: "Cheklanmagan filiallar va bolalar",
              price: "[NARX] so'm / oy",
              popular: false,
              features: [
                "Yagona muassis panelida barcha filiallar tahlili",
                "Shaxsiy VPS serverga (Docker/On-Prem) o'rnatish",
                "Maxsus brending va ustuvor texnik yordam",
                "Click / Payme va SMS shlyuz tayyor arxitektura",
              ],
            },
          ].map((tier) => (
            <div
              key={tier.name}
              className={`rounded-3xl p-7 flex flex-col justify-between border ${
                tier.popular
                  ? "bg-white border-2 border-brand-primary shadow-xl relative"
                  : "bg-white border-brand-primary/15 shadow-sm"
              }`}
            >
              {tier.popular && (
                <span className="absolute -top-3.5 right-6 px-3.5 py-1 rounded-full bg-brand-orange text-white text-xs font-extrabold">
                  ENG KO&apos;P TANLANADI
                </span>
              )}
              <div>
                <h3 className="font-heading text-2xl font-black text-brand-text">
                  {tier.name}
                </h3>
                <p className="text-xs text-brand-text/65 mt-1">{tier.sub}</p>
                <div className="my-6 py-4 px-4 rounded-2xl bg-brand-bg font-heading text-2xl font-black text-brand-primary">
                  {tier.price}
                </div>
                <ul className="space-y-3 text-sm">
                  {tier.features.map((feat) => (
                    <li key={feat} className="flex items-start gap-2.5">
                      <Check className="w-4 h-4 text-brand-primary mt-0.5 shrink-0" />
                      <span>{feat}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <a
                href="#demo"
                className={`mt-8 w-full py-3 rounded-xl font-bold text-sm text-center transition ${
                  tier.popular
                    ? "bg-brand-primary text-white hover:bg-brand-primaryDark"
                    : "bg-brand-bg text-brand-primary hover:bg-brand-yellow/35"
                }`}
              >
                Tarif bo&apos;yicha maslahat olish
              </a>
            </div>
          ))}
        </div>
      </section>

      {/* FAQ + Demo Lead Form */}
      <section id="faq" className="py-16 bg-white border-t border-brand-primary/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 grid lg:grid-cols-12 gap-12">
          <div className="lg:col-span-7 space-y-5">
            <h2 className="font-heading text-3xl font-black">
              Ko&apos;p beriladigan savollar
            </h2>
            {[
              {
                q: "Shaxsiy ma'lumotlar qonunchiligiga (O'RQ-547) javob beradimi?",
                a: "Ha. Uyacha to'liq O'zbekiston ichidagi serverga o'rnatishga mo'ljallangan. Bolalar va ota-onalarning shaxsiy ma'lumotlari, hujjatlari hamda videolari xorijiy bulutli xizmatlarga yuborilmaydi.",
              },
              {
                q: "Tarbiyachilar va oshpaz kompyutersiz, oddiy telefonda ishlay oladimi?",
                a: "Albatta! Davomat olish, oshxona mahsulot chiqimi va ota-onalar portali katta tugmalar bilan avvalo mobil telefon ekrani uchun loyihalangan.",
              },
              {
                q: "Ish haqi (oyliklar) boshqa xodimlarga ko'rinib qolmaydimi?",
                a: "Yo'q. Oylik maoshlar va moliya faqat Direktor hamda Hisobchiga ko'rinadi. Har bir so'rov serverda tekshiriladi.",
              },
              {
                q: "Videolarni ota-onalar yuklab olib Telegramga tarqatib yubormaydimi?",
                a: "Videolar to'g'ridan-to'g'ri .mp4 havolasiz uzatiladi, yuklab olish tugmasi o'chirilgan va pleyer ustida ko'rayotgan ota-onaning ismi va telefon raqami suzib yuradi.",
              },
            ].map((item) => (
              <div key={item.q} className="p-5 rounded-2xl bg-brand-bg border border-brand-primary/10">
                <h3 className="font-heading font-extrabold text-base text-brand-text">
                  {item.q}
                </h3>
                <p className="text-sm text-brand-text/75 mt-1.5 leading-relaxed">
                  {item.a}
                </p>
              </div>
            ))}
          </div>

          <div id="demo" className="lg:col-span-5">
            <div className="bg-brand-bg rounded-3xl p-7 sm:p-8 border border-brand-primary/15 shadow-sm">
              <span className="text-xs font-extrabold uppercase tracking-wider text-brand-orange">
                BEPUL TAQDIMOT
              </span>
              <h2 className="font-heading text-2xl sm:text-3xl font-black mt-1 mb-2">
                Bog&apos;changiz uchun demo so&apos;rang
              </h2>
              <p className="text-sm text-brand-text/75 mb-6">
                Kontakt qoldiring — 15 daqiqada bog&apos;changiz misolida tizim qanday
                foyda keltirishini ko&apos;rsatib beramiz.
              </p>
              <LeadFormClient />
            </div>
          </div>
        </div>
      </section>

      <footer className="py-8 bg-[#123833] text-white/75 text-xs">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <img src="/logo.svg" alt="Uyacha" className="w-7 h-7 rounded-lg" />
            <span className="font-heading font-extrabold text-white text-base">
              Uyacha
            </span>
            <span>• Xususiy maktabgacha ta&apos;lim muassasalari tizimi</span>
          </div>
          <div>Toshkent, O&apos;zbekiston • Asia/Tashkent • Barcha huquqlar himoyalangan</div>
        </div>
      </footer>
    </div>
  );
}
