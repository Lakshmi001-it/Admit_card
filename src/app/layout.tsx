import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Admit Card Generator — Bulk Printable School Admit Cards",
  description:
    "Zero-storage, 100% client-side web app to generate printable A4 school admit cards in bulk from Excel uploads.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="antialiased min-h-screen">{children}</body>
    </html>
  );
}
