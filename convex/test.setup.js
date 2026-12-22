// Usado só pelos testes (convex-test). Arquivos com mais de um ponto no nome,
// como este e os *.test.js, não são publicados pelo Convex.
import { convexTest } from "convex-test";
import { api } from "./_generated/api";
import schema from "./schema";

export const modules = import.meta.glob("./**/*.*s");

export function setupTest() {
  return convexTest(schema, modules);
}

// Cria um usuário logado simulado (e o registro dele na tabela users).
export async function createUser(t, subject) {
  const as = t.withIdentity({
    subject,
    name: subject,
    email: `${subject}@exemplo.com`,
  });
  const id = await as.mutation(api.users.createUser, {});
  return { as, id };
}

// Pet com todos os campos obrigatórios válidos.
export function validPet(overrides = {}) {
  return {
    name: "Caramelo",
    type: "cachorro",
    breed: "vira lata",
    age: 3,
    size: "Médio",
    gender: "Macho",
    description: "Dócil e brincalhão",
    images: ["https://abc123.ufs.sh/f/foto.jpg"],
    activityLevel: "Médio",
    goodWithKids: true,
    goodWithPets: true,
    isHouseTrained: true,
    isCastrado: true,
    location: "São Paulo - SP",
    ...overrides,
  };
}

export const validApplication = {
  experience: "some",
  livingSpace: "apartment",
  otherPets: "none",
  reason: "Quero dar um lar",
};
