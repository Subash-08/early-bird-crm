import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Early Bird Vacations CRM",
    short_name: "EarlyBird",
    description: "Enquiries, quotations, bookings and trip operations for travel teams.",
    start_url: "/",
    scope: "/",
    display: "standalone",
    background_color: "#f4f8fd",
    theme_color: "#173dab",
    orientation: "any",
    categories: ["business", "travel", "productivity"],
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
