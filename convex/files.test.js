import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { api } from "./_generated/api";
import { fileKeyFromUrl } from "./lib/files";
import {
  createUser,
  setupTest,
  validApplication,
  validPet,
} from "./test.setup";

// token falso no mesmo formato do UploadThing (base64 de um JSON)
const FAKE_TOKEN = btoa(JSON.stringify({ apiKey: "sk_test_falsa" }));
const foto = (name) => `https://abc123.ufs.sh/f/${name}`;

let fetchMock;
beforeEach(() => {
  vi.useFakeTimers();
  vi.stubEnv("UPLOADTHING_TOKEN", FAKE_TOKEN);
  fetchMock = vi.fn(async () =>
    Response.json({ success: true, deletedCount: 1 }),
  );
  vi.stubGlobal("fetch", fetchMock);
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

// chaves enviadas ao UploadThing em todas as chamadas
function deletedKeys() {
  return fetchMock.mock.calls.flatMap(([url, init]) => {
    expect(url).toBe("https://api.uploadthing.com/v6/deleteFiles");
    expect(init.headers["x-uploadthing-api-key"]).toBe("sk_test_falsa");
    return JSON.parse(init.body).fileKeys;
  });
}

describe("fileKeyFromUrl", () => {
  test("só reconhece URLs do UploadThing", () => {
    expect(fileKeyFromUrl("https://abc123.ufs.sh/f/xyz.jpg")).toBe("xyz.jpg");
    expect(fileKeyFromUrl("https://utfs.io/f/xyz.jpg")).toBe("xyz.jpg");
    expect(fileKeyFromUrl("https://images.unsplash.com/f/xyz.jpg")).toBeNull();
    expect(fileKeyFromUrl("https://ufs.sh.golpe.com/f/xyz.jpg")).toBeNull();
    expect(fileKeyFromUrl("não é url")).toBeNull();
  });
});

describe("fotos apagadas do UploadThing", () => {
  test("ao excluir o pet", async () => {
    const t = setupTest();
    const ana = await createUser(t, "ana");
    const id = await ana.as.mutation(
      api.pets.createPet,
      validPet({ images: [foto("a.jpg"), foto("b.jpg")] }),
    );

    await ana.as.mutation(api.pets.deletePet, { id });
    await t.finishAllScheduledFunctions(vi.runAllTimers);

    expect(deletedKeys().sort()).toEqual(["a.jpg", "b.jpg"]);
  });

  test("ao remover fotos na edição, só as removidas", async () => {
    const t = setupTest();
    const ana = await createUser(t, "ana");
    const id = await ana.as.mutation(
      api.pets.createPet,
      validPet({ images: [foto("a.jpg"), foto("b.jpg")] }),
    );

    await ana.as.mutation(api.pets.updatePet, {
      id,
      images: [foto("b.jpg"), foto("c.jpg")],
    });
    // editar outro campo não mexe nas fotos
    await ana.as.mutation(api.pets.updatePet, { id, name: "Outro nome" });
    await t.finishAllScheduledFunctions(vi.runAllTimers);

    expect(deletedKeys()).toEqual(["a.jpg"]);
  });

  test("ao excluir a conta, as fotos de todos os pets", async () => {
    const t = setupTest();
    const ana = await createUser(t, "ana");
    await ana.as.mutation(
      api.pets.createPet,
      validPet({ images: [foto("a.jpg")] }),
    );
    await ana.as.mutation(
      api.pets.createPet,
      validPet({ images: [foto("b.jpg")] }),
    );

    await ana.as.mutation(api.users.deleteUser, {});
    await t.finishAllScheduledFunctions(vi.runAllTimers);

    expect(deletedKeys().sort()).toEqual(["a.jpg", "b.jpg"]);
  });

  test("não apaga foto que outro pet ainda usa", async () => {
    const t = setupTest();
    const ana = await createUser(t, "ana");
    const bia = await createUser(t, "bia");
    const id = await ana.as.mutation(
      api.pets.createPet,
      validPet({ images: [foto("compartilhada.jpg"), foto("so-dela.jpg")] }),
    );
    await bia.as.mutation(
      api.pets.createPet,
      validPet({ images: [foto("compartilhada.jpg")] }),
    );

    await ana.as.mutation(api.pets.deletePet, { id });
    await t.finishAllScheduledFunctions(vi.runAllTimers);

    expect(deletedKeys()).toEqual(["so-dela.jpg"]);
  });

  test("ignora fotos de fora do UploadThing", async () => {
    const t = setupTest();
    const ana = await createUser(t, "ana");
    const id = await ana.as.mutation(api.pets.createPet, validPet());
    // o cadastro só aceita fotos do UploadThing; dados antigos ou de
    // exemplo podem ter outras (ex.: os pets de teste)
    await t.run((ctx) =>
      ctx.db.patch(id, { images: ["https://images.unsplash.com/photo-1.jpg"] }),
    );

    await ana.as.mutation(api.pets.deletePet, { id });
    await t.finishAllScheduledFunctions(vi.runAllTimers);

    expect(fetchMock).not.toHaveBeenCalled();
  });

  test("aceita o token com aspas em volta, como no .env.local", async () => {
    vi.stubEnv("UPLOADTHING_TOKEN", `'${FAKE_TOKEN}'`);
    const t = setupTest();
    const ana = await createUser(t, "ana");
    const id = await ana.as.mutation(api.pets.createPet, validPet());

    await ana.as.mutation(api.pets.deletePet, { id });
    await t.finishAllScheduledFunctions(vi.runAllTimers);

    expect(deletedKeys()).toEqual(["foto.jpg"]);
  });

  test("sem UPLOADTHING_TOKEN no Convex, não chama o UploadThing", async () => {
    vi.stubEnv("UPLOADTHING_TOKEN", "");
    const t = setupTest();
    const ana = await createUser(t, "ana");
    const id = await ana.as.mutation(api.pets.createPet, validPet());

    await ana.as.mutation(api.pets.deletePet, { id });
    await t.finishAllScheduledFunctions(vi.runAllTimers);

    expect(fetchMock).not.toHaveBeenCalled();
  });

  test("solicitações e o resto da exclusão continuam funcionando", async () => {
    const t = setupTest();
    const ana = await createUser(t, "ana");
    const bia = await createUser(t, "bia");
    const petId = await ana.as.mutation(api.pets.createPet, validPet());
    await bia.as.mutation(api.applications.createApplication, {
      petId,
      applicationData: validApplication,
    });

    await ana.as.mutation(api.pets.deletePet, { id: petId });
    await t.finishAllScheduledFunctions(vi.runAllTimers);

    const pet = await t.run((ctx) => ctx.db.get(petId));
    expect(pet).toBeNull();
    expect(deletedKeys()).toEqual(["foto.jpg"]);
  });
});
