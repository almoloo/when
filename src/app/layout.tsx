import { Suspense } from "react";
import type { Metadata } from "next";
import { GeistSans } from "geist/font/sans";
import { GeistMono } from "geist/font/mono";
import { siteConfig } from "@/config/site";
import { BuilderHeader } from "@/components/layout/BuilderHeader";
import { WalletBootstrap } from "@/lib/wallet/WalletBootstrap";
import "./globals.css";

export const metadata: Metadata = {
  title: siteConfig.name,
  description: siteConfig.tagline,
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${GeistSans.variable} ${GeistMono.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col">
        <WalletBootstrap />
        <Suspense fallback={<div className="h-16 border-b border-border bg-background md:h-[72px]" />}><BuilderHeader /></Suspense>
        {children}
      </body>
    </html>
  );
}
