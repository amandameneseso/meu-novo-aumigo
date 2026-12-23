"use client";

import { useState } from "react";

const AMOUNTS = [10, 25, 50];

const formatBRL = (value) =>
  value.toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
    minimumFractionDigits: Number.isInteger(value) ? 0 : 2,
  });

// Escolha do valor da doação.
// TODO: o botão ainda não faz nada, falta integrar um meio de pagamento.
export default function DonationForm() {
  const [amount, setAmount] = useState(AMOUNTS[1]);
  const [other, setOther] = useState("");

  // "Outro valor" preenchido vale mais que os botões
  const value = other === "" ? amount : Number(other);

  return (
    <div className="flex flex-col gap-5">
      <div
        role="group"
        aria-label="Valor da doação"
        className="grid grid-cols-3 gap-3"
      >
        {AMOUNTS.map((option) => {
          const selected = other === "" && amount === option;
          return (
            <button
              key={option}
              type="button"
              aria-pressed={selected}
              onClick={() => {
                setAmount(option);
                setOther("");
              }}
              className={`min-h-15 rounded-[10px] border-2 text-xl font-semibold transition-colors ${
                selected
                  ? "text-ink-900 border-white bg-white"
                  : "border-ink-300 hover:border-white"
              }`}
            >
              {formatBRL(option)}
            </button>
          );
        })}
      </div>

      <div>
        <label htmlFor="outro-valor" className="font-medium">
          Outro valor, em reais
        </label>
        <input
          id="outro-valor"
          type="number"
          min="1"
          inputMode="decimal"
          value={other}
          onChange={(e) => setOther(e.target.value)}
          className="border-ink-300 h-14 w-full rounded-[10px] border-2 bg-transparent px-4"
        />
      </div>

      <button
        type="button"
        className="bg-primary-500 text-ink-900 hover:bg-primary-400 min-h-15 w-full rounded-[10px] px-7 text-lg font-semibold transition-colors"
      >
        {value > 0 ? `Doar ${formatBRL(value)}` : "Doar"}
      </button>
    </div>
  );
}
