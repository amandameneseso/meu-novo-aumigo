"use client";

import { useState } from "react";
import { useQuery } from "convex/react";
import Image from "next/image";
import Link from "next/link";
import { Heart, PawPrint } from "lucide-react";
import { api } from "@/convex/_generated/api";

const COUNT = 4;
const NEW_FOR_DAYS = 7;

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
      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
        {Array.from({ length: COUNT }, (_, i) => (
          <div
            key={i}
            className="rounded-large shadow-soft h-96 animate-pulse bg-white"
          />
        ))}
      </div>
    );
  }

  if (pets.length === 0) {
    return (
      <div className="rounded-large shadow-soft bg-white p-10 text-center">
        <PawPrint className="mx-auto mb-4 size-12 text-neutral-300" />
        <p className="mb-4 text-lg text-neutral-600">
          Nenhum pet esperando por um lar no momento.
        </p>
        <Link
          href="/sign-up"
          className="text-primary-600 hover:text-primary-700 font-semibold"
        >
          Quero doar um pet
        </Link>
      </div>
    );
  }

  return (
    // celular: rolagem horizontal; telas maiores: grade
    <div className="no-scrollbar -mx-4 flex snap-x snap-mandatory gap-6 overflow-x-auto px-4 pb-8 md:mx-0 md:grid md:grid-cols-2 md:px-0 md:pb-0 lg:grid-cols-4">
      {pets.map((pet) => (
        <Link
          key={pet._id}
          href={`/dashboard/pets/${pet._id}`}
          className="group rounded-large shadow-soft hover:shadow-custom-hover min-w-70 transform snap-center overflow-hidden bg-white transition-all duration-300 hover:-translate-y-2 md:min-w-0"
        >
          <div className="relative h-64 overflow-hidden bg-neutral-100">
            {pet.images?.[0] ? (
              <Image
                src={pet.images[0]}
                alt={pet.name}
                fill
                sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 25vw"
                className="object-cover transition-transform duration-500 group-hover:scale-110"
              />
            ) : (
              <div className="flex size-full items-center justify-center">
                <PawPrint className="size-16 text-neutral-300" />
              </div>
            )}
            {pet.createdAt >= newSince && (
              <div className="rounded-pill text-secondary-600 absolute top-4 right-4 bg-white/90 px-3 py-1 text-xs font-bold tracking-wide uppercase shadow-sm backdrop-blur-sm">
                Novo
              </div>
            )}
          </div>
          <div className="p-6">
            <div className="mb-2 flex items-start justify-between gap-2">
              <h3 className="font-heading text-2xl font-bold text-neutral-900">
                {pet.name}
              </h3>
              <span className="shrink-0 rounded-[8px] bg-neutral-100 px-2 py-1 text-sm text-neutral-500">
                {pet.age} {pet.age === 1 ? "ano" : "anos"}
              </span>
            </div>
            <p className="mb-4 text-neutral-500 capitalize">
              {pet.breed} • {pet.gender} • {pet.location}
            </p>
            <span className="bg-background-100 text-primary-700 group-hover:bg-primary-500 flex w-full items-center justify-center gap-2 rounded-[8px] py-3 font-medium transition-colors group-hover:text-white">
              Conhecer {pet.name} <Heart className="size-4" />
            </span>
          </div>
        </Link>
      ))}
    </div>
  );
}
