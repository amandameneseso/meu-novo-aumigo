import { mutation, query } from "./_generated/server";
import { v } from "convex/values";
import { getCurrentUserOrNull, requireOwner } from "./lib/auth";

// Não existe mais uma mutation pública para criar notificações: elas são
// criadas pelo servidor (ver lib/notifications.js), dentro de
// createApplication e updateApplicationStatus.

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

// Quantidade de notificações não lidas do usuário logado.
export const getUnreadCount = query({
  args: {},
  handler: async (ctx) => {
    const user = await getCurrentUserOrNull(ctx);
    if (!user) return 0;

    const notifications = await ctx.db
      .query("notifications")
      .withIndex("by_read_status", (q) =>
        q.eq("userId", user._id).eq("isRead", false),
      )
      .collect();

    return notifications.length;
  },
});
