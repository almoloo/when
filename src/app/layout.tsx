import type { Metadata } from "next";
import { siteConfig } from "@/config/site";
import { WalletBootstrap } from "@/lib/wallet/WalletBootstrap";
import "./globals.css";

export const metadata: Metadata = {
  title: siteConfig.name,
  description: siteConfig.tagline,
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="min-h-full flex flex-col">
        <WalletBootstrap />
        {children}
      </body>
    </html>
  );
}
