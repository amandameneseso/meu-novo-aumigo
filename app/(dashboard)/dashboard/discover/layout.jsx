import { BASE_OPEN_GRAPH, DEFAULT_SHARE_IMAGE } from "@/lib/site";

const title = "Pets para adoção";
const description =
  "Cachorros, gatos e outros bichinhos esperando um lar. Filtre por cidade, porte e idade e encontre seu novo companheiro.";

// a página é um componente de cliente; os metadados ficam aqui
export const metadata = {
  title,
  description,
  alternates: { canonical: "/dashboard/discover" },
  openGraph: {
    ...BASE_OPEN_GRAPH,
    title,
    description,
    url: "/dashboard/discover",
    images: [DEFAULT_SHARE_IMAGE],
  },
};

export default function DiscoverLayout({ children }) {
  return children;
}
