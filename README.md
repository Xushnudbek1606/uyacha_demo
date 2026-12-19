# Uyacha — Xususiy bog'chalar (NTM) boshqaruvi va Ota-onalar portali (Demo MVP)

**Uyacha** — O'zbekistondagi xususiy maktabgacha ta'lim muassasalari (`bog'cha`) uchun moliyaviy hisob-kitob, davomat, FIFO oshxona ombori, oylik ish haqi va mobil ota-onalar portali.

- **Rahbarlarga asosiy va'da:** *"Bog'changiz pul topyaptimi? Endi har kuni bilib turasiz."*
- **Ota-onalarga asosiy va'da:** *"Farzandingiz haqida barchasi — to'lovlar, davomat, menyu, to'garaklar, xabarlar va videolar — bir joyda."*

---

## Tezkor ishga tushirish (Docker'siz, 1 buyruqda)

Loyiha **Next.js (App Router) + TypeScript + Tailwind CSS + Prisma + SQLite** asosida qurilgan bo'lib, qo'shimcha server yoki Docker o'rnatmasdan ishlaydi:

```bash
npm install
npm run setup   # Prisma SQLite bazani yaratadi va "Quyoshcha" demo ma'lumotlarini yuklaydi
npm run dev     # http://localhost:3000 da ochiladi
```

---

## «Quyoshcha» Demo Bog'chasi Akkauntlari

Taqdimot vaqtida ekranning yuqori qismidagi **DEMO REJIMI** panelidan **1-bosishda** istalgan rolga o'tishingiz yoki `/login` sahifasida quyidagi ma'lumotlar bilan kirishingiz mumkin (barcha demo parollar: `demo1234`):

| Rol | F.I.Sh | Telefon (Login) | Parol | Ko'rinadigan bo'limlar |
|---|---|---|---|---|
| **Direktor / Muassis** | Dilnoza Karimova | `+998901112233` | `demo1234` | Barcha bo'limlar, sof foyda, barcha chatlar, video ko'rishlar jurnali, sozlamalar |
| **Hisobchi** | Jamshid Toshmatov | `+998901112244` | `demo1234` | To'lovlar, qarzdorlar, oylik ish haqi, kassa, soliq taxmini, Excel hisobotlar |
| **Tarbiyachi** | Malika Rustamova | `+998901112255` | `demo1234` | Faqat *Yulduzcha* guruhi davomati, 1:1 chat, e'lonlar va videolar |
| **Oshpaz** | Zulfiya Xolmatova | `+998901112266` | `demo1234` | Haftalik taomnoma muharriri, oziq-ovqat qoldig'i va kunlik oshxona chiqimi |
| **Xo'jalik mudiri** | Bahodir Sobirov | `+998901112277` | `demo1234` | Oziq-ovqat ombori (FIFO kirim/chiqim) va guruh jihozlari inventarizatsiyasi |
| **To'garak rahbari** | Azizbek Nurmatov | `+998901112288` | `demo1234` | Faqat o'z to'garaklari (*Kids English*, *Shaxmat*) a'zolari |
| **Ota-ona (2 farzandli)** | Nargiza Abdullayeva | `+998909991122` | `demo1234` | Mobil Ota-onalar portali: *Amirbek* (sut/yong'oq allergiyasi) va *Yasmina* (10% aka-uka chegirmasi) |
| **Ota-ona (Qarzdorlik)** | Sherzod Rahimov | `+998909993344` | `demo1234` | Mobil Ota-onalar portali: qizil qarzdorlik balansi va PDF kvitansiya |

---

## Himoyalangan Video Oqim Haqida Muhim Eslatma (Section 5.8)

Brauzerda ishlovchi veb-ilova operatsion tizim darajasidagi ekran yozib olishni (screen recording) yoki ekranni boshqa telefon kamerasiga tasvirga olishni 100% to'sib qo'ya olmaydi (keyingi bosqichda mobil ilovalarda Android `FLAG_SECURE` qo'shiladi). Ushbu veb-MVPda videolarni saqlab olish va tarqatishni qiyinlashtirish hamda manbasini aniqlash uchun:
1. To'g'ridan-to'g'ri `.mp4` fayl havolasi berilmaydi va yuklab olish tugmasi hamda kontekst menyusi o'chirilgan;
2. Pleyer ustida tomosha qilayotgan ota-onaning **ismi, telefon raqami va sana** suzib yuruvchi suv belgisi (*floating watermark*) sifatida aks etadi;
3. Har bir ko'rish vaqti va davomiyligi direktor uchun **Video ko'rishlar jurnali**ga yoziladi;
4. Har bir bola uchun ota-ona portalidan tasdiqlanadigan va istalgan payt bekor qilinadigan **Video rozilik (Consent)** mexanizmi mavjud.
