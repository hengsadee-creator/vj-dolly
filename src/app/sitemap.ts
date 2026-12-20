import type { MetadataRoute } from "next";

export const dynamic = "force-static";

export default function sitemap(): MetadataRoute.Sitemap {
  const siteUrl = (
    process.env.NEXT_PUBLIC_SITE_URL ?? "https://vj-dolly.vercel.app"
  ).replace(/\/$/, "");

  const now = new Date();
  const routes: Array<{
    path: string;
    changeFrequency: "daily" | "weekly";
    priority: number;
  }> = [
    { path: "/", changeFrequency: "daily", priority: 1.0 },
    { path: "/call", changeFrequency: "daily", priority: 0.95 },
    { path: "/moments", changeFrequency: "daily", priority: 0.92 },
    { path: "/schedule", changeFrequency: "daily", priority: 0.9 },
    { path: "/links", changeFrequency: "weekly", priority: 0.88 },
    { path: "/promo", changeFrequency: "weekly", priority: 0.85 },
    { path: "/profile", changeFrequency: "weekly", priority: 0.85 },
    { path: "/about", changeFrequency: "weekly", priority: 0.82 },
  ];

  return routes.map((route) => ({
    url: `${siteUrl}${route.path}`,
    lastModified: now,
    changeFrequency: route.changeFrequency,
    priority: route.priority,
  }));
}
