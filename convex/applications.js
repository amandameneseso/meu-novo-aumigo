import { ConvexError, v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { getCurrentUserOrNull, requireOwner, requireUser } from "./lib/auth";
import { notifyUser } from "./lib/notifications";

// Envia uma solicitação de adoção. O solicitante é quem está logado e o
// dono vem do próprio pet, então nada disso é confiado ao cliente.
export const createApplication = mutation({
  args: {
    petId: v.id("pets"),
    applicationData: v.object({
      experience: v.string(),
      livingSpace: v.string(),
      // workSchedule: v.string(),
      otherPets: v.string(),
      reason: v.string(),
      references: v.optional(v.string()),
      additionalInfo: v.optional(v.string()),
    }),
  },
  handler: async (ctx, args) => {
    const user = await requireUser(ctx);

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
    if (petApplications.some((app) => app.applicantId === user._id)) {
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
  args: { id: v.id("adoptionApplications") },
  handler: async (ctx, args) => {
    const user = await getCurrentUserOrNull(ctx);
    if (!user) return null;

    const application = await ctx.db.get(args.id);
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

// Solicitações enviadas pelo usuário logado.
export const getApplicationsByApplicant = query({
  args: {},
  handler: async (ctx) => {
    const user = await getCurrentUserOrNull(ctx);
    if (!user) return [];

    return await ctx.db
      .query("adoptionApplications")
      .withIndex("by_applicant", (q) => q.eq("applicantId", user._id))
      .collect();
  },
});

// Solicitações recebidas pelo usuário logado (para os pets dele).
export const getApplicationsByOwner = query({
  args: {},
  handler: async (ctx) => {
    const user = await getCurrentUserOrNull(ctx);
    if (!user) return [];

    return await ctx.db
      .query("adoptionApplications")
      .withIndex("by_owner", (q) => q.eq("ownerId", user._id))
      .collect();
  },
});

// Aceitar ou rejeitar: só o dono do pet, e só enquanto estiver pendente.
export const updateApplicationStatus = mutation({
  args: {
    id: v.id("adoptionApplications"),
    status: v.union(v.literal("aceita"), v.literal("rejeitada")),
  },
  handler: async (ctx, args) => {
    const { doc: application } = await requireOwner(
      ctx,
      await ctx.db.get(args.id),
    );

    if (application.status !== "pendente") {
      throw new ConvexError("Esta solicitação já foi respondida");
    }

    const pet = await ctx.db.get(application.petId);
    const petName = pet?.name ?? "o pet";

    // Outras solicitações pendentes para o mesmo pet (recusadas se esta for
    // aceita). Um pet só pode ter uma adoção aceita.
    const pendingOthers = [];
    if (args.status === "aceita") {
      for await (const other of ctx.db
        .query("adoptionApplications")
        .withIndex("by_pet", (q) => q.eq("petId", application.petId))) {
        if (other._id === application._id) continue;
        if (other.status === "aceita") {
          throw new ConvexError("Este pet já tem uma adoção aceita");
        }
        if (other.status === "pendente") {
          pendingOthers.push(other);
        }
      }
    }

    const now = Date.now();

    await ctx.db.patch(application._id, {
      status: args.status,
      updatedAt: now,
    });

    await notifyUser(ctx, {
      userId: application.applicantId,
      type: "application_update",
      title: `Solicitação ${args.status}`,
      message: `Sua solicitação para ${petName} está ${args.status}`,
      relatedId: application._id,
    });

    if (args.status === "aceita") {
      // O pet foi adotado: sai das buscas e não recebe novas solicitações.
      if (pet) {
        await ctx.db.patch(pet._id, { isAvailable: false, updatedAt: now });
      }

      // As outras solicitações pendentes para o mesmo pet são recusadas.
      for (const other of pendingOthers) {
        await ctx.db.patch(other._id, { status: "rejeitada", updatedAt: now });
        await notifyUser(ctx, {
          userId: other.applicantId,
          type: "application_update",
          title: "Solicitação rejeitada",
          message: `${petName} já foi adotado por outra pessoa. Sua solicitação foi encerrada.`,
          relatedId: other._id,
        });
      }
    }
  },
});

// Solicitação do usuário logado para um pet específico (ou null).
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

    return applications.find((app) => app.applicantId === user._id) ?? null;
  },
});
