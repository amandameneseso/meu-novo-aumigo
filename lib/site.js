// Endereço público do site, para links absolutos (prévia de links,
// sitemap.xml). NEXT_PUBLIC_SITE_URL permite um domínio próprio; sem ela,
// usa o domínio de produção que a Vercel informa, ou o localhost.
export const SITE_URL = (
  process.env.NEXT_PUBLIC_SITE_URL ??
  (process.env.VERCEL_PROJECT_PRODUCTION_URL
    ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
    : "http://localhost:3000")
).replace(/\/$/, "");

export const SITE_NAME = "Caramelos Carentes";

// O openGraph de uma página substitui o do layout por inteiro, então cada
// página parte desta base.
export const BASE_OPEN_GRAPH = {
  siteName: SITE_NAME,
  locale: "pt_BR",
  type: "website",
};

// Imagem da prévia quando a página não tem uma própria.
export const DEFAULT_SHARE_IMAGE = "/images/hero-cats.jpg";
