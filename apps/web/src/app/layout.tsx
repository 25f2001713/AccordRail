import type { Metadata } from "next";
import { ToastContainer } from "@/components/ui";
import { DemoStoreProvider } from "@/lib/store";
import { ThemeProvider } from "@/lib/theme";
import "./globals.css";

export const metadata: Metadata = {
  title: "AccordRail — Commercial Transaction Infrastructure",
  description:
    "Interactive frontend prototype demonstrating how AccordRail connects commercial agreements to obligations, execution events, evidence, reconciliation, and settlement handoff.",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body>
        <ThemeProvider>
          <DemoStoreProvider>
            {children}
            <ToastContainer />
          </DemoStoreProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
