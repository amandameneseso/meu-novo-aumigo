"use client";

import { useState } from "react";
import { useQuery } from "convex/react";
import { useUser } from "@clerk/nextjs";
import Image from "next/image";
import Link from "next/link";
import { api } from "@/convex/_generated/api";
import { figtree } from "@/app/fonts";
import LoadingSpinner from "@/components/loading-spinner";
import PetFilters, {
  NO_FILTERS,
  filterPets,
} from "@/components/feed/pet-filters";
import PetTile, { PetTileSkeleton } from "@/components/pet-tile";

const containerClass = "mx-auto max-w-7xl px-5 md:px-8";
const buttonClass =
  "bg-ink-900 hover:bg-ink-600 inline-flex min-h-13 items-center justify-center rounded-[10px] px-7 font-semibold text-white transition-colors";
const textLinkClass =
  "inline-flex min-h-11 items-center font-semibold underline underline-offset-4";
const petGridClass =
  "grid grid-cols-2 gap-x-4 gap-y-8 md:grid-cols-3 md:gap-x-7 md:gap-y-10";

// Situação do pedido de quem está vendo, mostrada sobre a foto. Pedidos
// cancelados ou encerrados não aparecem: a pessoa pode pedir de novo.
const APPLICATION_BADGES = {
  pendente: "Aguardando resposta",
  aprovada: "Pedido aprovado",
  concluida: "Adoção concluída",
  rejeitada: "Pedido recusado",
};

function FeedPetTile({ pet }) {
  const application = pet.myApplication;
  const badge =
    APPLICATION_BADGES[application?.status] ??
    (pet.adoptionState === "em_processo" ? "Em processo de adoção" : null);

  // pedido aprovado ou concluído: o que interessa é a solicitação
  if (
    application?.status === "aprovada" ||
    application?.status === "concluida"
  ) {
    return (
      <PetTile
        pet={pet}
        badge={badge}
        href={`/dashboard/applications/${application._id}`}
        linkText="Ver solicitação"
      />
    );
  }
  return <PetTile pet={pet} badge={badge} />;
}

function PetResults({ pets, filters }) {
  if (pets === undefined) {
    return (
      <div className={petGridClass} aria-busy="true">
        {Array.from({ length: 6 }, (_, i) => (
          <PetTileSkeleton key={i} />
        ))}
      </div>
    );
  }

  const visiblePets = filterPets(pets, filters);
  if (visiblePets.length === 0) {
    return (
      <p className="text-lg">
        Nenhum pet recomendado com esses filtros. Tente marcar menos opções.
      </p>
    );
  }
  return (
    <div className={petGridClass}>
      {visiblePets.map((pet) => (
        <FeedPetTile key={pet._id} pet={pet} />
      ))}
    </div>
  );
}

export default function DashboardPage() {
  const { user } = useUser();
  const [filters, setFilters] = useState(NO_FILTERS);

  const currentUser = useQuery(api.users.getCurrentUser);
  const recommendedPets = useQuery(
    api.pets.getRecommendedPets,
    currentUser ? {} : "skip",
  );

  if (!currentUser) {
    return <LoadingSpinner />;
  }

  const hasPreferences = Boolean(currentUser.preferences);

  return (
    <div
      className={`${figtree.className} text-ink-900 min-h-[calc(100vh-76px)] bg-white`}
    >
      {/* Abertura */}
      <section className="bg-primary-500">
        <div
          className={`${containerClass} flex flex-col md:flex-row md:items-end md:gap-12 lg:gap-16`}
        >
          <div className="flex flex-1 flex-col gap-5 pt-12 pb-10 md:self-center md:py-16">
            <h1 className="font-heading text-[clamp(38px,5vw,64px)] leading-[1.05] font-bold tracking-[-0.02em] text-balance">
              {user?.firstName
                ? `${user.firstName}, tem um aumigo esperando por você`
                : "Tem um aumigo esperando por você"}
            </h1>
            <p className="max-w-[440px] text-lg md:text-[19px]">
              {hasPreferences
                ? "Escolhemos estes pets com base nas suas preferências."
                : "Conte o que você procura e mostramos os pets que mais combinam com você."}
            </p>
            <div className="mt-2 flex flex-wrap items-center gap-x-7 gap-y-3">
              {hasPreferences ? (
                <>
                  <a href="#pets" className={buttonClass}>
                    Ver recomendados
                  </a>
                  <Link href="/dashboard/settings" className={textLinkClass}>
                    Ajustar preferências
                  </Link>
                </>
              ) : (
                <>
                  <Link href="/dashboard/settings" className={buttonClass}>
                    Definir preferências
                  </Link>
                  <a href="#pets" className={textLinkClass}>
                    Ver pets
                  </a>
                </>
              )}
            </div>
          </div>
          <div className="relative mx-auto h-[300px] w-full max-w-[380px] overflow-hidden rounded-t-full md:mx-0 md:mt-12 md:h-[400px] md:w-[38%]">
            <Image
              // Foto: Meet Gada, Unsplash (licença gratuita)
              src="/images/hero-vira-lata.jpg"
              alt=""
              fill
              preload
              sizes="380px"
              className="object-cover object-[50%_70%]"
            />
          </div>
        </div>
      </section>

      {/* Recomendações */}
      <section
        id="pets"
        className={`${containerClass} flex scroll-mt-20 flex-col gap-8 py-14 lg:gap-10 lg:py-18`}
      >
        <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-2">
          <h2 className="font-heading text-[32px] leading-[1.15] font-bold tracking-[-0.01em] lg:text-[38px]">
            Recomendados para você
          </h2>
          <Link
            href="/dashboard/discover"
            className={`${textLinkClass} text-primary-700 hover:text-ink-900`}
          >
            Ver todos os pets
          </Link>
        </div>

        {recommendedPets?.length === 0 ? (
          <p className="max-w-[560px] text-lg">
            Ainda não há pets de outras pessoas esperando por um lar. Volte em
            breve para ver as novidades.
          </p>
        ) : (
          <div className="grid gap-8 lg:grid-cols-[180px_1fr] lg:gap-14">
            <PetFilters selected={filters} onChange={setFilters} />
            <PetResults pets={recommendedPets} filters={filters} />
          </div>
        )}
      </section>

      {/* Doar */}
      <section className="bg-sage">
        <div
          className={`${containerClass} flex flex-wrap items-center justify-between gap-x-12 gap-y-6 py-14`}
        >
          <div className="flex flex-col gap-1.5">
            <h2 className="font-heading text-3xl leading-tight font-bold text-balance">
              Conhece um pet que precisa de um lar?
            </h2>
            <p className="text-lg">
              Cadastre o pet e receba os pedidos de adoção por aqui.
            </p>
          </div>
          <Link href="/dashboard/add-pet" className={buttonClass}>
            Doar pet
          </Link>
        </div>
      </section>
    </div>
  );
}
