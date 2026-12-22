import { describe, expect, test } from "vitest";
import { api } from "./_generated/api";
import {
  createUser,
  setupTest,
  validApplication,
  validPet,
} from "./test.setup";

// Cada solicitação gera uma notificação para a dona do pet (Ana).
async function seed(requests = 2) {
  const t = setupTest();
  const ana = await createUser(t, "ana");
  const bia = await createUser(t, "bia");
  for (let i = 0; i < requests; i++) {
    const petId = await ana.as.mutation(
      api.pets.createPet,
      validPet({ name: `Pet ${i}` }),
    );
    await bia.as.mutation(api.applications.createApplication, {
      petId,
      applicationData: validApplication,
    });
  }
  return { t, ana, bia };
}

describe("notificações", () => {
  test("cada usuário só vê as próprias", async () => {
    const { ana, bia } = await seed();
    expect(
      await ana.as.query(api.notifications.getNotificationsByUser, {}),
    ).toHaveLength(2);
    expect(
      await bia.as.query(api.notifications.getNotificationsByUser, {}),
    ).toHaveLength(0);
    expect(await ana.as.query(api.notifications.getUnreadCount, {})).toBe(2);
  });

  test("contagem de não lidas tem teto de 100", async () => {
    const t = setupTest();
    const ana = await createUser(t, "ana");
    await t.run(async (ctx) => {
      for (let i = 0; i < 105; i++) {
        await ctx.db.insert("notifications", {
          userId: ana.id,
          type: "application_approved",
          title: "t",
          message: "m",
          isRead: false,
          createdAt: i,
        });
      }
    });
    expect(await ana.as.query(api.notifications.getUnreadCount, {})).toBe(100);
  });

  test("marcar como lida: só a destinatária", async () => {
    const { ana, bia } = await seed(1);
    const [notif] = await ana.as.query(
      api.notifications.getNotificationsByUser,
      {},
    );

    await expect(
      bia.as.mutation(api.notifications.markAsRead, { id: notif._id }),
    ).rejects.toThrow("Sem permissão");

    await ana.as.mutation(api.notifications.markAsRead, { id: notif._id });
    expect(await ana.as.query(api.notifications.getUnreadCount, {})).toBe(0);
  });

  test("marcar todas como lidas devolve quantas foram", async () => {
    const { ana, bia } = await seed(3);

    expect(await bia.as.mutation(api.notifications.markAllAsRead, {})).toBe(0);
    expect(await ana.as.mutation(api.notifications.markAllAsRead, {})).toBe(3);
    expect(await ana.as.query(api.notifications.getUnreadCount, {})).toBe(0);
  });

  test("excluir: só a destinatária", async () => {
    const { ana, bia } = await seed(1);
    const [notif] = await ana.as.query(
      api.notifications.getNotificationsByUser,
      {},
    );

    await expect(
      bia.as.mutation(api.notifications.deleteNotification, { id: notif._id }),
    ).rejects.toThrow("Sem permissão");

    await ana.as.mutation(api.notifications.deleteNotification, {
      id: notif._id,
    });
    expect(
      await ana.as.query(api.notifications.getNotificationsByUser, {}),
    ).toHaveLength(0);
  });
});
