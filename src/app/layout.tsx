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

/**
 * Decides, before paint, whether the cursor-builder intro plays:
 * first visit in this session (or ?intro=1), and motion allowed.
 * Keep the keys in sync with src/lib/intro.ts.
 */
const INTRO_BOOT_SCRIPT = `(function(){try{
var d=document.documentElement;
var force=new URLSearchParams(location.search).get('intro')==='1';
var pref=null;try{pref=localStorage.getItem('sumi-motion')}catch(e){}
var still=pref?pref==='off':matchMedia('(prefers-reduced-motion: reduce)').matches;
var seen=false;try{seen=sessionStorage.getItem('portfolio-intro-built')==='1'}catch(e){}
if(!still&&(force||!seen))d.setAttribute('data-intro','pending');
}catch(e){}})();`;

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${anton.variable} ${manrope.variable} ${caveat.variable} antialiased`}
      suppressHydrationWarning
    >
      <head>
        {/* Runs before first paint so the build intro never flashes the finished page. */}
        <script dangerouslySetInnerHTML={{ __html: INTRO_BOOT_SCRIPT }} />
      </head>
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
