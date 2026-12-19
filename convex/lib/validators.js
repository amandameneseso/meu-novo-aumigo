import { v } from "convex/values";

// Listas fechadas de valores aceitos. Usadas no schema e nos argumentos das
// funções, para que backend e banco recusem qualquer valor fora da lista.
// Se mudar uma opção nos formulários, mude aqui também.

const oneOf = (...values) =>
  v.union(...values.map((value) => v.literal(value)));

export const petTypes = ["cachorro", "gato", "outros"];
export const petType = oneOf(...petTypes);

export const petSize = oneOf("Pequeno", "Médio", "Grande");

export const petGender = oneOf("Macho", "Fêmea");

export const activityLevel = oneOf("Baixo", "Médio", "Alto");

export const ageRange = oneOf("filhote", "adulto", "idoso");

export const applicationStatus = oneOf("pendente", "aceita", "rejeitada");

// "message" é legado (chat removido), mantido para notificações antigas
export const notificationType = oneOf(
  "adoption_request",
  "application_accepted",
  "application_rejected",
  "message",
);

export const livingSpace = oneOf(
  "apartment",
  "house-no-yard",
  "house-small-yard",
  "house-large-yard",
  "farm",
);

export const experience = oneOf(
  "first-time",
  "some",
  "experienced",
  "professional",
);

export const otherPets = oneOf("none", "dogs", "cats", "both", "other");

export const applicationData = v.object({
  experience,
  livingSpace,
  otherPets,
  reason: v.string(),
  references: v.optional(v.string()),
  additionalInfo: v.optional(v.string()),
});

export const preferences = v.object({
  petType: v.optional(v.array(petType)),
  size: v.optional(v.array(petSize)),
  age: v.optional(v.array(ageRange)),
  activityLevel: v.optional(activityLevel),
  livingSpace: v.optional(livingSpace),
  experience: v.optional(experience),
});
