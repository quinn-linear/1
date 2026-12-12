import { ImageResponse } from "next/og";
import { SLING_OG_ALT, SLING_OG_SIZE, SlingOgImage } from "@/components/sling/ogImage";

export const alt = SLING_OG_ALT;
export const size = SLING_OG_SIZE;
export const contentType = "image/png";

export default function Image() {
  return new ImageResponse(<SlingOgImage />, SLING_OG_SIZE);
}
