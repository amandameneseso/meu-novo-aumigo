import { ConvexError, v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { getCurrentUserOrNull, requireOwner, requireUser } from "./lib/auth";
import { notifyUser } from "./lib/notifications";
import {
  OPEN_STATUSES,
  closeApplication,
  closeOpenApplicationsForPet,
  releasePet,
} from "./lib/adoption";
import { applicationData } from "./lib/validators";
import { assertMaxLength, assertNotBlank, LIMITS } from "./lib/limits";
import { enforceRateLimit } from "./lib/rateLimits";

// Envia uma solicitação de adoção. O solicitante é quem está logado e o
// dono vem do próprio pet, então nada disso é confiado ao cliente.
export const createApplication = mutation({
  args: {
    petId: v.id("pets"),
    applicationData,
  },
  handler: async (ctx, args) => {
    const user = await requireUser(ctx);
    await enforceRateLimit(ctx, "createApplication", user._id);
    const { reason, references, additionalInfo } = args.applicationData;
    assertNotBlank(reason, "O motivo da adoção");
    assertMaxLength(reason, LIMITS.applicationText, "O motivo da adoção");
    assertMaxLength(references, LIMITS.applicationText, "As referências");
    assertMaxLength(
      additionalInfo,
      LIMITS.applicationText,
      "As informações adicionais",
    );

    const pet = await ctx.db.get(args.petId);
    if (!pet) {
      throw new ConvexError("Pet não encontrado");
    }
    if (!pet.isAvailable) {
      throw new ConvexError("Este pet não está disponível para adoção");
    }
    if (pet.ownerId === user._id) {
      throw new ConvexError("Você não pode adotar o seu próprio pet");
    }

    const petApplications = await ctx.db
      .query("adoptionApplications")
      .withIndex("by_pet", (q) => q.eq("petId", pet._id))
      .collect();
    // Pode enviar de novo só se a anterior foi cancelada ou encerrada.
    const blocking = petApplications.some(
      (app) =>
        app.applicantId === user._id &&
        app.status !== "cancelada" &&
        app.status !== "encerrada",
    );
    if (blocking) {
      throw new ConvexError("Você já enviou uma solicitação para este pet");
    }

    const applicationId = await ctx.db.insert("adoptionApplications", {
      petId: pet._id,
      applicantId: user._id,
      ownerId: pet.ownerId,
      applicationData: args.applicationData,
      status: "pendente",
      createdAt: Date.now(),
      updatedAt: Date.now(),
    });

    await notifyUser(ctx, {
      userId: pet.ownerId,
      type: "adoption_request",
      title: "Nova solicitação de adoção",
      message: `${user.name} quer adotar ${pet.name}`,
      relatedId: applicationId,
    });

    return applicationId;
  },
});

// Só o solicitante ou o dono do pet podem ver a solicitação.
export const getApplicationById = query({
  // o id vem do endereço da página: um link malformado devolve null (a
  // página mostra "indisponível") em vez de erro de validação
  args: { id: v.string() },
  handler: async (ctx, args) => {
    const user = await getCurrentUserOrNull(ctx);
    if (!user) return null;

    const id = ctx.db.normalizeId("adoptionApplications", args.id);
    const application = id ? await ctx.db.get(id) : null;
    if (!application) return null;

    if (
      application.applicantId !== user._id &&
      application.ownerId !== user._id
    ) {
      return null;
    }

    return application;
  },
});

// Contato do adotante: só para o doador desta solicitação, e só depois de
// aprovada (é ele quem entra em contato). Fora disso, null.
const CONTACT_STATUSES = ["aprovada", "concluida"];

export const getApplicantContact = query({
  args: { id: v.string() },
  handler: async (ctx, args) => {
    const viewer = await getCurrentUserOrNull(ctx);
    if (!viewer) return null;

    const id = ctx.db.normalizeId("adoptionApplications", args.id);
    const application = id ? await ctx.db.get(id) : null;
    if (!application || application.ownerId !== viewer._id) return null;
    if (!CONTACT_STATUSES.includes(application.status)) return null;

    const applicant = await ctx.db.get(application.applicantId);
    if (!applicant) return null;
    return { email: applicant.email, phone: applicant.phone ?? null };
  },
});

// Junta o nome e a primeira foto do pet a cada solicitação, para as listas
// (null se o pet foi removido).
async function withPetSummary(ctx, applications) {
  return await Promise.all(
    applications.map(async (application) => {
      const pet = await ctx.db.get(application.petId);
      return {
        ...application,
        pet: pet ? { name: pet.name, image: pet.images[0] ?? null } : null,
      };
    }),
  );
}

// Solicitações enviadas pelo usuário logado, mais recentes primeiro.
export const getApplicationsByApplicant = query({
  args: {},
  handler: async (ctx) => {
    const user = await getCurrentUserOrNull(ctx);
    if (!user) return [];

    const applications = await ctx.db
      .query("adoptionApplications")
      .withIndex("by_applicant", (q) => q.eq("applicantId", user._id))
      .order("desc")
      .collect();
    return await withPetSummary(ctx, applications);
  },
});

// Solicitações recebidas pelo usuário logado (para os pets dele), mais recentes primeiro.
export const getApplicationsByOwner = query({
  args: {},
  handler: async (ctx) => {
    const user = await getCurrentUserOrNull(ctx);
    if (!user) return [];

    const applications = await ctx.db
      .query("adoptionApplications")
      .withIndex("by_owner", (q) => q.eq("ownerId", user._id))
      .order("desc")
      .collect();
    return await withPetSummary(ctx, applications);
  },
});

// ---------------------------------------------------------------------------
// Ações do processo de adoção. Cada uma confere quem pode agir e em qual
// status. O fluxo:
//   pendente -> aprovada -> concluida
//   pendente -> rejeitada            (doador)
//   pendente/aprovada -> cancelada   (adotante)
//   aprovada -> encerrada            (doador: "a adoção não deu certo")
// ---------------------------------------------------------------------------

// Carrega a solicitação exigindo que o usuário logado seja o doador.
async function requirePetOwner(ctx, id) {
  const { user, doc } = await requireOwner(ctx, await ctx.db.get(id));
  return { user, application: doc };
}

function requireStatus(application, status, message) {
  if (application.status !== status) {
    throw new ConvexError(message);
  }
}

async function getPetName(ctx, petId) {
  return (await ctx.db.get(petId))?.name ?? "o pet";
}

async function approve(ctx, id) {
  const { application } = await requirePetOwner(ctx, id);
  requireStatus(application, "pendente", "Esta solicitação já foi respondida");

  const pet = await ctx.db.get(application.petId);
  if (!pet) {
    throw new ConvexError("Pet não encontrado");
  }
  if (pet.adoptionState === "em_processo") {
    throw new ConvexError("Este pet já tem uma solicitação aprovada");
  }
  if (pet.adoptionState === "adotado") {
    throw new ConvexError("Este pet já foi adotado");
  }

  const now = Date.now();
  await ctx.db.patch(application._id, { status: "aprovada", updatedAt: now });
  // Sai das buscas e não recebe novas solicitações. As outras pendentes
  // ficam em espera: só são encerradas quando a adoção for confirmada.
  await ctx.db.patch(pet._id, {
    isAvailable: false,
    adoptionState: "em_processo",
    updatedAt: now,
  });

  await notifyUser(ctx, {
    userId: application.applicantId,
    type: "application_approved",
    title: "Solicitação aprovada",
    message: `Sua solicitação para ${pet.name} foi aprovada! O doador vai entrar em contato com você.`,
    relatedId: application._id,
  });
}

async function reject(ctx, id, reason) {
  const { application } = await requirePetOwner(ctx, id);
  requireStatus(application, "pendente", "Esta solicitação já foi respondida");

  const rejectionReason = reason?.trim() || undefined;
  assertMaxLength(rejectionReason, LIMITS.rejectionReason, "O motivo");

  await ctx.db.patch(application._id, {
    status: "rejeitada",
    rejectionReason,
    updatedAt: Date.now(),
  });

  const petName = await getPetName(ctx, application.petId);
  await notifyUser(ctx, {
    userId: application.applicantId,
    type: "application_rejected",
    title: "Solicitação rejeitada",
    message: rejectionReason
      ? `Sua solicitação para ${petName} não foi aprovada. Motivo: ${rejectionReason}`
      : `Sua solicitação para ${petName} não foi aprovada.`,
    relatedId: application._id,
  });
}

// Aprovar: o doador vai entrar em contato com o adotante.
export const approveApplication = mutation({
  args: { id: v.id("adoptionApplications") },
  handler: async (ctx, args) => {
    await approve(ctx, args.id);
  },
});

// Rejeitar, com um motivo opcional que o adotante vê.
export const rejectApplication = mutation({
  args: {
    id: v.id("adoptionApplications"),
    reason: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    await reject(ctx, args.id, args.reason);
  },
});

// Confirmar a adoção: o pet foi adotado e as outras solicitações são encerradas.
export const completeAdoption = mutation({
  args: { id: v.id("adoptionApplications") },
  handler: async (ctx, args) => {
    const { application } = await requirePetOwner(ctx, args.id);
    requireStatus(
      application,
      "aprovada",
      "Só é possível confirmar uma solicitação aprovada",
    );

    const pet = await ctx.db.get(application.petId);
    if (!pet) {
      throw new ConvexError("Pet não encontrado");
    }

    const now = Date.now();
    await ctx.db.patch(application._id, {
      status: "concluida",
      updatedAt: now,
    });
    await ctx.db.patch(pet._id, {
      isAvailable: false,
      adoptionState: "adotado",
      updatedAt: now,
    });
    await closeOpenApplicationsForPet(
      ctx,
      pet,
      "adotado_por_outro",
      application._id,
    );

    await notifyUser(ctx, {
      userId: application.applicantId,
      type: "application_completed",
      title: "Adoção concluída",
      message: `A adoção de ${pet.name} foi confirmada. Parabéns pelo novo amigo!`,
      relatedId: application._id,
    });
  },
});

// "A adoção não deu certo": encerra a aprovada e o pet volta a ficar
// disponível. As outras pendentes continuam e podem ser aprovadas.
export const reportAdoptionFailed = mutation({
  args: { id: v.id("adoptionApplications") },
  handler: async (ctx, args) => {
    const { application } = await requirePetOwner(ctx, args.id);
    requireStatus(
      application,
      "aprovada",
      "Só é possível encerrar uma solicitação aprovada",
    );

    const petName = await getPetName(ctx, application.petId);
    await closeApplication(ctx, application, "nao_deu_certo", petName);
    await releasePet(ctx, application.petId);
  },
});

// O adotante desiste, enquanto a solicitação estiver pendente ou aprovada.
export const cancelApplication = mutation({
  args: { id: v.id("adoptionApplications") },
  handler: async (ctx, args) => {
    const { user, doc: application } = await requireOwner(
      ctx,
      await ctx.db.get(args.id),
      "applicantId",
    );
    if (!OPEN_STATUSES.includes(application.status)) {
      throw new ConvexError("Esta solicitação não pode mais ser cancelada");
    }

    const wasApproved = application.status === "aprovada";
    await ctx.db.patch(application._id, {
      status: "cancelada",
      updatedAt: Date.now(),
    });
    if (wasApproved) {
      await releasePet(ctx, application.petId);
    }

    const petName = await getPetName(ctx, application.petId);
    await notifyUser(ctx, {
      userId: application.ownerId,
      type: "application_canceled",
      title: "Solicitação cancelada",
      message: wasApproved
        ? `${user.name} desistiu da adoção de ${petName}. O pet voltou a ficar disponível.`
        : `${user.name} cancelou a solicitação para ${petName}.`,
      relatedId: application._id,
    });
  },
});

// Solicitação mais recente do usuário logado para um pet (ou null).
export const getApplicationByPetAndApplicant = query({
  args: {
    petId: v.id("pets"),
  },
  handler: async (ctx, args) => {
    const user = await getCurrentUserOrNull(ctx);
    if (!user) return null;

    const applications = await ctx.db
      .query("adoptionApplications")
      .withIndex("by_pet", (q) => q.eq("petId", args.petId))
      .collect();

    return applications.findLast((app) => app.applicantId === user._id) ?? null;
  },
});
