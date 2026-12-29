import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "SHINZO – Doorstep Auto Cleaning",
    short_name: "SHINZO",
    description:
      "Premium doorstep car and bike waterless cleaning subscriptions. Shine Wherever You Go.",
    start_url: "/",
    display: "standalone",
    background_color: "#FFFFFF",
    theme_color: "#FFFFFF",
    orientation: "portrait",
    icons: [
      {
        src: "/icon.svg",
        sizes: "any",
        type: "image/svg+xml",
      },
    ],
  };
}
