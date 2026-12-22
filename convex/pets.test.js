import { describe, expect, test } from "vitest";
import { api } from "./_generated/api";
import {
  createUser,
  setupTest,
  validApplication,
  validPet,
} from "./test.setup";

// Cadastra vários pets, trocando de dona a cada 5: o limite de cadastros
// (convex/lib/rateLimits.js) é de 5 seguidos por pessoa.
async function createManyPets(t, overridesList) {
  let owner;
  for (const [i, overrides] of overridesList.entries()) {
    if (i % 5 === 0) owner = await createUser(t, `dona${i / 5}`);
    await owner.as.mutation(api.pets.createPet, validPet(overrides));
  }
}

const emptyFilters = {
  type: "",
  breed: "",
  size: "",
  age: "",
  gender: "",
  activityLevel: "",
  goodWithKids: "",
  goodWithPets: "",
  isHouseTrained: "",
  isCastrado: "",
  location: "",
};

describe("createPet", () => {
  test("cria o pet com o usuário logado como dono", async () => {
    const t = setupTest();
    const ana = await createUser(t, "ana");

    const petId = await ana.as.mutation(api.pets.createPet, validPet());
    const pet = await t.run((ctx) => ctx.db.get(petId));

    expect(pet.ownerId).toBe(ana.id);
    expect(pet.isAvailable).toBe(true);
    expect(pet.searchText).toContain("Caramelo");
  });

  test("recusa quem não está logado", async () => {
    const t = setupTest();
    await expect(t.mutation(api.pets.createPet, validPet())).rejects.toThrow(
      "Não autenticado",
    );
  });

  test("recusa valores fora da lista (tipo, tamanho, gênero)", async () => {
    const t = setupTest();
    const ana = await createUser(t, "ana");

    for (const invalid of [
      { type: "dragão" },
      { type: "aves" },
      { size: "Gigante" },
      { gender: "male" },
      { activityLevel: "" },
    ]) {
      await expect(
        ana.as.mutation(api.pets.createPet, validPet(invalid)),
      ).rejects.toThrow(/validator/i);
    }
  });

  test("recusa fotos que não são do UploadThing", async () => {
    const t = setupTest();
    const ana = await createUser(t, "ana");

    for (const url of [
      "https://qualquer-site.com/foto.jpg",
      "http://abc.ufs.sh/f/foto.jpg",
      "não é url",
    ]) {
      await expect(
        ana.as.mutation(api.pets.createPet, validPet({ images: [url] })),
      ).rejects.toThrow("Imagem inválida");
    }
  });
});

test("aceita até 5 fotos e recusa 6, ao criar e ao editar", async () => {
  const t = setupTest();
  const ana = await createUser(t, "ana");
  const fotos = (n) =>
    Array.from({ length: n }, (_, i) => `https://abc.ufs.sh/f/${i}.jpg`);

  const petId = await ana.as.mutation(
    api.pets.createPet,
    validPet({ images: fotos(5) }),
  );
  await expect(
    ana.as.mutation(api.pets.createPet, validPet({ images: fotos(6) })),
  ).rejects.toThrow("No máximo 5 fotos");
  await expect(
    ana.as.mutation(api.pets.updatePet, { id: petId, images: fotos(6) }),
  ).rejects.toThrow("No máximo 5 fotos");
});

describe("updatePet / deletePet", () => {
  test("o dono edita e o texto de busca é atualizado", async () => {
    const t = setupTest();
    const ana = await createUser(t, "ana");
    const petId = await ana.as.mutation(api.pets.createPet, validPet());

    await ana.as.mutation(api.pets.updatePet, {
      id: petId,
      name: "Paçoca",
      isAvailable: false,
    });
    const pet = await t.run((ctx) => ctx.db.get(petId));

    expect(pet.name).toBe("Paçoca");
    expect(pet.isAvailable).toBe(false);
    expect(pet.searchText).toContain("Paçoca");
  });

  test("outra pessoa não edita nem exclui", async () => {
    const t = setupTest();
    const ana = await createUser(t, "ana");
    const bia = await createUser(t, "bia");
    const petId = await ana.as.mutation(api.pets.createPet, validPet());

    await expect(
      bia.as.mutation(api.pets.updatePet, { id: petId, name: "Roubado" }),
    ).rejects.toThrow("Sem permissão");
    await expect(
      bia.as.mutation(api.pets.deletePet, { id: petId }),
    ).rejects.toThrow("Sem permissão");

    const pet = await t.run((ctx) => ctx.db.get(petId));
    expect(pet.name).toBe("Caramelo");
  });

  test("o dono exclui", async () => {
    const t = setupTest();
    const ana = await createUser(t, "ana");
    const petId = await ana.as.mutation(api.pets.createPet, validPet());

    await ana.as.mutation(api.pets.deletePet, { id: petId });

    expect(await t.run((ctx) => ctx.db.get(petId))).toBeNull();
  });

  test("excluir o pet mantém as solicitações e apaga as notificações delas", async () => {
    const t = setupTest();
    const ana = await createUser(t, "ana");
    const bia = await createUser(t, "bia");
    const petId = await ana.as.mutation(api.pets.createPet, validPet());
    const outroPet = await ana.as.mutation(api.pets.createPet, validPet());
    const appId = await bia.as.mutation(api.applications.createApplication, {
      petId,
      applicationData: validApplication,
    });
    await bia.as.mutation(api.applications.createApplication, {
      petId: outroPet,
      applicationData: validApplication,
    });

    await ana.as.mutation(api.pets.deletePet, { id: petId });

    const [application, notifications] = await t.run(async (ctx) => [
      await ctx.db.get(appId),
      await ctx.db.query("notifications").collect(),
    ]);
    // a solicitação continua como histórico, encerrada por "pet removido"
    expect(application).toMatchObject({
      status: "encerrada",
      closedReason: "pet_removido",
    });
    expect(
      await bia.as.query(api.applications.getApplicationById, { id: appId }),
    ).not.toBeNull();
    // a notificação antiga ("nova solicitação", para a ana) some; ficam a do
    // outro pet e o aviso novo de encerramento para a bia
    const about = notifications.filter((n) => n.relatedId === appId);
    expect(notifications).toHaveLength(2);
    expect(about).toHaveLength(1);
    expect(about[0]).toMatchObject({
      userId: bia.id,
      type: "application_closed",
    });
  });
});

describe("getFilteredPets", () => {
  async function seed() {
    const t = setupTest();
    const ana = await createUser(t, "ana");
    await ana.as.mutation(
      api.pets.createPet,
      validPet({ name: "Thor", breed: "Labrador", age: 1 }),
    );
    await ana.as.mutation(
      api.pets.createPet,
      validPet({ name: "Mia", type: "gato", breed: "Siamês", age: 9 }),
    );
    const adotado = await ana.as.mutation(
      api.pets.createPet,
      validPet({ name: "Bob", breed: "Labrador" }),
    );
    await ana.as.mutation(api.pets.updatePet, {
      id: adotado,
      isAvailable: false,
    });
    return { t, ana };
  }

  const search = (t, searchTerm, filters = {}, numItems = 10) =>
    t.query(api.pets.getFilteredPets, {
      paginationOpts: { numItems, cursor: null },
      searchTerm,
      filters: { ...emptyFilters, ...filters },
    });

  test("sem filtros traz só os disponíveis", async () => {
    const { t } = await seed();
    const { page } = await search(t, "");
    expect(page.map((p) => p.name).sort()).toEqual(["Mia", "Thor"]);
  });

  test("busca por texto, inclusive prefixo, e ignora indisponíveis", async () => {
    const { t } = await seed();
    expect((await search(t, "labrador")).page.map((p) => p.name)).toEqual([
      "Thor",
    ]);
    expect((await search(t, "sia")).page.map((p) => p.name)).toEqual(["Mia"]);
  });

  test("filtro de tipo", async () => {
    const { t } = await seed();
    expect(
      (await search(t, "", { type: "gato" })).page.map((p) => p.name),
    ).toEqual(["Mia"]);
  });

  test("filtro de cidade no banco: páginas cheias, com tipo e com busca", async () => {
    const t = setupTest();
    // 3 pets em Teresina intercalados com 6 em São Paulo
    await createManyPets(
      t,
      Array.from({ length: 9 }, (_, i) => ({
        name: `Pet ${i}`,
        type: i === 0 ? "gato" : "cachorro",
        location: i % 3 === 0 ? "Teresina - PI" : "São Paulo - SP",
      })),
    );
    const teresina = { location: "Teresina - PI" };

    // antes, o filtro rodava depois da paginação e a 1ª página vinha com 1
    const first = await search(t, "", teresina, 2);
    expect(first.page).toHaveLength(2);
    expect(first.page.every((p) => p.location === "Teresina - PI")).toBe(true);

    const gatos = await search(t, "", { ...teresina, type: "gato" });
    expect(gatos.page.map((p) => p.name)).toEqual(["Pet 0"]);

    const busca = await search(t, "pet", teresina);
    expect(busca.page).toHaveLength(3);
  });

  test("a cidade tem que ser da lista do IBGE", async () => {
    const t = setupTest();
    const ana = await createUser(t, "ana");
    await expect(
      ana.as.mutation(api.pets.createPet, validPet({ location: "Teresina" })),
    ).rejects.toThrow("Escolha a cidade na lista");

    const id = await ana.as.mutation(api.pets.createPet, validPet());
    await expect(
      ana.as.mutation(api.pets.updatePet, {
        id,
        location: "Cidade Inventada - XX",
      }),
    ).rejects.toThrow("Escolha a cidade na lista");
    await ana.as.mutation(api.pets.updatePet, {
      id,
      location: "Teresina - PI",
    });
    const pet = await t.run((ctx) => ctx.db.get(id));
    expect(pet.location).toBe("Teresina - PI");
  });

  test("faixas de idade: filhote 0-1, adulto 2-7, idoso 8+", async () => {
    const t = setupTest();
    const ana = await createUser(t, "ana");
    for (const age of [0, 1, 2, 7, 8]) {
      await ana.as.mutation(
        api.pets.createPet,
        validPet({ name: `Pet ${age}`, age }),
      );
    }
    const ages = async (range) =>
      (await search(t, "", { age: range })).page.map((p) => p.age).sort();

    expect(await ages("filhote")).toEqual([0, 1]);
    expect(await ages("adulto")).toEqual([2, 7]);
    expect(await ages("idoso")).toEqual([8]);
  });

  test("paginação devolve as páginas sem repetir", async () => {
    const { t } = await seed();
    const first = await search(t, "", {}, 1);
    expect(first.page).toHaveLength(1);
    expect(first.isDone).toBe(false);

    const second = await t.query(api.pets.getFilteredPets, {
      paginationOpts: { numItems: 1, cursor: first.continueCursor },
      searchTerm: "",
      filters: emptyFilters,
    });
    expect(second.page).toHaveLength(1);
    expect(second.page[0]._id).not.toBe(first.page[0]._id);
  });
});

describe("getRecommendedPets", () => {
  test("respeita as preferências e não recomenda os próprios pets", async () => {
    const t = setupTest();
    const ana = await createUser(t, "ana");
    const bia = await createUser(t, "bia");
    await ana.as.mutation(api.pets.createPet, validPet({ name: "Thor" }));
    await ana.as.mutation(
      api.pets.createPet,
      validPet({ name: "Mia", type: "gato" }),
    );
    await bia.as.mutation(api.pets.createPet, validPet({ name: "Da Bia" }));
    await bia.as.mutation(api.users.updateUser, {
      preferences: { petType: ["cachorro"] },
    });

    const recommended = await bia.as.query(api.pets.getRecommendedPets, {});
    expect(recommended.map((p) => p.name)).toEqual(["Thor"]);
  });

  test("preferência de idade usa as mesmas faixas", async () => {
    const t = setupTest();
    const ana = await createUser(t, "ana");
    const bia = await createUser(t, "bia");
    for (const age of [1, 2, 8]) {
      await ana.as.mutation(
        api.pets.createPet,
        validPet({ name: `Pet ${age}`, age }),
      );
    }
    await bia.as.mutation(api.users.updateUser, {
      preferences: { age: ["filhote", "idoso"] },
    });

    const recommended = await bia.as.query(api.pets.getRecommendedPets, {});
    expect(recommended.map((p) => p.age).sort()).toEqual([1, 8]);
  });

  test("valor antigo de faixa de idade é recusado", async () => {
    const t = setupTest();
    const ana = await createUser(t, "ana");
    await expect(
      ana.as.mutation(api.users.updateUser, {
        preferences: { age: ["jovem"] },
      }),
    ).rejects.toThrow(/validator/i);
  });

  test("sem pet compatível, mostra outros disponíveis", async () => {
    const t = setupTest();
    const ana = await createUser(t, "ana");
    const bia = await createUser(t, "bia");
    await ana.as.mutation(api.pets.createPet, validPet({ name: "Thor" }));
    await bia.as.mutation(api.users.updateUser, {
      preferences: { petType: ["gato"] },
    });

    const recommended = await bia.as.query(api.pets.getRecommendedPets, {});
    expect(recommended.map((p) => p.name)).toEqual(["Thor"]);
  });
});

describe("getPetsForSitemap", () => {
  test("só pets disponíveis, só id e data, e funciona sem login", async () => {
    const t = setupTest();
    const ana = await createUser(t, "ana");
    const disponivel = await ana.as.mutation(api.pets.createPet, validPet());
    const indisponivel = await ana.as.mutation(
      api.pets.createPet,
      validPet({ name: "Indisponível" }),
    );
    await t.run((ctx) => ctx.db.patch(indisponivel, { isAvailable: false }));

    const result = await t.query(api.pets.getPetsForSitemap, {});

    expect(result).toHaveLength(1);
    expect(result[0].id).toBe(disponivel);
    expect(Object.keys(result[0]).sort()).toEqual(["id", "updatedAt"]);
  });
});

describe("getLatestPets", () => {
  test("os disponíveis mais recentes, no limite pedido, sem login", async () => {
    const t = setupTest();
    const ana = await createUser(t, "ana");
    const ids = [];
    for (const name of ["Primeiro", "Segundo", "Terceiro"]) {
      ids.push(await ana.as.mutation(api.pets.createPet, validPet({ name })));
    }
    await t.run((ctx) => ctx.db.patch(ids[2], { isAvailable: false }));

    const result = await t.query(api.pets.getLatestPets, { limit: 2 });

    expect(result.map((pet) => pet.name)).toEqual(["Segundo", "Primeiro"]);
  });

  test("limite fora da faixa fica entre 1 e 12", async () => {
    const t = setupTest();
    await createManyPets(
      t,
      Array.from({ length: 13 }, (_, i) => ({ name: `Pet ${i}` })),
    );

    expect(await t.query(api.pets.getLatestPets, { limit: 100 })).toHaveLength(
      12,
    );
    expect(await t.query(api.pets.getLatestPets, { limit: 0 })).toHaveLength(1);
  });
});

describe("dados do card junto com a lista", () => {
  test("cada pet vem com o dono (perfil público) e a solicitação de quem vê", async () => {
    const t = setupTest();
    const ana = await createUser(t, "ana");
    const bia = await createUser(t, "bia");
    await ana.as.mutation(api.users.updateUser, { phone: "11 99999-0000" });
    const thor = await ana.as.mutation(
      api.pets.createPet,
      validPet({ name: "Thor" }),
    );
    await ana.as.mutation(api.pets.createPet, validPet({ name: "Mia" }));
    await bia.as.mutation(api.applications.createApplication, {
      petId: thor,
      applicationData: validApplication,
    });

    const args = {
      searchTerm: "",
      filters: emptyFilters,
      paginationOpts: { numItems: 10, cursor: null },
    };
    const { page } = await bia.as.query(api.pets.getFilteredPets, args);
    const byName = Object.fromEntries(page.map((pet) => [pet.name, pet]));

    expect(byName.Thor.owner.name).toBe("ana");
    expect(byName.Thor.owner.phone).toBeUndefined();
    expect(byName.Thor.owner.email).toBeUndefined();
    expect(byName.Thor.myApplication.status).toBe("pendente");
    expect(byName.Mia.myApplication).toBeNull();

    // visitante: dono sim, solicitação não
    const guest = await t.query(api.pets.getFilteredPets, args);
    expect(guest.page.every((pet) => pet.owner.name === "ana")).toBe(true);
    expect(guest.page.every((pet) => pet.myApplication === null)).toBe(true);
  });

  test("vale também para os pets de um doador", async () => {
    const t = setupTest();
    const ana = await createUser(t, "ana");
    await ana.as.mutation(api.pets.createPet, validPet());

    const pets = await t.query(api.pets.getPetsByOwner, { ownerId: ana.id });

    expect(pets[0].owner.name).toBe("ana");
    expect(pets[0].myApplication).toBeNull();
  });
});

describe("id malformado no endereço", () => {
  test("as consultas da página devolvem null em vez de erro", async () => {
    const t = setupTest();
    const ana = await createUser(t, "ana");
    const petId = await ana.as.mutation(api.pets.createPet, validPet());

    expect(await t.query(api.pets.getPetById, { id: "abc" })).toBeNull();
    expect(await t.query(api.users.getUserById, { id: "abc" })).toBeNull();
    expect(await t.query(api.pets.getPetsByOwner, { ownerId: "abc" })).toEqual(
      [],
    );
    expect(
      await ana.as.query(api.applications.getApplicationById, { id: "abc" }),
    ).toBeNull();
    expect(
      await ana.as.query(api.applications.getApplicantContact, { id: "abc" }),
    ).toBeNull();
    // id de outra tabela também não serve
    expect(await t.query(api.users.getUserById, { id: petId })).toBeNull();
    // e o id certo continua funcionando
    expect((await t.query(api.pets.getPetById, { id: petId }))._id).toBe(petId);
  });
});

describe("limite de envios", () => {
  test("cadastro de pets: 5 seguidos, o 6º espera, e é por pessoa", async () => {
    const t = setupTest();
    const ana = await createUser(t, "ana");
    const bia = await createUser(t, "bia");
    for (let i = 0; i < 5; i++) {
      await ana.as.mutation(api.pets.createPet, validPet());
    }

    await expect(
      ana.as.mutation(api.pets.createPet, validPet()),
    ).rejects.toThrow(/muitos pets em pouco tempo\. Tente de novo em \d+/);
    // outra pessoa não é afetada
    await bia.as.mutation(api.pets.createPet, validPet());
  });

  test("cadastro recusado por outro motivo não gasta o limite", async () => {
    const t = setupTest();
    const ana = await createUser(t, "ana");
    for (let i = 0; i < 5; i++) {
      await expect(
        ana.as.mutation(api.pets.createPet, validPet({ location: "Errada" })),
      ).rejects.toThrow("Escolha a cidade");
    }
    await ana.as.mutation(api.pets.createPet, validPet());
  });

  test("solicitações: 5 seguidas, a 6ª espera", async () => {
    const t = setupTest();
    const bia = await createUser(t, "bia");
    const petIds = [];
    for (let i = 0; i < 2; i++) {
      const dona = await createUser(t, `dona${i}`);
      for (let j = 0; j < 3; j++) {
        petIds.push(await dona.as.mutation(api.pets.createPet, validPet()));
      }
    }
    const send = (petId) =>
      bia.as.mutation(api.applications.createApplication, {
        petId,
        applicationData: validApplication,
      });

    for (const petId of petIds.slice(0, 5)) await send(petId);
    await expect(send(petIds[5])).rejects.toThrow(
      /muitas solicitações em pouco tempo/,
    );
  });
});
