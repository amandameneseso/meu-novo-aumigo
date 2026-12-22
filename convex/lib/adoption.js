import { notifyUser } from "./notifications";

// Regras do processo de adoção usadas por applications.js, pets.js e users.js.

// Solicitações que ainda podem mudar (o doador ou o adotante ainda vão agir).
export const OPEN_STATUSES = ["pendente", "aprovada"];

const CLOSED_MESSAGES = {
  adotado_por_outro: (petName) =>
    `${petName} foi adotado por outra pessoa. Sua solicitação foi encerrada.`,
  pet_removido: (petName) =>
    `${petName} foi removido do site pelo doador. Sua solicitação foi encerrada.`,
  nao_deu_certo: (petName) =>
    `O doador informou que a adoção de ${petName} não deu certo. Sua solicitação foi encerrada.`,
};

export function closedMessage(reason, petName) {
  return CLOSED_MESSAGES[reason](petName);
}

// Encerra uma solicitação e avisa o adotante.
export async function closeApplication(ctx, application, reason, petName) {
  await ctx.db.patch(application._id, {
    status: "encerrada",
    closedReason: reason,
    updatedAt: Date.now(),
  });
  await notifyUser(ctx, {
    userId: application.applicantId,
    type: "application_closed",
    title: "Solicitação encerrada",
    message: closedMessage(reason, petName),
    relatedId: application._id,
  });
}

// Encerra as solicitações em aberto de um pet (menos `exceptId`).
export async function closeOpenApplicationsForPet(
  ctx,
  pet,
  reason,
  exceptId = null,
) {
  const applications = await ctx.db
    .query("adoptionApplications")
    .withIndex("by_pet", (q) => q.eq("petId", pet._id))
    .collect();
  for (const application of applications) {
    if (application._id === exceptId) continue;
    if (!OPEN_STATUSES.includes(application.status)) continue;
    await closeApplication(ctx, application, reason, pet.name);
  }
}

// Tira o pet do processo de adoção: volta a ficar disponível.
export async function releasePet(ctx, petId) {
  const pet = await ctx.db.get(petId);
  if (!pet) return;
  await ctx.db.patch(pet._id, {
    adoptionState: undefined,
    isAvailable: true,
    updatedAt: Date.now(),
  });
}
