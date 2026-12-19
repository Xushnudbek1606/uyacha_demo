export function formatNumber(amount: number): string {
  const rounded = Math.round(amount || 0);
  const sign = rounded < 0 ? "−" : "";
  const absStr = Math.abs(rounded)
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, " ");
  return `${sign}${absStr}`;
}

export function formatSom(amount: number): string {
  return `${formatNumber(amount)} so'm`;
}

export function formatDateUz(input: string | Date | null | undefined): string {
  if (!input) return "—";
  if (typeof input === "string") {
    // Already DD.MM.YYYY
    if (/^\d{2}\.\d{2}\.\d{4}$/.test(input)) return input;
    // YYYY-MM-DD
    const m = input.match(/^(\d{4})-(\d{2})-(\d{2})/);
    if (m) return `${m[3]}.${m[2]}.${m[1]}`;
  }
  const d = typeof input === "string" ? new Date(input) : input;
  if (Number.isNaN(d.getTime())) return String(input);
  const parts = new Intl.DateTimeFormat("ru-RU", {
    timeZone: "Asia/Tashkent",
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  }).format(d);
  return parts;
}

export function formatDateTimeUz(input: Date | string): string {
  const d = typeof input === "string" ? new Date(input) : input;
  if (Number.isNaN(d.getTime())) return String(input);
  return new Intl.DateTimeFormat("ru-RU", {
    timeZone: "Asia/Tashkent",
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(d);
}

const UZ_MONTHS: Record<string, string> = {
  "01": "Yanvar",
  "02": "Fevral",
  "03": "Mart",
  "04": "Aprel",
  "05": "May",
  "06": "Iyun",
  "07": "Iyul",
  "08": "Avgust",
  "09": "Sentyabr",
  "10": "Oktyabr",
  "11": "Noyabr",
  "12": "Dekabr",
};

export function formatMonthUz(ym: string): string {
  const [year, month] = ym.split("-");
  return `${UZ_MONTHS[month] || month} ${year}`;
}

export const ROLE_LABELS: Record<string, string> = {
  DIRECTOR: "Direktor / Muassis",
  ACCOUNTANT: "Hisobchi",
  STOREKEEPER: "Xo'jalik mudiri",
  COOK: "Oshpaz",
  TEACHER: "Tarbiyachi",
  CLUB_TEACHER: "To'garak rahbari",
  PARENT: "Ota-ona",
};

export const PAYMENT_METHOD_LABELS: Record<string, string> = {
  CASH: "Naqd pul",
  CARD: "Plastik karta (Terminal)",
  BANK: "Bank o'tkazmasi",
  CLICK: "Click",
  PAYME: "Payme",
};

export const ATTENDANCE_LABELS: Record<string, string> = {
  PRESENT: "Keldi",
  LATE: "Kechikdi",
  EXCUSED: "Sababli kelmadi",
  UNEXCUSED: "Sababsiz kelmadi",
};

export const REASON_LABELS: Record<string, string> = {
  ILLNESS: "Kasallik (ma'lumotnoma)",
  FAMILY: "Oilaviy sabab",
  VACATION: "Ta'til / Safar",
  OTHER: "Boshqa sabab",
};

export const ALLERGEN_LABELS: Record<string, string> = {
  milk: "Sut mahsulotlari",
  eggs: "Tuxum",
  nuts: "Yong'oq",
  gluten: "Glyuten (bug'doy)",
  fish: "Baliq",
  other: "Sitrus / Boshqa",
};

export const CONDITION_LABELS: Record<string, string> = {
  NEW: "Yangi",
  GOOD: "Yaxshi",
  WORN: "Eskirgan",
  BROKEN: "Yaroqsiz",
};

export const EXPENSE_CATEGORY_LABELS: Record<string, string> = {
  OTA_ONA_TOLOVI: "Ota-onalar to'lovi",
  TOGARAK_TOLOVI: "To'garak to'lovlari",
  DAVLAT_SUBSIDIYASI: "Davlat subsidiyasi",
  BOSHQA_KIRIM: "Boshqa kirimlar",
  ISH_HAQI: "Ish haqi (Oylik)",
  OZIQ_OVQAT: "Oziq-ovqat xaridi",
  IJARA: "Bino ijarasi",
  KOMMUNAL: "Kommunal to'lovlar (gaz, suv, elektr)",
  TAMIRLASH: "Ta'mirlash ishlari",
  XOJALIK: "Xo'jalik mollari",
  BOSHQA_CHIQIM: "Boshqa xarajatlar",
};
