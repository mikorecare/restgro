import "./globals.css";
import "./route-motion.css";
import "./home.css";
import "./about.css";
import "./legacy.css";
import "./cards.css";
import { Header, Footer, FloatingLinks } from "@/components/layout/SiteChrome";
import { SiteControls } from "@/components/layout/SiteControls";
import localFont from "next/font/local";
import { ThemePreference } from "@/components/client";
import { origin, production } from "@/config/site";
const body = localFont({
  src: "../../node_modules/@fontsource-variable/quicksand/files/quicksand-latin-wght-normal.woff2",
  variable: "--font-quicksand",
});
const heading = localFont({
  src: "../../node_modules/@fontsource-variable/comfortaa/files/comfortaa-latin-wght-normal.woff2",
  variable: "--font-comfortaa",
});
const secondary = localFont({
  src: "../../node_modules/@fontsource-variable/open-sans/files/open-sans-latin-wght-normal.woff2",
  variable: "--font-open-sans",
});
export const metadata = {
  metadataBase: new URL(origin),
  robots: { index: production, follow: production },
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-US">
      <body
        className={
          body.variable +
          " " +
          heading.variable +
          " " +
          secondary.variable +
          " bg-background text-foreground"
        }
      >
        <div className="rg-site">
          <Header />
          {children}
          <Footer />
          <FloatingLinks />
          <SiteControls />
        </div>
        <ThemePreference />
      </body>
    </html>
  );
}
