import { fetchQuery } from "convex/nextjs";
import { api } from "@/convex/_generated/api";
import { SITE_URL } from "@/lib/site";

// Gerado a cada acesso, com os pets do momento. (O fetchQuery do Convex não
// usa o cache do Next; com "revalidate", o sitemap seria montado no build,
// sem nenhum pet.)
export const dynamic = "force-dynamic";

// Lista das páginas públicas para o Google: início, lista de pets e a
// página de cada pet disponível.
export default async function sitemap() {
  let pets = [];
  try {
    pets = await fetchQuery(api.pets.getPetsForSitemap, {});
  } catch (error) {
    // sem o Convex, publica ao menos as páginas fixas
    console.error("sitemap: não foi possível buscar os pets", error);
  }

  return [
    { url: SITE_URL, changeFrequency: "weekly", priority: 1 },
    {
      url: `${SITE_URL}/dashboard/discover`,
      changeFrequency: "daily",
      priority: 0.9,
    },
    ...pets.map((pet) => ({
      url: `${SITE_URL}/dashboard/pets/${pet.id}`,
      lastModified: new Date(pet.updatedAt),
      changeFrequency: "weekly",
      priority: 0.8,
    })),
  ];
}
