"use client";

import { useState } from "react";
import Image from "next/image";
import { PawPrint } from "lucide-react";
import { cn } from "@/lib/utils";

// Fotos do pet: a escolhida em tamanho grande e as outras em miniatura.
export default function PetGallery({ images = [], name }) {
  const [selected, setSelected] = useState(0);
  const [failed, setFailed] = useState([]); // fotos que não carregaram

  const image = images[selected];

  return (
    <div className="flex min-w-0 flex-col gap-3">
      <div className="bg-background-100 relative aspect-square overflow-hidden rounded-[10px]">
        {image && !failed.includes(image) ? (
          <Image
            src={image}
            alt={
              images.length > 1
                ? `${name}, foto ${selected + 1} de ${images.length}`
                : name
            }
            fill
            preload
            sizes="(max-width: 1024px) 100vw, 440px"
            className="object-cover"
            onError={() => setFailed((list) => [...list, image])}
          />
        ) : (
          <div className="flex size-full items-center justify-center">
            <PawPrint className="size-24 text-neutral-300" aria-hidden="true" />
          </div>
        )}
      </div>

      {images.length > 1 && (
        <div className="flex flex-wrap gap-3">
          {images.map((src, index) => (
            <button
              key={src}
              type="button"
              onClick={() => setSelected(index)}
              aria-label={`Ver foto ${index + 1}`}
              aria-pressed={index === selected}
              className={cn(
                "bg-background-100 relative size-16 overflow-hidden rounded-[10px] border-3 sm:size-20",
                index === selected
                  ? "border-ink-900"
                  : "hover:border-ink-300 border-transparent",
              )}
            >
              <Image
                src={src}
                alt=""
                fill
                sizes="80px"
                className="object-cover"
              />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
