import type { Metadata } from "next";

export function publicOrigin(value: string | undefined): string | undefined {
  if (!value) return undefined;
  try {
    const url = new URL(value);
    if (url.protocol !== "https:" || url.username || url.password || url.port || url.pathname !== "/" || url.search || url.hash
      || url.hostname === "localhost" || !url.hostname.includes(".") || /^\d+\.\d+\.\d+\.\d+$/.test(url.hostname)
      || url.hostname.endsWith(".local")) return undefined;
    return url.origin;
  } catch {
    return undefined;
  }
}

const origin = publicOrigin(process.env.NEXT_PUBLIC_APP_URL);
const description = "Build on-chain automations from blocks. Choose a trigger, add actions, and activate your flow on testnet.";

export function pageMetadata(title: string, path?: string): Metadata {
  const url = origin && path ? `${origin}${path}` : undefined;
  const image = origin ? `${origin}/og-image.png` : undefined;
  return {
    title,
    description,
    ...(url ? { alternates: { canonical: url } } : {}),
    openGraph: {
      type: "website", siteName: "When", title, description,
      ...(url ? { url } : {}),
      ...(image ? { images: [{ url: image, width: 1200, height: 630, alt: "When on-chain automation builder, example flow" }] } : {}),
    },
    twitter: {
      card: "summary_large_image", title, description,
      ...(image ? { images: [image] } : {}),
    },
  };
}

export { origin };
