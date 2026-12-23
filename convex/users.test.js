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

  test("nos próximos logins, atualiza o e-mail e a foto, mas não o nome", async () => {
    const t = setupTest();
    const ana = await createUser(t, "ana");
    await ana.as.mutation(api.users.updateUser, { name: "Ana editada" });

    // a pessoa trocou o e-mail e a foto no Clerk
    const novoLogin = t.withIdentity({
      subject: "ana",
      email: "ana.nova@exemplo.com",
      name: "Ana do Clerk",
      pictureUrl: "https://img.clerk.com/nova.png",
    });
    const id = await novoLogin.mutation(api.users.createUser, {});
    const user = await t.run((ctx) => ctx.db.get(ana.id));

    expect(id).toBe(ana.id);
    expect(user.email).toBe("ana.nova@exemplo.com");
    expect(user.profileImage).toBe("https://img.clerk.com/nova.png");
    expect(user.name).toBe("Ana editada");
  });

  test("o e-mail do token vale mais que o enviado pela página", async () => {
    const t = setupTest();
    const ana = await createUser(t, "ana");

    await ana.as.mutation(api.users.createUser, {
      email: "outra.pessoa@exemplo.com",
    });
    const user = await t.run((ctx) => ctx.db.get(ana.id));

    expect(user.email).toBe("ana@exemplo.com");
  });

  test("recusa quem não está logado", async () => {
    const t = setupTest();
    await expect(t.mutation(api.users.createUser, {})).rejects.toThrow(
      "Não autenticado",
    );
  });
});

describe("getUserById: perfil público", () => {
  test("nunca mostra e-mail, telefone nem preferências", async () => {
    const t = setupTest();
    const ana = await createUser(t, "ana");
    const bia = await createUser(t, "bia");
    await ana.as.mutation(api.users.updateUser, {
      phone: "11 99999-0000",
      preferences: { petType: ["gato"] },
    });
    // mesmo com pet anunciado e solicitação entre as duas
    const petId = await ana.as.mutation(api.pets.createPet, validPet());
    await bia.as.mutation(api.applications.createApplication, {
      petId,
      applicationData: validApplication,
    });

    for (const [viewer, target] of [
      [bia, ana],
      [ana, bia],
    ]) {
      const profile = await viewer.as.query(api.users.getUserById, {
        id: target.id,
      });
      expect(profile.name).toBeDefined();
      expect(profile.email).toBeUndefined();
      expect(profile.phone).toBeUndefined();
      expect(profile.preferences).toBeUndefined();
    }
  });

  test("visitante sem login vê o perfil público, sem contato", async () => {
    const t = setupTest();
    const ana = await createUser(t, "ana");
    await ana.as.mutation(api.users.updateUser, {
      phone: "11 99999-0000",
      location: "Teresina - PI",
    });

    const profile = await t.query(api.users.getUserById, { id: ana.id });

    expect(profile.name).toBe("ana");
    expect(profile.location).toBe("Teresina - PI");
    expect(profile.email).toBeUndefined();
    expect(profile.phone).toBeUndefined();
  });
});

describe("updateUser", () => {
  test("cidade: só da lista do IBGE; vazia apaga; a antiga continua aceita", async () => {
    const t = setupTest();
    const ana = await createUser(t, "ana");
    const location = () =>
      t.run(async (ctx) => (await ctx.db.get(ana.id)).location ?? null);

    await expect(
      ana.as.mutation(api.users.updateUser, { location: "Teresina" }),
    ).rejects.toThrow("Escolha a cidade na lista");

    await ana.as.mutation(api.users.updateUser, { location: "Teresina - PI" });
    expect(await location()).toBe("Teresina - PI");

    await ana.as.mutation(api.users.updateUser, { location: "" });
    expect(await location()).toBeNull(); // campo removido

    // cidade gravada antes da lista: salvar o perfil sem trocá-la funciona
    await t.run((ctx) => ctx.db.patch(ana.id, { location: "Zona Sul" }));
    await ana.as.mutation(api.users.updateUser, {
      location: "Zona Sul",
      bio: "Oi",
    });
    expect(await location()).toBe("Zona Sul");
  });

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
