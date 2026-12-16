import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Mizizi Kenya | Shop African Art, Craft & Design",
  description:
    "Shop distinctive African art, heritage-inspired décor, thoughtful gifts and crafted objects at Mizizi Kenya.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}