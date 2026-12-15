import type { Metadata, Viewport } from "next";
import { Anton, Caveat, Manrope } from "next/font/google";
import { MotionProvider } from "@/components/providers/MotionProvider";
import { InkFilters } from "@/components/InkFilters";
import { profile } from "@/data/portfolio";
import "./globals.css";

const anton = Anton({
  variable: "--font-anton",
  weight: "400",
  subsets: ["latin"],
  display: "swap",
});

const manrope = Manrope({
  variable: "--font-manrope",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
  display: "swap",
});

const caveat = Caveat({
  variable: "--font-caveat",
  subsets: ["latin"],
  weight: ["400", "500"],
  display: "swap",
});

export const metadata: Metadata = {
  title: `${profile.firstName} ${profile.lastName} — ${profile.role}`,
  description: profile.intro,
};

export const viewport: Viewport = {
  themeColor: "#F4EFE6",
  colorScheme: "light",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${anton.variable} ${manrope.variable} ${caveat.variable} antialiased`}
      suppressHydrationWarning
    >
      <body className="min-h-svh">
        <a
          href="#main"
          className="sr-only-focusable fixed left-4 top-4 z-[70] rounded-full bg-ink px-4 py-3 text-sm font-semibold text-washi"
        >
          Skip to content
        </a>
        <InkFilters />
        <MotionProvider>{children}</MotionProvider>
        <div className="paper-grain" aria-hidden="true" />
      </body>
    </html>
  );
}
