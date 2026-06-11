import type { Metadata } from "next";
import localFont from "next/font/local";
import { Toaster } from "sonner";
import { getI18n } from "@/lib/i18n/server";
import { I18nProvider } from "@/lib/i18n/client";
import "./globals.css";

const poppins = localFont({
  src: [
    { path: "./fonts/poppins-latin-400-normal.woff2", weight: "400", style: "normal" },
    { path: "./fonts/poppins-latin-500-normal.woff2", weight: "500", style: "normal" },
    { path: "./fonts/poppins-latin-600-normal.woff2", weight: "600", style: "normal" },
    { path: "./fonts/poppins-latin-700-normal.woff2", weight: "700", style: "normal" },
  ],
  variable: "--font-poppins",
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "Almazz LMS",
    template: "%s · Almazz LMS",
  },
  description:
    "Almazz English Academy — a clear system for your IELTS result. Lessons, homework, writing feedback and speaking practice in one place.",
};

export default async function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  const { locale, t } = await getI18n();
  return (
    <html lang={locale} className={`${poppins.variable} h-full`}>
      <body className="min-h-full font-sans">
        <I18nProvider locale={locale} dict={t}>
          {children}
        </I18nProvider>
        <Toaster position="top-center" richColors />
      </body>
    </html>
  );
}
