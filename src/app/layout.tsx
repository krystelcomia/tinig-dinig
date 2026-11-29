import type { Metadata } from "next";
import { Plus_Jakarta_Sans, Fraunces } from "next/font/google";
import { Toaster } from "sonner";
import "./globals.css";

const plusJakarta = Plus_Jakarta_Sans({
  variable: "--font-plus-jakarta",
  subsets: ["latin"],
  display: "swap",
});

const fraunces = Fraunces({
  variable: "--font-fraunces",
  subsets: ["latin"],
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "TINIG-DINIG | Pakinggan ang Tinig. Unawain ang Diwa.",
    template: "%s | TINIG-DINIG",
  },
  description:
    "Isang makabagong platapormang pang-edukasyon para sa sabayang pakikinig at pagbabasa ng mga akdang pampanitikang Pilipino.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="fil"
      className={`${plusJakarta.variable} ${fraunces.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-[#f8fbff] text-[#0b1f3a]">
        {children}
        <Toaster richColors position="top-right" />
      </body>
    </html>
  );
}
