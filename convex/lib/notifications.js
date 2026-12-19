// Cria uma notificação. Só é chamada de dentro de outras mutations do
// servidor (nunca diretamente pelo cliente), para que ninguém consiga
// enviar notificações falsas para outros usuários.
export async function notifyUser(
  ctx,
  { userId, type, title, message, relatedId },
) {
  return await ctx.db.insert("notifications", {
    userId,
    type,
    title,
    message,
    relatedId,
    isRead: false,
    createdAt: Date.now(),
  });
}

// Apaga as notificações que apontam para um registro (ex.: uma solicitação),
// para não sobrarem links quebrados quando o pet ou a conta são excluídos.
export async function deleteNotificationsAbout(ctx, relatedId) {
  const notifications = await ctx.db
    .query("notifications")
    .withIndex("by_related", (q) => q.eq("relatedId", relatedId))
    .collect();
  for (const notification of notifications) {
    await ctx.db.delete(notification._id);
  }
}
