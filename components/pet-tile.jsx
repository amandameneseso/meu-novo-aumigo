"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { PawPrint } from "lucide-react";

// Card simples de pet, usado na página inicial e no Feed: foto, nome e o
// essencial. O card inteiro é o link. badge é o selo opcional sobre a foto.
export default function PetTile({
  pet,
  badge,
  href = `/dashboard/pets/${pet._id}`,
  linkText = "Conhecer",
}) {
  const [imageError, setImageError] = useState(false);

  return (
    <Link href={href} className="group flex min-w-0 flex-col gap-4">
      <div className="bg-background-100 relative aspect-square overflow-hidden rounded-[10px]">
        {pet.images?.[0] && !imageError ? (
          <Image
            src={pet.images[0]}
            alt={pet.name}
            fill
            sizes="(max-width: 1024px) 50vw, 320px"
            className="object-cover"
            onError={() => setImageError(true)}
          />
        ) : (
          <div className="flex size-full items-center justify-center">
            <PawPrint className="size-14 text-neutral-300" aria-hidden="true" />
          </div>
        )}
        {badge && (
          <span className="text-ink-900 absolute top-3 left-3 rounded-md bg-white px-2.5 py-0.5 text-sm font-semibold">
            {badge}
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
          {linkText}
        </span>
      </div>
    </Link>
  );
}

// Lugar do card enquanto a lista carrega
export function PetTileSkeleton() {
  return (
    <div className="flex flex-col gap-4">
      <div className="bg-background-100 aspect-square animate-pulse rounded-[10px]" />
      <div className="h-28" />
    </div>
  );
}
