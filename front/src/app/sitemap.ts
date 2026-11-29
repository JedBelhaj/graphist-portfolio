import type { MetadataRoute } from "next";
import { BRAND } from "@/lib/brand";

/* Every public page. Add new routes here. */
const PATHS = [
  "",
  "/services",
  "/work",
  "/work/photography",
  "/work/videography",
  "/work/web-design",
  "/about",
  "/faq",
  "/contact",
  "/privacy",
];

export default function sitemap(): MetadataRoute.Sitemap {
  return PATHS.map((path) => ({ url: `https://${BRAND.domain}${path}` }));
}
