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

// Lê a solicitação e o pet direto do banco.
const state = (t, appId, petId) =>
  t.run(async (ctx) => ({
    app: await ctx.db.get(appId),
    pet: await ctx.db.get(petId),
  }));

const lastNotification = async (t, userId) =>
  (await notificationsOf(t, userId)).at(-1);

const approve = (user, id) =>
  user.as.mutation(api.applications.approveApplication, { id });

describe("aprovar", () => {
  test("aprova, deixa o pet em processo e as outras ficam em espera", async () => {
    const { t, ana, bia, carla, petId } = await seed();
    const biaApp = await apply(bia, petId);
    const carlaApp = await apply(carla, petId);

    await approve(ana, biaApp);

    const { app, pet } = await state(t, biaApp, petId);
    expect(app.status).toBe("aprovada");
    expect(pet).toMatchObject({
      isAvailable: false,
      adoptionState: "em_processo",
    });
    // a da Carla não é rejeitada: só será encerrada se a adoção for confirmada
    expect((await state(t, carlaApp, petId)).app.status).toBe("pendente");
    expect(await lastNotification(t, bia.id)).toMatchObject({
      type: "application_approved",
      relatedId: biaApp,
    });
    expect(await notificationsOf(t, carla.id)).toHaveLength(0);
  });

  test("só uma aprovada por vez e ninguém novo se candidata", async () => {
    const { t, ana, bia, carla, petId } = await seed();
    const biaApp = await apply(bia, petId);
    const carlaApp = await apply(carla, petId);
    await approve(ana, biaApp);

    await expect(approve(ana, carlaApp)).rejects.toThrow(
      "já tem uma solicitação aprovada",
    );
    const dani = await createUser(t, "dani");
    await expect(apply(dani, petId)).rejects.toThrow("não está disponível");
  });

  test("só o dono do pet aprova ou rejeita", async () => {
    const { bia, carla, petId } = await seed();
    const biaApp = await apply(bia, petId);

    for (const user of [bia, carla]) {
      await expect(approve(user, biaApp)).rejects.toThrow("Sem permissão");
      await expect(
        user.as.mutation(api.applications.rejectApplication, { id: biaApp }),
      ).rejects.toThrow("Sem permissão");
    }
  });
});

describe("rejeitar", () => {
  test("guarda o motivo, avisa o adotante e não mexe no pet", async () => {
    const { t, ana, bia, carla, petId } = await seed();
    const biaApp = await apply(bia, petId);
    const carlaApp = await apply(carla, petId);

    await ana.as.mutation(api.applications.rejectApplication, {
      id: biaApp,
      reason: "  Procuro alguém com quintal  ",
    });

    const { app, pet } = await state(t, biaApp, petId);
    expect(app).toMatchObject({
      status: "rejeitada",
      rejectionReason: "Procuro alguém com quintal",
    });
    expect(pet.isAvailable).toBe(true);
    expect((await state(t, carlaApp, petId)).app.status).toBe("pendente");
    const notif = await lastNotification(t, bia.id);
    expect(notif.type).toBe("application_rejected");
    expect(notif.message).toContain("Procuro alguém com quintal");
  });

  test("sem motivo, não grava o campo; motivo longo demais é recusado", async () => {
    const { t, ana, bia, carla, petId } = await seed();
    const biaApp = await apply(bia, petId);
    const carlaApp = await apply(carla, petId);

    await ana.as.mutation(api.applications.rejectApplication, {
      id: biaApp,
      reason: "   ",
    });
    expect((await state(t, biaApp, petId)).app.rejectionReason).toBeUndefined();

    await expect(
      ana.as.mutation(api.applications.rejectApplication, {
        id: carlaApp,
        reason: "x".repeat(501),
      }),
    ).rejects.toThrow("no máximo 500");
  });

  test("não responde duas vezes", async () => {
    const { ana, bia, petId } = await seed();
    const biaApp = await apply(bia, petId);
    await ana.as.mutation(api.applications.rejectApplication, { id: biaApp });

    await expect(approve(ana, biaApp)).rejects.toThrow("já foi respondida");
  });
});

describe("confirmar adoção", () => {
  test("conclui, marca o pet como adotado e encerra as outras", async () => {
    const { t, ana, bia, carla, petId } = await seed();
    const biaApp = await apply(bia, petId);
    const carlaApp = await apply(carla, petId);
    await approve(ana, biaApp);

    await ana.as.mutation(api.applications.completeAdoption, { id: biaApp });

    const { app, pet } = await state(t, biaApp, petId);
    expect(app.status).toBe("concluida");
    expect(pet).toMatchObject({ isAvailable: false, adoptionState: "adotado" });
    expect((await state(t, carlaApp, petId)).app).toMatchObject({
      status: "encerrada",
      closedReason: "adotado_por_outro",
    });
    expect((await lastNotification(t, bia.id)).type).toBe(
      "application_completed",
    );
    expect(await lastNotification(t, carla.id)).toMatchObject({
      type: "application_closed",
      relatedId: carlaApp,
    });
  });

  test("não mexe nas que já tinham terminado (rejeitada, cancelada)", async () => {
    const { t, ana, bia, carla, petId } = await seed();
    const dani = await createUser(t, "dani");
    const biaApp = await apply(bia, petId);
    const carlaApp = await apply(carla, petId);
    const daniApp = await apply(dani, petId);
    await ana.as.mutation(api.applications.rejectApplication, { id: carlaApp });
    await dani.as.mutation(api.applications.cancelApplication, { id: daniApp });
    const carlaNotifs = (await notificationsOf(t, carla.id)).length;

    await approve(ana, biaApp);
    await ana.as.mutation(api.applications.completeAdoption, { id: biaApp });

    expect((await state(t, carlaApp, petId)).app.status).toBe("rejeitada");
    expect((await state(t, daniApp, petId)).app.status).toBe("cancelada");
    expect(await notificationsOf(t, carla.id)).toHaveLength(carlaNotifs);
  });

  test("só confirma uma aprovada, e só o dono", async () => {
    const { ana, bia, petId } = await seed();
    const biaApp = await apply(bia, petId);

    await expect(
      ana.as.mutation(api.applications.completeAdoption, { id: biaApp }),
    ).rejects.toThrow("solicitação aprovada");
    await approve(ana, biaApp);
    await expect(
      bia.as.mutation(api.applications.completeAdoption, { id: biaApp }),
    ).rejects.toThrow("Sem permissão");
  });
});

describe("a adoção não deu certo", () => {
  test("encerra a aprovada, reabre o pet e as pendentes continuam", async () => {
    const { t, ana, bia, carla, petId } = await seed();
    const biaApp = await apply(bia, petId);
    const carlaApp = await apply(carla, petId);
    await approve(ana, biaApp);

    await ana.as.mutation(api.applications.reportAdoptionFailed, {
      id: biaApp,
    });

    const { app, pet } = await state(t, biaApp, petId);
    expect(app).toMatchObject({
      status: "encerrada",
      closedReason: "nao_deu_certo",
    });
    expect(pet.isAvailable).toBe(true);
    expect(pet.adoptionState).toBeUndefined();
    expect((await lastNotification(t, bia.id)).type).toBe("application_closed");
    // a Carla continua na fila e pode ser aprovada agora
    await approve(ana, carlaApp);
    expect((await state(t, carlaApp, petId)).app.status).toBe("aprovada");
  });

  test("só vale para uma aprovada", async () => {
    const { ana, bia, petId } = await seed();
    const biaApp = await apply(bia, petId);
    await expect(
      ana.as.mutation(api.applications.reportAdoptionFailed, { id: biaApp }),
    ).rejects.toThrow("solicitação aprovada");
  });
});

describe("cancelar (adotante)", () => {
  test("cancela uma pendente e avisa o doador", async () => {
    const { t, ana, bia, petId } = await seed();
    const biaApp = await apply(bia, petId);

    await bia.as.mutation(api.applications.cancelApplication, { id: biaApp });

    expect((await state(t, biaApp, petId)).app.status).toBe("cancelada");
    expect(await lastNotification(t, ana.id)).toMatchObject({
      type: "application_canceled",
      relatedId: biaApp,
    });
  });

  test("cancelar uma aprovada reabre o pet", async () => {
    const { t, ana, bia, petId } = await seed();
    const biaApp = await apply(bia, petId);
    await approve(ana, biaApp);

    await bia.as.mutation(api.applications.cancelApplication, { id: biaApp });

    const { pet } = await state(t, biaApp, petId);
    expect(pet.isAvailable).toBe(true);
    expect(pet.adoptionState).toBeUndefined();
    expect((await lastNotification(t, ana.id)).message).toContain(
      "voltou a ficar disponível",
    );
  });

  test("só o adotante cancela, e não depois de concluída", async () => {
    const { ana, bia, carla, petId } = await seed();
    const biaApp = await apply(bia, petId);

    for (const user of [ana, carla]) {
      await expect(
        user.as.mutation(api.applications.cancelApplication, { id: biaApp }),
      ).rejects.toThrow("Sem permissão");
    }
    await approve(ana, biaApp);
    await ana.as.mutation(api.applications.completeAdoption, { id: biaApp });
    await expect(
      bia.as.mutation(api.applications.cancelApplication, { id: biaApp }),
    ).rejects.toThrow("não pode mais ser cancelada");
  });

  test("depois de cancelar, pode enviar de novo; depois de rejeitada, não", async () => {
    const { ana, bia, carla, petId } = await seed();
    const biaApp = await apply(bia, petId);
    await bia.as.mutation(api.applications.cancelApplication, { id: biaApp });
    const segunda = await apply(bia, petId);
    expect(
      await bia.as.query(api.applications.getApplicationByPetAndApplicant, {
        petId,
      }),
    ).toMatchObject({ _id: segunda, status: "pendente" });

    const carlaApp = await apply(carla, petId);
    await ana.as.mutation(api.applications.rejectApplication, { id: carlaApp });
    await expect(apply(carla, petId)).rejects.toThrow("já enviou");
  });
});

describe("edição do pet durante a adoção", () => {
  test("não deixa marcar como disponível em processo ou adotado", async () => {
    const { ana, bia, petId } = await seed();
    const biaApp = await apply(bia, petId);
    await approve(ana, biaApp);

    const reopen = () =>
      ana.as.mutation(api.pets.updatePet, { id: petId, isAvailable: true });
    await expect(reopen()).rejects.toThrow("em processo de adoção");
    // editar outros campos continua permitido
    await ana.as.mutation(api.pets.updatePet, { id: petId, name: "Novo nome" });

    await ana.as.mutation(api.applications.completeAdoption, { id: biaApp });
    await expect(reopen()).rejects.toThrow("já foi adotado");
  });
});

describe("contato do adotante", () => {
  const contact = (user, id) =>
    user.as.query(api.applications.getApplicantContact, { id });

  test("o doador vê só depois de aprovar, e continua vendo após concluir", async () => {
    const { ana, bia, petId } = await seed();
    await bia.as.mutation(api.users.updateUser, { phone: "11 98888-7777" });
    const biaApp = await apply(bia, petId);

    expect(await contact(ana, biaApp)).toBeNull();
    await approve(ana, biaApp);
    expect(await contact(ana, biaApp)).toEqual({
      email: "bia@exemplo.com",
      phone: "11 98888-7777",
    });
    await ana.as.mutation(api.applications.completeAdoption, { id: biaApp });
    expect((await contact(ana, biaApp)).email).toBe("bia@exemplo.com");
  });

  test("ninguém além do doador vê, nem o próprio adotante por aqui", async () => {
    const { t, ana, bia, carla, petId } = await seed();
    const biaApp = await apply(bia, petId);
    await approve(ana, biaApp);

    expect(await contact(bia, biaApp)).toBeNull();
    expect(await contact(carla, biaApp)).toBeNull();
    expect(
      await t.query(api.applications.getApplicantContact, { id: biaApp }),
    ).toBeNull();
  });

  test("some quando a adoção não deu certo ou foi cancelada", async () => {
    const { ana, bia, carla, petId } = await seed();
    const biaApp = await apply(bia, petId);
    const carlaApp = await apply(carla, petId);

    await approve(ana, biaApp);
    await ana.as.mutation(api.applications.reportAdoptionFailed, {
      id: biaApp,
    });
    expect(await contact(ana, biaApp)).toBeNull();

    await approve(ana, carlaApp);
    await carla.as.mutation(api.applications.cancelApplication, {
      id: carlaApp,
    });
    expect(await contact(ana, carlaApp)).toBeNull();
  });
});

describe("updateApplicationStatus (temporário, até a parte 3)", () => {
  test("aceita = aprovar, rejeitada = rejeitar", async () => {
    const { t, ana, bia, carla, petId } = await seed();
    const biaApp = await apply(bia, petId);
    const carlaApp = await apply(carla, petId);

    await ana.as.mutation(api.applications.updateApplicationStatus, {
      id: biaApp,
      status: "aceita",
    });
    await ana.as.mutation(api.applications.updateApplicationStatus, {
      id: carlaApp,
      status: "rejeitada",
    });

    expect((await state(t, biaApp, petId)).app.status).toBe("aprovada");
    expect((await state(t, carlaApp, petId)).app.status).toBe("rejeitada");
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
