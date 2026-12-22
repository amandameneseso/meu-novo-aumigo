import { mutation, query } from "./_generated/server";
import { v } from "convex/values";
import { getCurrentUserOrNull, requireOwner, requireUser } from "./lib/auth";

// Não existe mais uma mutation pública para criar notificações: elas são
// criadas pelo servidor (ver lib/notifications.js), dentro de
// createApplication e as ações do processo de adoção.

// Notificações do usuário logado.
export const getNotificationsByUser = query({
  args: {},
  handler: async (ctx) => {
    const user = await getCurrentUserOrNull(ctx);
    if (!user) return [];

    return await ctx.db
      .query("notifications")
      .withIndex("by_user", (q) => q.eq("userId", user._id))
      .order("desc")
      .collect();
  },
});

// Só o destinatário pode marcar a notificação como lida.
export const markAsRead = mutation({
  args: { id: v.id("notifications") },
  handler: async (ctx, args) => {
    await requireOwner(ctx, await ctx.db.get(args.id), "userId");
    return await ctx.db.patch(args.id, { isRead: true });
  },
});

// Marca todas as notificações não lidas do usuário logado como lidas.
// Retorna quantas foram marcadas. Busca a lista antes de alterar, porque o
// patch muda o próprio campo do índice (isRead). Limite de 1000 por chamada
// para não estourar os limites da transação.
export const markAllAsRead = mutation({
  args: {},
  handler: async (ctx) => {
    const user = await requireUser(ctx);
    const unread = await ctx.db
      .query("notifications")
      .withIndex("by_read_status", (q) =>
        q.eq("userId", user._id).eq("isRead", false),
      )
      .take(1000);
    for (const notification of unread) {
      await ctx.db.patch(notification._id, { isRead: true });
    }
    return unread.length;
  },
});

// Só o destinatário pode excluir a notificação.
export const deleteNotification = mutation({
  args: { id: v.id("notifications") },
  handler: async (ctx, args) => {
    await requireOwner(ctx, await ctx.db.get(args.id), "userId");
    await ctx.db.delete(args.id);
  },
});

// Teto da contagem: acima disso o sininho mostra "99+", então não é preciso
// ler todas as notificações não lidas.
const UNREAD_COUNT_LIMIT = 100;

// Quantidade de notificações não lidas do usuário logado, até UNREAD_COUNT_LIMIT.
export const getUnreadCount = query({
  args: {},
  handler: async (ctx) => {
    const user = await getCurrentUserOrNull(ctx);
    if (!user) return 0;

    const unread = await ctx.db
      .query("notifications")
      .withIndex("by_read_status", (q) =>
        q.eq("userId", user._id).eq("isRead", false),
      )
      .take(UNREAD_COUNT_LIMIT);

    return unread.length;
  },
});
