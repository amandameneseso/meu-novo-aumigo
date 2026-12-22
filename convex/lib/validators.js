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

// Fluxo: pendente -> aprovada (doador vai entrar em contato) -> concluida.
// Saídas: rejeitada (pelo doador), cancelada (pelo adotante) e encerrada
// (o pet foi adotado por outra pessoa, foi removido ou a adoção não deu certo).
export const applicationStatus = oneOf(
  "pendente",
  "aprovada",
  "concluida",
  "rejeitada",
  "cancelada",
  "encerrada",
);

// Por que uma solicitação foi encerrada.
export const closedReason = oneOf(
  "adotado_por_outro",
  "pet_removido",
  "nao_deu_certo",
);

// Situação do pet no processo de adoção. Sem o campo = fora de um processo
// (disponível ou indisponível só pelo isAvailable que o doador escolhe).
export const adoptionState = oneOf("em_processo", "adotado");

// "message" é legado (chat removido), mantido para notificações antigas
export const notificationType = oneOf(
  "adoption_request", // para o doador: nova solicitação
  "application_canceled", // para o doador: o adotante cancelou
  "application_approved", // para o adotante
  "application_completed", // para o adotante: adoção concluída
  "application_rejected", // para o adotante
  "application_closed", // para o adotante: encerrada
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
