import { ConvexError, v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { getCurrentUserOrNull, requireIdentity, requireUser } from "./lib/auth";
import { scheduleFileDeletion } from "./lib/files";
import {
  assertMaxLength,
  assertNotBlank,
  LIMITS,
  normalizePhone,
} from "./lib/limits";

import { preferences as preferencesValidator } from "./lib/validators";
import { deleteNotificationsAbout, notifyUser } from "./lib/notifications";
import { OPEN_STATUSES, closedMessage, releasePet } from "./lib/adoption";
import { isValidCity } from "./lib/cities";

// Cria o registro do usuário logado no primeiro acesso e, nos seguintes,
// mantém o e-mail e a foto iguais aos do Clerk (o e-mail é o contato que o
// doador recebe). O nome não é sobrescrito: ele pode ser editado em
// Configurações. O clerkId vem do token, nunca do cliente, então ninguém
// consegue criar ou alterar o perfil de outra pessoa.
export const createUser = mutation({
  args: {
    email: v.optional(v.string()),
    name: v.optional(v.string()),
    profileImage: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const identity = await requireIdentity(ctx);
    // o token do Clerk tem prioridade; os argumentos vêm do mesmo login
    const email = identity.email ?? args.email;
    const profileImage = identity.pictureUrl ?? args.profileImage;

    const existingUser = await ctx.db
      .query("users")
      .withIndex("by_clerkId", (q) => q.eq("clerkId", identity.subject))
      .first();

    if (existingUser) {
      const changes = {};
      if (email && email !== existingUser.email) changes.email = email;
      if (profileImage && profileImage !== existingUser.profileImage) {
        changes.profileImage = profileImage;
      }
      if (Object.keys(changes).length > 0) {
        await ctx.db.patch(existingUser._id, {
          ...changes,
          updatedAt: Date.now(),
        });
      }
      return existingUser._id;
    }

    return await ctx.db.insert("users", {
      clerkId: identity.subject,
      email: email ?? "",
      // o nome vem do Clerk; cortado no limite em vez de recusar o login
      name: (identity.name ?? args.name ?? "Usuário").slice(0, LIMITS.userName),
      profileImage,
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
// Perfil público: aberto também para visitantes sem login, porque a página
// do pet (pública) mostra quem está doando. Só nome, foto, bio e cidade;
// e-mail, telefone e preferências nunca saem daqui.
export const getUserById = query({
  // o id vem do endereço da página: um link malformado devolve null (a
  // página mostra "indisponível") em vez de erro de validação
  args: { id: v.string() },
  handler: async (ctx, args) => {
    const id = ctx.db.normalizeId("users", args.id);
    const target = id ? await ctx.db.get(id) : null;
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
    assertNotBlank(args.name, "O nome");
    assertMaxLength(args.name, LIMITS.userName, "O nome");
    assertMaxLength(args.location, LIMITS.userLocation, "A localização");
    // cidade da lista do IBGE ou vazia; uma cidade antiga em texto livre
    // continua aceita enquanto não for trocada
    if (
      args.location &&
      args.location !== user.location &&
      !isValidCity(args.location)
    ) {
      throw new ConvexError(
        'Escolha a cidade na lista, no formato "Cidade - UF" (ex.: Teresina - PI).',
      );
    }
    assertMaxLength(args.bio, LIMITS.bio, "A bio");

    const changes = { ...args };
    if (args.location === "") changes.location = undefined; // apagar a cidade
    if (args.phone !== undefined) {
      if (args.phone.trim() === "") {
        changes.phone = undefined; // apagar o telefone
      } else {
        changes.phone = normalizePhone(args.phone);
        if (!changes.phone) {
          throw new ConvexError(
            "Telefone inválido. Use o DDD e o número, ex.: (86) 99999-9999.",
          );
        }
      }
    }

    return await ctx.db.patch(user._id, {
      ...changes,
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
    // fotos dos pets (e a do perfil, se tiver sido enviada pelo UploadThing)
    await scheduleFileDeletion(ctx, [
      ...userPets.flatMap((pet) => pet.images),
      user.profileImage,
    ]);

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
