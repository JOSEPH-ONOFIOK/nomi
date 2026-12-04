import type { Metadata } from "next";
import { Titan_One, Patrick_Hand, Chakra_Petch, Space_Mono } from "next/font/google";
import { site } from "@/lib/site";
import SpaceBackground from "@/components/SpaceBackground";
import "./globals.css";

const comic = Titan_One({ variable: "--font-comic", subsets: ["latin", "latin-ext"], weight: "400" });
const hand = Patrick_Hand({ variable: "--font-handwrite", subsets: ["latin", "latin-ext"], weight: "400" });
const body = Chakra_Petch({ variable: "--font-body", subsets: ["latin", "latin-ext"], weight: ["400", "500", "600", "700"] });
const code = Space_Mono({ variable: "--font-code", subsets: ["latin", "latin-ext"], weight: ["400", "700"] });

export const metadata: Metadata = {
  title: `${site.name} — ${site.tagline}`,
  description: site.description,
  icons: { icon: "/art/logo.png" },
  openGraph: { title: site.name, description: site.description, images: ["/art/banner.png"] },
  twitter: { card: "summary_large_image", title: site.name, description: site.description, images: ["/art/banner.png"] },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" data-scroll-behavior="smooth" className={`${comic.variable} ${hand.variable} ${body.variable} ${code.variable} antialiased`}>
      <body>
        <SpaceBackground />
        {children}
      </body>
    </html>
  );
}
