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
      <body>{children}</body>
    </html>
  );
}
