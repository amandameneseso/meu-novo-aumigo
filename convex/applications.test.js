import { describe, expect, test } from "vitest";
import { api } from "./_generated/api";
import {
  createUser,
  setupTest,
  validApplication,
  validPet,
} from "./test.setup";

// Ana doa um pet; Bia e Carla querem adotar.
async function seed() {
  const t = setupTest();
  const ana = await createUser(t, "ana");
  const bia = await createUser(t, "bia");
  const carla = await createUser(t, "carla");
  const petId = await ana.as.mutation(api.pets.createPet, validPet());
  return { t, ana, bia, carla, petId };
}

const apply = (user, petId) =>
  user.as.mutation(api.applications.createApplication, {
    petId,
    applicationData: validApplication,
  });

const notificationsOf = (t, userId) =>
  t.run((ctx) =>
    ctx.db
      .query("notifications")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .collect(),
  );

describe("createApplication", () => {
  test("cria pendente e notifica o dono", async () => {
    const { t, ana, bia, petId } = await seed();

    const appId = await apply(bia, petId);
    const app = await t.run((ctx) => ctx.db.get(appId));

    expect(app.status).toBe("pendente");
    expect(app.applicantId).toBe(bia.id);
    expect(app.ownerId).toBe(ana.id);
    const notifs = await notificationsOf(t, ana.id);
    expect(notifs).toHaveLength(1);
    expect(notifs[0].type).toBe("adoption_request");
  });

  test("não deixa adotar o próprio pet", async () => {
    const { ana, petId } = await seed();
    await expect(apply(ana, petId)).rejects.toThrow("seu próprio pet");
  });

  test("não deixa enviar duas vezes para o mesmo pet", async () => {
    const { bia, petId } = await seed();
    await apply(bia, petId);
    await expect(apply(bia, petId)).rejects.toThrow("já enviou");
  });

  test("não deixa se candidatar a pet indisponível", async () => {
    const { ana, bia, petId } = await seed();
    await ana.as.mutation(api.pets.updatePet, {
      id: petId,
      isAvailable: false,
    });
    await expect(apply(bia, petId)).rejects.toThrow("não está disponível");
  });

  test("recusa respostas fora da lista", async () => {
    const { bia, petId } = await seed();
    await expect(
      bia.as.mutation(api.applications.createApplication, {
        petId,
        applicationData: { ...validApplication, livingSpace: "castelo" },
      }),
    ).rejects.toThrow(/validator/i);
  });
});

describe("updateApplicationStatus", () => {
  test("aceitar deixa o pet indisponível e encerra as outras pendentes", async () => {
    const { t, ana, bia, carla, petId } = await seed();
    const biaApp = await apply(bia, petId);
    const carlaApp = await apply(carla, petId);

    await ana.as.mutation(api.applications.updateApplicationStatus, {
      id: biaApp,
      status: "aceita",
    });

    const [pet, b, c] = await t.run(async (ctx) => [
      await ctx.db.get(petId),
      await ctx.db.get(biaApp),
      await ctx.db.get(carlaApp),
    ]);
    expect(pet.isAvailable).toBe(false);
    expect(b.status).toBe("aceita");
    expect(c.status).toBe("rejeitada");
    expect((await notificationsOf(t, bia.id))[0]).toMatchObject({
      title: "Solicitação aceita",
      type: "application_accepted",
    });
    // as outras pendentes recebem o tipo de rejeitada (ícone de "x")
    expect((await notificationsOf(t, carla.id))[0]).toMatchObject({
      title: "Solicitação rejeitada",
      type: "application_rejected",
    });
  });

  test("rejeitar não mexe no pet nem nas outras", async () => {
    const { t, ana, bia, carla, petId } = await seed();
    const biaApp = await apply(bia, petId);
    const carlaApp = await apply(carla, petId);

    await ana.as.mutation(api.applications.updateApplicationStatus, {
      id: biaApp,
      status: "rejeitada",
    });

    const [pet, c] = await t.run(async (ctx) => [
      await ctx.db.get(petId),
      await ctx.db.get(carlaApp),
    ]);
    expect(pet.isAvailable).toBe(true);
    expect(c.status).toBe("pendente");
    expect((await notificationsOf(t, bia.id))[0].type).toBe(
      "application_rejected",
    );
  });

  test("só o dono do pet responde", async () => {
    const { bia, carla, petId } = await seed();
    const biaApp = await apply(bia, petId);

    for (const user of [bia, carla]) {
      await expect(
        user.as.mutation(api.applications.updateApplicationStatus, {
          id: biaApp,
          status: "aceita",
        }),
      ).rejects.toThrow("Sem permissão");
    }
  });

  test("não responde duas vezes", async () => {
    const { ana, bia, petId } = await seed();
    const biaApp = await apply(bia, petId);
    await ana.as.mutation(api.applications.updateApplicationStatus, {
      id: biaApp,
      status: "rejeitada",
    });

    await expect(
      ana.as.mutation(api.applications.updateApplicationStatus, {
        id: biaApp,
        status: "aceita",
      }),
    ).rejects.toThrow("já foi respondida");
  });
});

describe("leitura das solicitações", () => {
  test("só o solicitante e o dono veem a solicitação", async () => {
    const { ana, bia, carla, petId } = await seed();
    const biaApp = await apply(bia, petId);

    const get = (user) =>
      user.as.query(api.applications.getApplicationById, { id: biaApp });
    expect(await get(ana)).not.toBeNull();
    expect(await get(bia)).not.toBeNull();
    expect(await get(carla)).toBeNull();
  });

  test("listas vêm com as mais recentes primeiro", async () => {
    const { ana, bia } = await seed();
    const pet2 = await ana.as.mutation(
      api.pets.createPet,
      validPet({ name: "Segundo" }),
    );
    const pet3 = await ana.as.mutation(
      api.pets.createPet,
      validPet({ name: "Terceiro" }),
    );
    const first = await apply(bia, pet2);
    const second = await apply(bia, pet3);

    const sent = await bia.as.query(
      api.applications.getApplicationsByApplicant,
      {},
    );
    const received = await ana.as.query(
      api.applications.getApplicationsByOwner,
      {},
    );
    expect(sent.map((a) => a._id)).toEqual([second, first]);
    expect(received.map((a) => a._id)).toEqual([second, first]);
  });

  test("listas de enviadas e recebidas são do usuário logado", async () => {
    const { ana, bia, petId } = await seed();
    await apply(bia, petId);

    expect(
      await bia.as.query(api.applications.getApplicationsByApplicant, {}),
    ).toHaveLength(1);
    expect(
      await ana.as.query(api.applications.getApplicationsByOwner, {}),
    ).toHaveLength(1);
    expect(
      await ana.as.query(api.applications.getApplicationsByApplicant, {}),
    ).toHaveLength(0);
  });
});
