import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Mizizi Kenya | Where Heritage Meets Champions",
  description:
    "Discover thoughtfully selected African art, handcrafted décor and heritage-inspired pieces at Mizizi Kenya.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}