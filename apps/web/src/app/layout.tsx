import type { Metadata } from "next";
import { Manrope } from "next/font/google";
import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { publicEnv } from "@/lib/env";
import "./globals.css";

const manrope = Manrope({
  variable: "--font-manrope",
  subsets: ["latin"],
  display: "swap",
});

export const metadata: Metadata = {
  // Rend absolues les URL des images d'aperçu (Open Graph, Twitter) : sans ça, WhatsApp,
  // LinkedIn ou Slack ne trouvent pas l'image quand on colle le lien.
  metadataBase: new URL(publicEnv.appUrl),
  title: { default: "SwayCall", template: "%s · SwayCall" },
  description: "Un copilote pendant tes appels. Un coach commercial après tes rendez-vous.",
  robots: { index: false, follow: false },
  openGraph: { type: "website", siteName: "SwayCall", locale: "fr_FR" },
  twitter: { card: "summary_large_image" },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="fr" className={`${manrope.variable} h-full`}>
      <body className="min-h-full font-sans">
        <TooltipProvider delayDuration={250}>{children}</TooltipProvider>
        <Toaster position="bottom-right" richColors={false} closeButton />
      </body>
    </html>
  );
}
