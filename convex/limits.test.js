import { describe, expect, test } from "vitest";
import { api } from "./_generated/api";
import { normalizePhone } from "./lib/limits";
import {
  createUser,
  setupTest,
  validApplication,
  validPet,
} from "./test.setup";

describe("normalizePhone", () => {
  test("aceita fixo e celular com DDD, com qualquer pontuação e +55", () => {
    expect(normalizePhone("86999998888")).toBe("(86) 99999-8888");
    expect(normalizePhone("(86) 9 9999-8888")).toBe("(86) 99999-8888");
    expect(normalizePhone("+55 86 99999-8888")).toBe("(86) 99999-8888");
    expect(normalizePhone("86 3222-1111")).toBe("(86) 3222-1111");
  });

  test("recusa sem DDD, curto, longo ou celular sem o 9", () => {
    expect(normalizePhone("99999-8888")).toBeNull();
    expect(normalizePhone("86 9999")).toBeNull();
    expect(normalizePhone("86 999998888 1")).toBeNull();
    expect(normalizePhone("86 89999-8888")).toBeNull();
    expect(normalizePhone("01 99999-8888")).toBeNull();
    expect(normalizePhone("abc")).toBeNull();
  });
});

describe("limites de tamanho no servidor", () => {
  test("perfil: nome, bio, localização e telefone", async () => {
    const t = setupTest();
    const ana = await createUser(t, "ana");
    const update = (args) => ana.as.mutation(api.users.updateUser, args);

    await expect(update({ name: "   " })).rejects.toThrow("em branco");
    await expect(update({ name: "a".repeat(81) })).rejects.toThrow(
      "no máximo 80",
    );
    await expect(update({ bio: "a".repeat(501) })).rejects.toThrow(
      "no máximo 500",
    );
    await expect(update({ location: "a".repeat(101) })).rejects.toThrow(
      "no máximo 100",
    );
    await expect(update({ phone: "1234" })).rejects.toThrow(
      "Telefone inválido",
    );

    await update({ bio: "a".repeat(500), phone: "86999998888" });
    let user = await t.run((ctx) => ctx.db.get(ana.id));
    expect(user.phone).toBe("(86) 99999-8888");

    // telefone vazio apaga
    await update({ phone: "" });
    user = await t.run((ctx) => ctx.db.get(ana.id));
    expect(user.phone).toBeUndefined();
  });

  test("pet: nome, raça, descrição e informações médicas", async () => {
    const t = setupTest();
    const ana = await createUser(t, "ana");
    const create = (overrides) =>
      ana.as.mutation(api.pets.createPet, validPet(overrides));

    await expect(create({ name: " " })).rejects.toThrow("em branco");
    await expect(create({ name: "a".repeat(51) })).rejects.toThrow(
      "no máximo 50",
    );
    await expect(create({ breed: "a".repeat(61) })).rejects.toThrow(
      "no máximo 60",
    );
    await expect(create({ description: "a".repeat(2001) })).rejects.toThrow(
      "no máximo 2000",
    );
    await expect(create({ medicalInfo: "a".repeat(1001) })).rejects.toThrow(
      "no máximo 1000",
    );

    const id = await create({ description: "a".repeat(2000) });
    await expect(
      ana.as.mutation(api.pets.updatePet, { id, description: "" }),
    ).rejects.toThrow("em branco");
  });

  test("solicitação: motivo obrigatório e textos até 450", async () => {
    const t = setupTest();
    const ana = await createUser(t, "ana");
    const bia = await createUser(t, "bia");
    const petId = await ana.as.mutation(api.pets.createPet, validPet());
    const send = (data) =>
      bia.as.mutation(api.applications.createApplication, {
        petId,
        applicationData: { ...validApplication, ...data },
      });

    await expect(send({ reason: "  " })).rejects.toThrow("em branco");
    await expect(send({ reason: "a".repeat(451) })).rejects.toThrow(
      "no máximo 450",
    );
    await expect(send({ references: "a".repeat(451) })).rejects.toThrow(
      "no máximo 450",
    );
    await expect(send({ additionalInfo: "a".repeat(451) })).rejects.toThrow(
      "no máximo 450",
    );
    await send({ reason: "a".repeat(450) });
  });
});
