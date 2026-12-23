"use client";

import { useState } from "react";

// Mesmas faixas de idade das preferências e da página Adotar
// (AGE_RANGES em convex/pets.js).
const GROUPS = [
  {
    key: "type",
    title: "Espécie",
    options: [
      { value: "cachorro", label: "Cachorros" },
      { value: "gato", label: "Gatos" },
      { value: "outros", label: "Outros" },
    ],
    matches: (pet, value) => pet.type === value,
  },
  {
    key: "size",
    title: "Porte",
    options: [
      { value: "Pequeno", label: "Pequeno" },
      { value: "Médio", label: "Médio" },
      { value: "Grande", label: "Grande" },
    ],
    matches: (pet, value) => pet.size === value,
  },
  {
    key: "age",
    title: "Idade",
    options: [
      { value: "filhote", label: "Até 1 ano", min: 0, max: 1 },
      { value: "adulto", label: "2 a 7 anos", min: 2, max: 7 },
      { value: "idoso", label: "8 anos ou mais", min: 8, max: Infinity },
    ],
    matches: (pet, value, option) =>
      pet.age >= option.min && pet.age <= option.max,
  },
];

export const NO_FILTERS = { type: [], size: [], age: [] };

// Dentro de um grupo basta uma opção combinar; entre grupos, todos precisam.
export function filterPets(pets, selected) {
  return pets.filter((pet) =>
    GROUPS.every((group) => {
      const values = selected[group.key];
      return (
        values.length === 0 ||
        group.options.some(
          (option) =>
            values.includes(option.value) &&
            group.matches(pet, option.value, option),
        )
      );
    }),
  );
}

export default function PetFilters({ selected, onChange }) {
  const [open, setOpen] = useState(false); // só no celular e no tablet
  const count = Object.values(selected).flat().length;

  const toggle = (key, value) => {
    const values = selected[key];
    onChange({
      ...selected,
      [key]: values.includes(value)
        ? values.filter((v) => v !== value)
        : [...values, value],
    });
  };

  return (
    <div>
      <button
        type="button"
        onClick={() => setOpen(!open)}
        aria-expanded={open}
        aria-controls="filtros-do-feed"
        className="border-ink-300 min-h-11 rounded-[10px] border px-5 font-semibold lg:hidden"
      >
        {open ? "Fechar filtros" : "Filtrar"}
        {count > 0 && ` (${count})`}
      </button>

      <div
        id="filtros-do-feed"
        className={`${open ? "grid" : "hidden"} grid-cols-2 gap-x-6 gap-y-7 pt-6 sm:grid-cols-3 lg:grid lg:grid-cols-1 lg:pt-0`}
      >
        {GROUPS.map((group) => (
          <fieldset key={group.key} className="min-w-0">
            <legend className="mb-1.5 font-semibold">{group.title}</legend>
            {group.options.map((option) => (
              <label
                key={option.value}
                className="text-ink-600 hover:text-ink-900 flex min-h-10 cursor-pointer items-center gap-3"
              >
                <input
                  type="checkbox"
                  checked={selected[group.key].includes(option.value)}
                  onChange={() => toggle(group.key, option.value)}
                  className="accent-primary-700 size-5 shrink-0 cursor-pointer"
                />
                {option.label}
              </label>
            ))}
          </fieldset>
        ))}
        {count > 0 && (
          <button
            type="button"
            onClick={() => onChange(NO_FILTERS)}
            className="text-primary-700 hover:text-ink-900 col-span-full min-h-11 justify-self-start font-semibold underline underline-offset-4"
          >
            Limpar filtros
          </button>
        )}
      </div>
    </div>
  );
}
