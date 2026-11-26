import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "IR情報",
  description: "上場企業の四半期決算概要と決算説明資料へのリンク",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ja">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Geist+Mono:wght@400&family=Red+Hat+Display:wght@400;500&family=Red+Hat+Text:wght@400;500&display=swap"
          rel="stylesheet"
        />
      </head>
      <body>{children}</body>
    </html>
  );
}
