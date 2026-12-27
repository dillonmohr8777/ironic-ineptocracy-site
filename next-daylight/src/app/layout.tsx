import type { Metadata } from "next";
import { Header, Footer } from "@/components/Chrome";
import { Analytics } from "@/components/Analytics";
import { edition, origin, homeTitle, summary } from "@/lib/publication";
import "@fontsource-variable/bodoni-moda/wght.css";
import "@fontsource-variable/bodoni-moda/wght-italic.css";
import "@fontsource-variable/inter-tight/wght.css";
import "./fonts.css";
import "./archive.css";
import "./film.css";
import "./buildout.css";
import "./story.css";
import "./worlds.css";
import "./editorial-tools.css";
import "./desktop-editorial.css";
import "./one-cell.css";
import { beforePaint } from "@/lib/worldMode";

const rawGsc = (process.env.NEXT_PUBLIC_GSC_VERIFICATION ?? process.env.GSC_VERIFICATION_TOKEN ?? "").trim();
const gscVerification = rawGsc && !/^(GSC_VERIFICATION_TOKEN|REPLACE|TODO)/i.test(rawGsc) ? rawGsc : undefined;

export const metadata: Metadata = {
  metadataBase: new URL(origin), ...edition("/", homeTitle, summary),
  ...(gscVerification ? { verification: { google: gscVerification } } : {}),
  icons: { icon: [{ url: "/favicon.ico", sizes: "any" }, { url: "/favicon.svg", type: "image/svg+xml" }, { url: "/icon-192.png", sizes: "192x192", type: "image/png" }, { url: "/icon-512.png", sizes: "512x512", type: "image/png" }], apple: "/apple-touch-icon.png" },
};
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return <html lang="en" suppressHydrationWarning><head><script dangerouslySetInnerHTML={{ __html: beforePaint }} /></head><body><Header /><main id="main" tabIndex={-1}>{children}</main><Footer /><Analytics /></body></html>;
}
