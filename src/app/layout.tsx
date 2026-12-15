import { Footer } from "@/components/layout/Footer";
import type { Metadata } from "next";
import { Bodoni_Moda, Jost } from "next/font/google";
import { PublicShell } from "@/components/layout/PublicShell";
import { clinic, SITE_URL } from "@/data/clinic";
import "./globals.css";

const bodoni = Bodoni_Moda({
  subsets: ["latin"],
  style: ["normal", "italic"],
  variable: "--font-bodoni",
  display: "swap",
});

const jost = Jost({
  subsets: ["latin"],
  variable: "--font-jost",
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: `${clinic.fullName} | Adyar Dermatologist, Chennai`,
    template: `%s | ${clinic.fullName}`,
  },
  description: `Consult ${clinic.doctor.name}, Adyar dermatologist in Chennai. ${clinic.doctor.approach}`,
  metadataBase: new URL(SITE_URL),
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${bodoni.variable} ${jost.variable}`}>
      <body className="min-h-screen flex flex-col antialiased">
        <PublicShell footer={<Footer />}>{children}</PublicShell>
      </body>
    </html>
  );
}
