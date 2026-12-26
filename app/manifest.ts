export const dynamic = "force-static";
import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "2026 연말 결산 카드",
    short_name: "연말 결산",
    description: "질문에 답하고 나만의 2026 연말 결산 카드를 만들어 보세요.",
    start_url: "/",
    display: "standalone",
    background_color: "#0a1230",
    theme_color: "#0a1230",
    lang: "ko",
    icons: [{ src: "/icon.svg", sizes: "any", type: "image/svg+xml" }],
  };
}
