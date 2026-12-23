"use client";

import { useState } from "react";
import { useQuery } from "convex/react";
import Link from "next/link";
import { api } from "@/convex/_generated/api";
import PetTile, { PetTileSkeleton } from "@/components/pet-tile";

const COUNT = 4;
const NEW_FOR_DAYS = 7;

const gridClass =
  "grid grid-cols-2 gap-x-4 gap-y-8 md:gap-x-7 md:gap-y-10 lg:grid-cols-4";

// Pets disponíveis mais recentes, na página inicial. Cada card leva à página
// do pet, que abre sem login.
export default function LatestPets() {
  const pets = useQuery(api.pets.getLatestPets, { limit: COUNT });
  // selo "Novo": cadastrado nos últimos dias (data calculada uma vez)
  const [newSince] = useState(
    () => Date.now() - NEW_FOR_DAYS * 24 * 60 * 60 * 1000,
  );

  if (pets === undefined) {
    return (
      <div className={gridClass} aria-busy="true">
        {Array.from({ length: COUNT }, (_, i) => (
          <PetTileSkeleton key={i} />
        ))}
      </div>
    );
  }

  if (pets.length === 0) {
    return (
      <div className="flex flex-col items-start gap-2">
        <p className="text-lg">Nenhum pet esperando por um lar no momento.</p>
        <Link
          href="/sign-up"
          className="text-primary-700 hover:text-ink-900 inline-flex min-h-11 items-center font-semibold underline underline-offset-4"
        >
          Quero doar um pet
        </Link>
      </div>
    );
  }

  return (
    <div className={gridClass}>
      {pets.map((pet) => (
        <PetTile
          key={pet._id}
          pet={pet}
          badge={pet.createdAt >= newSince ? "Novo" : null}
        />
      ))}
    </div>
  );
}
