"use client";

import { useId, useState } from "react";
import { Input } from "./ui/input";
import { cn } from "@/lib/utils";

const MAX_OPTIONS = 8;

// Sem acento e em minúsculas: "sao paulo" encontra "São Paulo - SP".
function normalize(text) {
  return text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
}

// A lista do IBGE (~130 KB) só é carregada quando a pessoa começa a digitar.
let citiesPromise;
function loadCities() {
  citiesPromise ??= import("@/convex/lib/cities").then(({ CITIES }) =>
    CITIES.map((city) => ({ city, key: normalize(city) })),
  );
  return citiesPromise;
}

function findCities(cities, query) {
  const q = normalize(query);
  if (q.length < 2 || !cities) return [];
  const starts = [];
  const contains = [];
  for (const item of cities) {
    if (item.key.startsWith(q)) starts.push(item.city);
    else if (item.key.includes(q)) contains.push(item.city);
    if (starts.length >= MAX_OPTIONS) break;
  }
  return [...starts, ...contains].slice(0, MAX_OPTIONS);
}

// Campo de cidade com busca na lista do IBGE. `value` é sempre uma cidade
// da lista ("Teresina - PI") ou "" (nada escolhido); o texto digitado fica
// aqui dentro e só vira `value` quando uma cidade é escolhida.
// Para limpar o campo por fora com texto digitado, troque a `key`.
export default function CityCombobox({
  id,
  value,
  onChange,
  placeholder = "Digite e escolha a cidade",
  showHint = true,
}) {
  const listId = useId();
  const [query, setQuery] = useState(value ?? "");
  const [cities, setCities] = useState(null);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const [typed, setTyped] = useState(false);

  // value mudou por fora (pet carregado, filtros limpos): mostra no campo.
  // Não apaga o que a pessoa está digitando (aí o value vira "" por nós).
  const [prevValue, setPrevValue] = useState(value);
  if (value !== prevValue) {
    setPrevValue(value);
    if (value || !typed) setQuery(value ?? "");
  }

  const options = open ? findCities(cities, query) : [];

  const ensureCities = () => {
    if (!cities) loadCities().then(setCities);
  };

  const select = (city) => {
    setQuery(city);
    setTyped(false);
    setOpen(false);
    onChange(city);
  };

  const handleInput = (text) => {
    ensureCities();
    setQuery(text);
    setTyped(true);
    setOpen(true);
    setActive(0);
    if (value) onChange("");
  };

  const handleBlur = () => {
    setOpen(false);
    // digitou o nome completo sem clicar na lista: escolhe essa cidade
    if (!value && cities && query) {
      const exact = cities.find((item) => item.key === normalize(query));
      if (exact) select(exact.city);
    }
  };

  const handleKeyDown = (e) => {
    if (!options.length) return;
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActive((i) => (i + 1) % options.length);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActive((i) => (i - 1 + options.length) % options.length);
    } else if (e.key === "Enter") {
      // escolhe a cidade em vez de enviar o formulário
      e.preventDefault();
      select(options[active] ?? options[0]);
    } else if (e.key === "Escape") {
      setOpen(false);
    }
  };

  const notChosen = showHint && !open && !value && query.trim() !== "";

  return (
    <div className="relative">
      <Input
        id={id}
        value={query}
        onChange={(e) => handleInput(e.target.value)}
        onFocus={() => {
          ensureCities();
          setOpen(true);
        }}
        onBlur={handleBlur}
        onKeyDown={handleKeyDown}
        placeholder={placeholder}
        autoComplete="off"
        role="combobox"
        aria-expanded={options.length > 0}
        aria-controls={listId}
        aria-autocomplete="list"
        aria-invalid={notChosen || undefined}
      />

      {options.length > 0 && (
        <ul
          id={listId}
          role="listbox"
          className="absolute z-50 mt-1 max-h-64 w-full overflow-auto rounded-md border bg-white py-1 text-sm shadow-lg"
        >
          {options.map((city, index) => (
            <li
              key={city}
              role="option"
              aria-selected={index === active}
              // mousedown: escolhe antes do blur do campo fechar a lista
              onMouseDown={(e) => {
                e.preventDefault();
                select(city);
              }}
              onMouseEnter={() => setActive(index)}
              className={cn(
                "cursor-pointer px-3 py-2",
                index === active && "bg-orange-50 text-orange-700",
              )}
            >
              {city}
            </li>
          ))}
        </ul>
      )}

      {open && query.trim().length >= 2 && cities && options.length === 0 && (
        <p className="absolute z-50 mt-1 w-full rounded-md border bg-white px-3 py-2 text-sm text-gray-500 shadow-lg">
          Nenhuma cidade encontrada.
        </p>
      )}

      {notChosen && (
        <p className="mt-1 text-sm text-red-600">Escolha a cidade na lista.</p>
      )}
    </div>
  );
}
