import type { Metadata } from "next";
import { Nunito, Inter } from "next/font/google";
import "./globals.css";

const nunito = Nunito({
  subsets: ["latin", "cyrillic"],
  weight: ["700", "800", "900"],
  variable: "--font-nunito",
});

const inter = Inter({
  subsets: ["latin", "cyrillic"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-inter",
});

export const metadata: Metadata = {
  title: "Uyacha — Xususiy bog'cha boshqaruvi va ota-onalar portali",
  description:
    "Bog'changiz pul topyaptimi? Endi har kuni bilib turasiz. Davomat, to'lovlar, ombor, oylik va ota-onalar portali bir joyda.",
  manifest: "/manifest.json",
  icons: {
    icon: "/logo.svg",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="uz" className={`${nunito.variable} ${inter.variable}`}>
      <body className="font-sans antialiased bg-brand-bg text-brand-text min-h-screen">
        {children}
      </body>
    </html>
  );
}
