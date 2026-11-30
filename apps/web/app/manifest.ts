import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "NAVOSYS — Build. Automate. Scale.",
    short_name: "NAVOSYS",
    description:
      "AI-native engineering, cloud architecture, workflow automation, and data engineering studio.",
    start_url: "/",
    display: "standalone",
    background_color: "#F5F8FB",
    theme_color: "#253B53",
    icons: [
      {
        src: "/brand/navosys-favicon.svg",
        sizes: "any",
        type: "image/svg+xml",
        purpose: "any",
      },
      {
        src: "/brand/navosys-mark.svg",
        sizes: "any",
        type: "image/svg+xml",
        purpose: "monochrome",
      },
    ],
  };
}
