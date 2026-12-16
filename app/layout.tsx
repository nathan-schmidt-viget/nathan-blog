import type { JSX } from "react";
import "./global.css";
import type { Metadata } from "next";
import { Navbar } from "./components/nav";
import Footer from "./components/footer";
import { TimeOfDay } from "./components/time-of-day";
import { baseUrl } from "./sitemap";
import localFont from "next/font/local";

// The Latin characters and arrows from Montserrat-VariableFont_wght.ttf, made
// with fonttools' pyftsubset. Other characters fall back to a system font.
const montserrat = localFont({
  src: "./assets/fonts/Montserrat-latin.woff2",
  variable: "--font-montserrat",
  weight: "100 900",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(baseUrl),
  title: {
    default: "Nathan Schmidt",
    template: "%s | Nathan Schmidt",
  },
  description: "Nathan Schmidt",
  openGraph: {
    title: "Nathan Schmidt",
    description: "Senior UI Web Developer based in Colorado, building scalable, accessible, and performant web applications.",
    url: baseUrl,
    siteName: "Nathan Schmidt",
    locale: "en_US",
    type: "website",
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-video-preview": -1,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
};

const cx = (...classes: string[]): string => classes.filter(Boolean).join(" ");

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}): JSX.Element {
  return (
    <html
      lang='en'
      className={cx(montserrat.variable, "font-montserrat")}
      suppressHydrationWarning // TimeOfDay sets data-time before hydration
    >
      <body className='flex flex-col min-h-dvh antialiased text-ink bg-ground'>
        <TimeOfDay />
        <Navbar />
        <main className='flex-auto'>{children}</main>
        <Footer />
      </body>
    </html>
  );
}
