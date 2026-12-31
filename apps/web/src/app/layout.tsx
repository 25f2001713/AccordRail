import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "AccordRail — Commercial transaction infrastructure",
  description:
    "Connect commercial agreements with execution, evidence, reconciliation, and settlement handoff.",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
