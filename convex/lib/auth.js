import { ConvexError } from "convex/values";

// Identidade do Clerk de quem está chamando (ou null se não estiver logado).
export async function getIdentity(ctx) {
  return await ctx.auth.getUserIdentity();
}

// Exige login. Retorna a identidade do Clerk (identity.subject = clerkId).
export async function requireIdentity(ctx) {
  const identity = await ctx.auth.getUserIdentity();
  if (!identity) {
    throw new ConvexError("Não autenticado");
  }
  return identity;
}

// Registro da tabela `users` de quem está chamando (ou null).
export async function getCurrentUserOrNull(ctx) {
  const identity = await ctx.auth.getUserIdentity();
  if (!identity) return null;

  return await ctx.db
    .query("users")
    .withIndex("by_clerkId", (q) => q.eq("clerkId", identity.subject))
    .first();
}

// Exige login + registro na tabela `users`.
export async function requireUser(ctx) {
  await requireIdentity(ctx);
  const user = await getCurrentUserOrNull(ctx);
  if (!user) {
    throw new ConvexError("Usuário não encontrado");
  }
  return user;
}

// Exige que o usuário logado seja o dono do documento.
// `ownerField` é o campo do documento que guarda o Id<"users"> do dono.
export async function requireOwner(ctx, doc, ownerField = "ownerId") {
  const user = await requireUser(ctx);
  if (!doc) {
    throw new ConvexError("Registro não encontrado");
  }
  if (doc[ownerField] !== user._id) {
    throw new ConvexError("Sem permissão");
  }
  return { user, doc };
}
