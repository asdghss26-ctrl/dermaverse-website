import type { Metadata } from "next";
import { Bodoni_Moda, Jost } from "next/font/google";
import { PublicShell } from "@/components/layout/PublicShell";
import { clinic, SITE_URL } from "@/data/clinic";
import "./globals.css";

const bodoni = Bodoni_Moda({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  style: ["normal", "italic"],
  variable: "--font-bodoni",
  display: "swap",
});

const jost = Jost({
  subsets: ["latin"],
  weight: ["300", "400", "500", "600"],
  variable: "--font-jost",
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: `${clinic.fullName} | Adyar Dermatologist, Chennai`,
    template: `%s | ${clinic.fullName}`,
  },
  description: `Consult ${clinic.doctor.name}, Adyar dermatologist in Chennai. ${clinic.doctor.approach}`,
  keywords: [
    "Adyar Dermatologist",
    "Dermatologist in Adyar",
    "Best Dermatologist in Adyar Chennai",
    "Skin Specialist Adyar",
    "Dr. Jansi Priyadharshini A",
    "Dr. Jansi's Dermverse",
    "Skin Hair and Laser Clinic Adyar",
    "Paediatric Dermatologist Adyar",
  ],
  metadataBase: new URL(SITE_URL),
  alternates: {
    canonical: "/",
  },
  openGraph: {
    title: `${clinic.fullName} | Adyar Dermatologist`,
    description: `Consult ${clinic.doctor.name}, Adyar dermatologist in Chennai. ${clinic.doctor.approach}`,
    siteName: clinic.fullName,
    locale: "en_IN",
    type: "website",
    images: [{ url: "/images/og-image.jpg", width: 1200, height: 630, alt: clinic.fullName }],
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning className={`${bodoni.variable} ${jost.variable}`}>
      <body suppressHydrationWarning className="min-h-screen flex flex-col antialiased">
        <PublicShell>{children}</PublicShell>
      </body>
    </html>
  );
}
