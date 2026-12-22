import { describe, expect, test } from "vitest";
import { api } from "./_generated/api";
import {
  createUser,
  setupTest,
  validApplication,
  validPet,
} from "./test.setup";

describe("createUser", () => {
  test("usa os dados do login e não duplica", async () => {
    const t = setupTest();
    const ana = await createUser(t, "ana");

    const again = await ana.as.mutation(api.users.createUser, {});
    const users = await t.run((ctx) => ctx.db.query("users").collect());

    expect(again).toBe(ana.id);
    expect(users).toHaveLength(1);
    expect(users[0].clerkId).toBe("ana");
    expect(users[0].email).toBe("ana@exemplo.com");
  });

  test("recusa quem não está logado", async () => {
    const t = setupTest();
    await expect(t.mutation(api.users.createUser, {})).rejects.toThrow(
      "Não autenticado",
    );
  });
});

describe("getUserById: quando o contato aparece", () => {
  test("esconde e-mail e telefone de quem não tem relação", async () => {
    const t = setupTest();
    const ana = await createUser(t, "ana");
    const bia = await createUser(t, "bia");

    const profile = await bia.as.query(api.users.getUserById, { id: ana.id });
    expect(profile.name).toBe("ana");
    expect(profile.email).toBeUndefined();
  });

  test("mostra o contato de quem doa pets", async () => {
    const t = setupTest();
    const ana = await createUser(t, "ana");
    const bia = await createUser(t, "bia");
    await ana.as.mutation(api.pets.createPet, validPet());

    const profile = await bia.as.query(api.users.getUserById, { id: ana.id });
    expect(profile.email).toBe("ana@exemplo.com");
  });

  test("mostra o contato do solicitante para a dona do pet", async () => {
    const t = setupTest();
    const ana = await createUser(t, "ana");
    const bia = await createUser(t, "bia");
    const petId = await ana.as.mutation(api.pets.createPet, validPet());
    await bia.as.mutation(api.applications.createApplication, {
      petId,
      applicationData: validApplication,
    });

    const profile = await ana.as.query(api.users.getUserById, { id: bia.id });
    expect(profile.email).toBe("bia@exemplo.com");
  });
});

describe("updateUser", () => {
  test("recusa preferências fora da lista", async () => {
    const t = setupTest();
    const ana = await createUser(t, "ana");
    await expect(
      ana.as.mutation(api.users.updateUser, {
        preferences: { activityLevel: "none" },
      }),
    ).rejects.toThrow(/validator/i);
  });
});

describe("deleteUser", () => {
  test("apaga o usuário e tudo ligado a ele, sem tocar nos outros", async () => {
    const t = setupTest();
    const ana = await createUser(t, "ana");
    const bia = await createUser(t, "bia");
    const anaPet = await ana.as.mutation(api.pets.createPet, validPet());
    const biaPet = await bia.as.mutation(api.pets.createPet, validPet());
    // solicitações nos dois sentidos (geram notificações para ambas)
    await bia.as.mutation(api.applications.createApplication, {
      petId: anaPet,
      applicationData: validApplication,
    });
    await ana.as.mutation(api.applications.createApplication, {
      petId: biaPet,
      applicationData: validApplication,
    });

    await ana.as.mutation(api.users.deleteUser, {});

    const left = await t.run(async (ctx) => ({
      users: await ctx.db.query("users").collect(),
      pets: await ctx.db.query("pets").collect(),
      apps: await ctx.db.query("adoptionApplications").collect(),
      notifs: await ctx.db.query("notifications").collect(),
    }));
    expect(left.users.map((u) => u._id)).toEqual([bia.id]);
    expect(left.pets.map((p) => p._id)).toEqual([biaPet]);
    expect(left.apps).toHaveLength(0);
    // a notificação antiga da bia (sobre a solicitação da ana) foi apagada;
    // fica só o aviso de que o pet da ana saiu do site, sem link
    expect(left.notifs).toHaveLength(1);
    expect(left.notifs[0]).toMatchObject({
      userId: bia.id,
      type: "application_closed",
    });
    expect(left.notifs[0].relatedId).toBeUndefined();
  });

  test("adoção aprovada em andamento: o pet do doador volta a ficar disponível", async () => {
    const t = setupTest();
    const ana = await createUser(t, "ana");
    const bia = await createUser(t, "bia");
    const anaPet = await ana.as.mutation(api.pets.createPet, validPet());
    const appId = await bia.as.mutation(api.applications.createApplication, {
      petId: anaPet,
      applicationData: validApplication,
    });
    await ana.as.mutation(api.applications.approveApplication, { id: appId });

    await bia.as.mutation(api.users.deleteUser, {});

    const [pet, notifs] = await t.run(async (ctx) => [
      await ctx.db.get(anaPet),
      await ctx.db.query("notifications").collect(),
    ]);
    expect(pet.isAvailable).toBe(true);
    expect(pet.adoptionState).toBeUndefined();
    expect(notifs).toHaveLength(1);
    expect(notifs[0]).toMatchObject({
      userId: ana.id,
      type: "application_canceled",
    });
  });
});
