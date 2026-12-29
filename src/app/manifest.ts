import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "WatchFlow",
    short_name: "WatchFlow",
    description: "Plan your binge-watching schedule.",
    start_url: "/",
    display: "standalone",
    background_color: "#0d0c12",
    theme_color: "#0d0c12",
    icons: [{ src: "/logo.svg", sizes: "any", type: "image/svg+xml" }],
  };
}
