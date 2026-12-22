import { fetchQuery } from "convex/nextjs";
import { api } from "@/convex/_generated/api";
import { BASE_OPEN_GRAPH } from "@/lib/site";

// Título, descrição e foto do pet na prévia do link (WhatsApp, Instagram,
// Google). A página em si é um componente de cliente; os metadados são
// gerados aqui, no servidor, quando o link é aberto.
export async function generateMetadata({ params }) {
  const { id } = await params;

  let pet = null;
  try {
    pet = await fetchQuery(api.pets.getPetById, { id });
  } catch {
    // id inválido: tratado como pet inexistente
  }

  if (!pet) {
    return {
      title: "Pet indisponível",
      robots: { index: false },
    };
  }

  const title =
    pet.adoptionState === "adotado"
      ? `${pet.name} já foi adotado`
      : `${pet.name} para adoção em ${pet.location}`;
  const age = `${pet.age} ${pet.age === 1 ? "ano" : "anos"}`;
  const breed = pet.breed.charAt(0).toUpperCase() + pet.breed.slice(1);
  const summary = `${breed}, ${pet.gender.toLowerCase()}, ${age}, porte ${pet.size.toLowerCase()}.`;
  const description = truncate(`${summary} ${pet.description}`, 200);
  const url = `/dashboard/pets/${pet._id}`;
  const image = pet.images?.[0];

  return {
    title,
    description,
    alternates: { canonical: url },
    openGraph: {
      ...BASE_OPEN_GRAPH,
      title,
      description,
      url,
      // sem foto, fica a imagem padrão do site (app/layout.jsx)
      ...(image && { images: [{ url: image, alt: pet.name }] }),
    },
    twitter: {
      card: image ? "summary_large_image" : "summary",
      title,
      description,
    },
  };
}

function truncate(text, max) {
  const clean = text.replace(/\s+/g, " ").trim();
  return clean.length <= max ? clean : `${clean.slice(0, max - 1).trimEnd()}…`;
}

export default function PetLayout({ children }) {
  return children;
}
