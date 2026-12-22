import { SITE_URL } from "@/lib/site";

// O Google pode ler o início, a lista e a página de cada pet. O resto do
// painel pede login e fica de fora; o perfil do doador tem noindex na
// própria página (app/(dashboard)/dashboard/users/[id]/layout.jsx).
export default function robots() {
  return {
    rules: {
      userAgent: "*",
      allow: ["/", "/dashboard/discover", "/dashboard/pets/"],
      disallow: [
        "/dashboard/",
        "/dashboard/pets/*/adopt",
        "/dashboard/pets/*/edit",
        "/sign-in",
        "/sign-up",
        "/api/",
      ],
    },
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
