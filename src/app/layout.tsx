import "./globals.css";
import localFont from "next/font/local";
import { Themes } from "@/components/client";
import { Header, Footer } from "@/components/site";
import { getSiteSettings } from "@/lib/content";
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
export default async function Layout({
  children,
}: {
  children: React.ReactNode;
}) {
  const site = await getSiteSettings();
  return (
    <html lang="en-US" suppressHydrationWarning>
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
        <Themes>
          <Header site={site} />
          {children}
          <Footer site={site} />
        </Themes>
      </body>
    </html>
  );
}
