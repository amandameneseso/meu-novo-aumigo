// Cria uma notificação. Só é chamada de dentro de outras mutations do
// servidor (nunca diretamente pelo cliente), para que ninguém consiga
// enviar notificações falsas para outros usuários.
export async function notifyUser(ctx, { userId, type, title, message, relatedId }) {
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
