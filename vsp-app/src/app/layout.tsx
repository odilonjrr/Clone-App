import type { Metadata, Viewport } from "next";
import "./globals.css";
import { Nav } from "@/components/nav";
import { SavedIndicator } from "@/components/saved";

export const metadata: Metadata = {
  title: "Semeador",
  appleWebApp: { capable: true, title: "Semeador", statusBarStyle: "default" },
  description: "Posts, ofertas-semente e tráfego pago para negócio local, num só lugar.",
};

export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: "#1f6f4a" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR">
      <body className="min-h-dvh">
        <div className="md:flex">
          <Nav />
          <main className="min-w-0 flex-1 px-4 pb-24 pt-4 md:px-8 md:py-8">
            <div className="mx-auto max-w-5xl">{children}</div>
          </main>
        </div>
        <SavedIndicator />
      </body>
    </html>
  );
}
