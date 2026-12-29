import type { Metadata, Viewport } from "next";
import { Inter, Space_Grotesk } from "next/font/google";
import { AppShell } from "@/components/AppShell";
import { DataProvider } from "@/lib/data/provider";
import "./globals.css";

const inter = Inter({ variable: "--font-inter", subsets: ["latin"] });
const spaceGrotesk = Space_Grotesk({ variable: "--font-space-grotesk", subsets: ["latin"] });

export const metadata: Metadata = {
  title: { default: "ganbare!", template: "%s · ganbare!" },
  description: "Plan your binge-watching: pick a show and a finish date, and ganbare! builds your schedule.",
  appleWebApp: { capable: true, title: "ganbare!", statusBarStyle: "black-translucent" },
};

export const viewport: Viewport = { themeColor: "#0d0c12" };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${inter.variable} ${spaceGrotesk.variable} h-full antialiased`}>
      <body className="min-h-full font-body">
        <DataProvider>
          <AppShell>{children}</AppShell>
        </DataProvider>
      </body>
    </html>
  );
}
