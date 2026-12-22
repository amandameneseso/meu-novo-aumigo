import { v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { getCurrentUserOrNull, requireIdentity, requireUser } from "./lib/auth";

import { preferences as preferencesValidator } from "./lib/validators";
import { deleteNotificationsAbout, notifyUser } from "./lib/notifications";
import { OPEN_STATUSES, closedMessage, releasePet } from "./lib/adoption";

// Cria (ou retorna) o registro do usuário logado. O clerkId vem do token,
// nunca do cliente, então ninguém consegue criar um perfil em nome de outro.
export const createUser = mutation({
  args: {
    email: v.optional(v.string()),
    name: v.optional(v.string()),
    profileImage: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const identity = await requireIdentity(ctx);

    const existingUser = await ctx.db
      .query("users")
      .withIndex("by_clerkId", (q) => q.eq("clerkId", identity.subject))
      .first();

    if (existingUser) {
      return existingUser._id;
    }

    return await ctx.db.insert("users", {
      clerkId: identity.subject,
      email: identity.email ?? args.email ?? "",
      name: identity.name ?? args.name ?? "Usuário",
      profileImage: identity.pictureUrl ?? args.profileImage,
      createdAt: Date.now(),
      updatedAt: Date.now(),
    });
  },
});

// Perfil completo do usuário logado (ou null se não logado / ainda não criado).
export const getCurrentUser = query({
  args: {},
  handler: async (ctx) => {
    return await getCurrentUserOrNull(ctx);
  },
});

// Perfil público de outro usuário. Nunca inclui e-mail, telefone nem
// preferências: o contato do adotante só chega ao doador pela solicitação
// aprovada (applications.getApplicantContact), e o do doador não é mostrado.
export const getUserById = query({
  args: { id: v.id("users") },
  handler: async (ctx, args) => {
    const viewer = await getCurrentUserOrNull(ctx);
    if (!viewer) return null;

    const target = await ctx.db.get(args.id);
    if (!target) return null;

    return {
      _id: target._id,
      _creationTime: target._creationTime,
      name: target.name,
      profileImage: target.profileImage,
      bio: target.bio,
      location: target.location,
      createdAt: target.createdAt,
    };
  },
});

// Atualiza o perfil do usuário logado.
export const updateUser = mutation({
  args: {
    name: v.optional(v.string()),
    profileImage: v.optional(v.string()),
    bio: v.optional(v.string()),
    location: v.optional(v.string()),
    phone: v.optional(v.string()),
    preferences: v.optional(preferencesValidator),
  },
  handler: async (ctx, args) => {
    const user = await requireUser(ctx);
    return await ctx.db.patch(user._id, {
      ...args,
      updatedAt: Date.now(),
    });
  },
});

// Exclui o usuário logado e todos os dados ligados a ele.
export const deleteUser = mutation({
  args: {},
  handler: async (ctx) => {
    const user = await requireUser(ctx);
    const userId = user._id;

    // deletar solicitações feitas pelo usuário
    const userApplications = await ctx.db
      .query("adoptionApplications")
      .withIndex("by_applicant", (q) => q.eq("applicantId", userId))
      .collect();

    for (const application of userApplications) {
      // adoção aprovada em andamento: o pet do doador volta a ficar disponível
      if (application.status === "aprovada") {
        await releasePet(ctx, application.petId);
        const pet = await ctx.db.get(application.petId);
        await notifyUser(ctx, {
          userId: application.ownerId,
          type: "application_canceled",
          title: "Solicitação cancelada",
          message: `${user.name} excluiu a conta e desistiu da adoção de ${pet?.name ?? "o pet"}. O pet voltou a ficar disponível.`,
        });
      }
      await deleteNotificationsAbout(ctx, application._id);
      await ctx.db.delete(application._id);
    }

    // deletar solicitações recebidas pelo usuário
    const ownerApplications = await ctx.db
      .query("adoptionApplications")
      .withIndex("by_owner", (q) => q.eq("ownerId", userId))
      .collect();

    for (const application of ownerApplications) {
      // quem ainda esperava resposta é avisado (sem link: a solicitação some)
      if (OPEN_STATUSES.includes(application.status)) {
        const pet = await ctx.db.get(application.petId);
        await notifyUser(ctx, {
          userId: application.applicantId,
          type: "application_closed",
          title: "Solicitação encerrada",
          message: closedMessage("pet_removido", pet?.name ?? "O pet"),
        });
      }
      await deleteNotificationsAbout(ctx, application._id);
      await ctx.db.delete(application._id);
    }

    // deletar pets do usuário (depois das solicitações, que usam o nome do pet)
    const userPets = await ctx.db
      .query("pets")
      .withIndex("by_owner", (q) => q.eq("ownerId", userId))
      .collect();

    for (const pet of userPets) {
      await ctx.db.delete(pet._id);
    }

    // deletar mensagens enviadas
    const sentMessages = await ctx.db
      .query("messages")
      .withIndex("by_sender", (q) => q.eq("senderId", userId))
      .collect();

    for (const message of sentMessages) {
      await ctx.db.delete(message._id);
    }

    // deletar mensagens recebidas
    const receivedMessages = await ctx.db
      .query("messages")
      .withIndex("by_receiver", (q) => q.eq("receiverId", userId))
      .collect();

    for (const message of receivedMessages) {
      await ctx.db.delete(message._id);
    }

    // deletar notificações
    const userNotifications = await ctx.db
      .query("notifications")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .collect();

    for (const notification of userNotifications) {
      await ctx.db.delete(notification._id);
    }

    // deletar usuário
    return await ctx.db.delete(userId);
  },
});
