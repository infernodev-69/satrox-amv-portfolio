import type { Metadata } from "next";
import { getSiteSettings } from "@/lib/data";
import "./globals.css";

export async function generateMetadata(): Promise<Metadata> {
  const settings = await getSiteSettings();
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "https://satrox-amv-portfolio.vercel.app";

  return {
    metadataBase: new URL(siteUrl),
    title: settings.site_title,
    description: settings.site_description,
    keywords: settings.seo_keywords
      .split(",")
      .map((k) => k.trim())
      .filter(Boolean),
    icons: settings.favicon_url
      ? { icon: settings.favicon_url }
      : undefined,
    openGraph: {
      title: settings.site_title,
      description: settings.site_description,
      type: "website",
      images: settings.og_image_url ? [{ url: settings.og_image_url }] : undefined,
    },
    twitter: {
      card: "summary_large_image",
      title: settings.site_title,
      description: settings.site_description,
      images: settings.og_image_url ? [settings.og_image_url] : undefined,
    },
  };
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@400;500&family=Plus+Jakarta+Sans:wght@400;500;600;700&family=Syne:wght@500;600;700;800&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="font-sans bg-canvas text-ink antialiased">
        <div className="film-grain" aria-hidden="true" />
        {children}
      </body>
    </html>
  );
}
