"use client";

import { useState } from "react";
import { useQuery } from "convex/react";
import Image from "next/image";
import Link from "next/link";
import { PawPrint } from "lucide-react";
import { api } from "@/convex/_generated/api";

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
          <div key={i} className="flex flex-col gap-4">
            <div className="bg-background-100 aspect-square animate-pulse rounded-[10px]" />
            <div className="h-28" />
          </div>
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
        <Link
          key={pet._id}
          href={`/dashboard/pets/${pet._id}`}
          className="group flex min-w-0 flex-col gap-4"
        >
          <div className="bg-background-100 relative aspect-square overflow-hidden rounded-[10px]">
            {pet.images?.[0] ? (
              <Image
                src={pet.images[0]}
                alt={pet.name}
                fill
                sizes="(max-width: 1024px) 50vw, 300px"
                className="object-cover"
              />
            ) : (
              <div className="flex size-full items-center justify-center">
                <PawPrint
                  className="size-14 text-neutral-300"
                  aria-hidden="true"
                />
              </div>
            )}
            {pet.createdAt >= newSince && (
              <span className="absolute top-3 left-3 rounded-md bg-white px-2.5 py-0.5 text-sm font-semibold">
                Novo
              </span>
            )}
          </div>
          <div className="text-ink-600 flex flex-col gap-0.5">
            <h3 className="font-heading text-ink-900 text-xl leading-snug font-bold break-words md:text-[22px]">
              {pet.name}
            </h3>
            <span>
              {pet.breed}, {pet.age} {pet.age === 1 ? "ano" : "anos"}, porte{" "}
              {pet.size.toLowerCase()}
            </span>
            <span>{pet.location}</span>
            <span className="text-primary-700 group-hover:text-ink-900 mt-2 font-semibold underline underline-offset-4">
              Conhecer
            </span>
          </div>
        </Link>
      ))}
    </div>
  );
}
