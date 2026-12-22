import { internalMutation, mutation, query } from "./_generated/server";
import { paginationOptsValidator } from "convex/server";
import { ConvexError, v } from "convex/values";
import { getCurrentUserOrNull, requireOwner, requireUser } from "./lib/auth";
import { activityLevel, petGender, petSize, petType } from "./lib/validators";
import { deleteNotificationsAbout } from "./lib/notifications";
import { closeOpenApplicationsForPet } from "./lib/adoption";
import { withCardInfo } from "./lib/petCards";
import { scheduleFileDeletion } from "./lib/files";
import { enforceRateLimit } from "./lib/rateLimits";
import { isValidCity } from "./lib/cities";
import { assertMaxLength, assertNotBlank, LIMITS } from "./lib/limits";

// Texto usado pelo search index "search_text" (o índice busca em um campo só).
function buildSearchText(pet) {
  return [pet.name, pet.breed, pet.type, pet.description]
    .filter(Boolean)
    .join(" ");
}

// Fotos de pets só podem vir do UploadThing (mesma lista do next.config.mjs).
function isAllowedImageUrl(value) {
  let url;
  try {
    url = new URL(value);
  } catch {
    return false;
  }
  return (
    url.protocol === "https:" &&
    (url.hostname.endsWith(".ufs.sh") || url.hostname === "utfs.io")
  );
}

const MAX_PET_IMAGES = 5;

function assertValidImages(images) {
  if (!images) return;
  if (images.length > MAX_PET_IMAGES) {
    throw new ConvexError(`No máximo ${MAX_PET_IMAGES} fotos por pet`);
  }
  if (!images.every(isAllowedImageUrl)) {
    throw new ConvexError("Imagem inválida: envie as fotos pelo formulário");
  }
}

// A cidade vem da lista do IBGE ("Teresina - PI"), o que permite filtrar
// por cidade no banco (getFilteredPets).
function assertValidLocation(location) {
  if (location !== undefined && !isValidCity(location)) {
    throw new ConvexError(
      'Escolha a cidade na lista, no formato "Cidade - UF" (ex.: Teresina - PI).',
    );
  }
}

// Textos do pet: obrigatórios não podem vir em branco, e nenhum passa do
// limite. Num update, campo não enviado (undefined) não é conferido.
function assertValidPetTexts({ name, breed, description, medicalInfo }) {
  assertNotBlank(name, "O nome");
  assertNotBlank(breed, "A raça");
  assertNotBlank(description, "A descrição");
  assertMaxLength(name, LIMITS.petName, "O nome");
  assertMaxLength(breed, LIMITS.breed, "A raça");
  assertMaxLength(description, LIMITS.description, "A descrição");
  assertMaxLength(medicalInfo, LIMITS.medicalInfo, "As informações médicas");
}

export const createPet = mutation({
  args: {
    name: v.string(),
    type: petType,
    breed: v.string(),
    age: v.number(),
    size: petSize,
    gender: petGender,
    description: v.string(),
    images: v.array(v.string()),
    activityLevel,
    goodWithKids: v.boolean(),
    goodWithPets: v.boolean(),
    isHouseTrained: v.boolean(),
    isCastrado: v.boolean(),
    medicalInfo: v.optional(v.string()),
    adoptionFee: v.optional(v.number()),
    location: v.string(),
  },
  handler: async (ctx, args) => {
    // o dono é sempre quem está logado, nunca um id enviado pelo cliente
    const user = await requireUser(ctx);
    await enforceRateLimit(ctx, "createPet", user._id);
    assertValidImages(args.images);
    assertValidLocation(args.location);
    assertValidPetTexts(args);
    return await ctx.db.insert("pets", {
      ...args,
      searchText: buildSearchText(args),
      ownerId: user._id,
      isAvailable: true,
      createdAt: Date.now(),
      updatedAt: Date.now(),
    });
  },
});

// Faixas de idade (em anos inteiros) usadas nos filtros e nas preferências.
// Se mudar, ajuste também os textos em discover/page.jsx e settings/page.jsx.
const AGE_RANGES = {
  filhote: { min: 0, max: 1 },
  adulto: { min: 2, max: 7 },
  idoso: { min: 8, max: Infinity },
};

function matchesAgeRange(petAge, range) {
  const r = AGE_RANGES[range];
  return !r || (petAge >= r.min && petAge <= r.max);
}

// Busca paginada da página Adotar.
// - Com termo de busca: usa o search index "search_text" (busca por palavras,
//   com a última palavra valendo como prefixo: "lab" encontra "Labrador").
// - Sem termo: usa o índice por disponibilidade (e tipo, se filtrado),
//   do mais recente para o mais antigo.
// Os demais filtros rodam no banco com .filter(); só a localização (que é
// "contém o texto") é filtrada depois, então uma página pode vir com menos
// itens que o pedido.
export const getFilteredPets = query({
  args: {
    paginationOpts: paginationOptsValidator,
    searchTerm: v.string(),
    filters: v.object({
      type: v.string(),
      breed: v.string(),
      size: v.string(),
      age: v.string(),
      gender: v.string(),
      activityLevel: v.string(),
      goodWithKids: v.string(),
      goodWithPets: v.string(),
      isHouseTrained: v.string(),
      isCastrado: v.string(),
      location: v.string(),
    }),
  },
  handler: async (ctx, args) => {
    const { filters } = args;
    const searchTerm = args.searchTerm.trim();

    let pets;
    if (searchTerm) {
      pets = ctx.db.query("pets").withSearchIndex("search_text", (q) => {
        let search = q.search("searchText", searchTerm).eq("isAvailable", true);
        if (filters.type) search = search.eq("type", filters.type);
        if (filters.location) search = search.eq("location", filters.location);
        if (filters.size) search = search.eq("size", filters.size);
        if (filters.gender) search = search.eq("gender", filters.gender);
        if (filters.activityLevel) {
          search = search.eq("activityLevel", filters.activityLevel);
        }
        return search;
      });
    } else {
      // a cidade é o filtro mais restrito; com ela, o tipo vira condição abaixo
      const allPets = ctx.db.query("pets");
      pets = (
        filters.location
          ? allPets.withIndex("by_availability_location", (q) =>
              q.eq("isAvailable", true).eq("location", filters.location),
            )
          : filters.type
            ? allPets.withIndex("by_availability_type", (q) =>
                q.eq("isAvailable", true).eq("type", filters.type),
              )
            : allPets.withIndex("by_availability", (q) =>
                q.eq("isAvailable", true),
              )
      ).order("desc");
    }

    // filtros que o índice não cobre, aplicados no banco
    const conditions = [];
    const field = (q, name) => q.field(name);
    if (!searchTerm) {
      if (filters.location && filters.type) {
        conditions.push((q) => q.eq(field(q, "type"), filters.type));
      }
      if (filters.size) {
        conditions.push((q) => q.eq(field(q, "size"), filters.size));
      }
      if (filters.gender) {
        conditions.push((q) => q.eq(field(q, "gender"), filters.gender));
      }
      if (filters.activityLevel) {
        conditions.push((q) =>
          q.eq(field(q, "activityLevel"), filters.activityLevel),
        );
      }
    }
    for (const key of [
      "goodWithKids",
      "goodWithPets",
      "isHouseTrained",
      "isCastrado",
    ]) {
      if (filters[key]) {
        const value = filters[key] === "true";
        conditions.push((q) => q.eq(field(q, key), value));
      }
    }
    const ageRange = AGE_RANGES[filters.age];
    if (ageRange) {
      conditions.push((q) => q.gte(field(q, "age"), ageRange.min));
      if (ageRange.max !== Infinity) {
        conditions.push((q) => q.lte(field(q, "age"), ageRange.max));
      }
    }
    if (conditions.length > 0) {
      pets = pets.filter((q) => q.and(...conditions.map((c) => c(q))));
    }

    // todos os filtros rodam antes da paginação: as páginas vêm cheias
    const result = await pets.paginate(args.paginationOpts);
    return { ...result, page: await withCardInfo(ctx, result.page) };
  },
});

// Até 12 pets recomendados para o usuário logado, de acordo com as
// preferências. Lê no máximo MAX_SCAN pets disponíveis (os mais recentes),
// em vez da tabela inteira.
const MAX_SCAN = 300;
const RECOMMENDED_COUNT = 12;

export const getRecommendedPets = query({
  args: {},
  handler: async (ctx) => {
    // usuário e preferências vêm do servidor, não do cliente
    const user = await getCurrentUserOrNull(ctx);
    if (!user) return [];

    const { petType, size, age, activityLevel } = user.preferences ?? {};
    const matchesPreferences = (pet) =>
      (!petType?.length || petType.includes(pet.type)) &&
      (!size?.length || size.includes(pet.size)) &&
      (!activityLevel || pet.activityLevel === activityLevel) &&
      (!age?.length || age.some((range) => matchesAgeRange(pet.age, range)));

    const recommended = [];
    const fallback = []; // disponíveis de outros donos, caso nada combine
    let scanned = 0;
    for await (const pet of ctx.db
      .query("pets")
      .withIndex("by_availability", (q) => q.eq("isAvailable", true))
      .order("desc")) {
      if (++scanned > MAX_SCAN) break;
      if (pet.ownerId === user._id) continue;
      if (fallback.length < RECOMMENDED_COUNT) fallback.push(pet);
      if (matchesPreferences(pet)) {
        recommended.push(pet);
        if (recommended.length >= RECOMMENDED_COUNT) break;
      }
    }

    return await withCardInfo(
      ctx,
      recommended.length > 0 ? recommended : fallback,
    );
  },
});

export const getPetsByOwner = query({
  // o id vem do endereço da página: um link malformado devolve null (a
  // página mostra "indisponível") em vez de erro de validação
  args: { ownerId: v.string() },
  handler: async (ctx, args) => {
    const ownerId = ctx.db.normalizeId("users", args.ownerId);
    if (!ownerId) return [];
    const pets = await ctx.db
      .query("pets")
      .withIndex("by_owner", (q) => q.eq("ownerId", ownerId))
      .collect();
    return await withCardInfo(ctx, pets);
  },
});

// Pets disponíveis mais recentes, para a página inicial (pública).
const LATEST_PETS_MAX = 12;
export const getLatestPets = query({
  args: { limit: v.optional(v.number()) },
  handler: async (ctx, { limit = 4 }) => {
    const count = Math.min(Math.max(Math.floor(limit), 1), LATEST_PETS_MAX);
    return await ctx.db
      .query("pets")
      .withIndex("by_availability", (q) => q.eq("isAvailable", true))
      .order("desc")
      .take(count);
  },
});

// Pets disponíveis para o sitemap.xml (app/sitemap.js): só o id e a data
// da última mudança, sem nenhum dado do pet ou do dono.
const SITEMAP_MAX_PETS = 1000;
export const getPetsForSitemap = query({
  args: {},
  handler: async (ctx) => {
    const pets = await ctx.db
      .query("pets")
      .withIndex("by_availability", (q) => q.eq("isAvailable", true))
      .order("desc")
      .take(SITEMAP_MAX_PETS);
    return pets.map((pet) => ({ id: pet._id, updatedAt: pet.updatedAt }));
  },
});

export const getPetById = query({
  // o id vem do endereço da página: um link malformado devolve null (a
  // página mostra "indisponível") em vez de erro de validação
  args: { id: v.string() },
  handler: async (ctx, args) => {
    const id = ctx.db.normalizeId("pets", args.id);
    return id ? await ctx.db.get(id) : null;
  },
});

export const updatePet = mutation({
  args: {
    id: v.id("pets"),
    name: v.optional(v.string()),
    type: v.optional(petType),
    breed: v.optional(v.string()),
    age: v.optional(v.number()),
    size: v.optional(petSize),
    gender: v.optional(petGender),
    description: v.optional(v.string()),
    images: v.optional(v.array(v.string())),
    isAvailable: v.optional(v.boolean()),
    activityLevel: v.optional(activityLevel),
    goodWithKids: v.optional(v.boolean()),
    goodWithPets: v.optional(v.boolean()),
    isHouseTrained: v.optional(v.boolean()),
    isCastrado: v.optional(v.boolean()),
    location: v.optional(v.string()),
    medicalInfo: v.optional(v.string()),
    adoptionFee: v.optional(v.number()),
  },
  handler: async (ctx, args) => {
    const { id, ...updateData } = args;
    // só o dono pode editar o pet
    const { doc: pet } = await requireOwner(ctx, await ctx.db.get(id));
    assertValidImages(updateData.images);
    assertValidLocation(updateData.location);
    assertValidPetTexts(updateData);
    // Em processo de adoção ou adotado, a disponibilidade muda só pelos
    // botões da solicitação (aprovar, confirmar, "não deu certo").
    if (pet.adoptionState && updateData.isAvailable === true) {
      throw new ConvexError(
        pet.adoptionState === "adotado"
          ? 'Este pet já foi adotado. Para reabri-lo, use "A adoção não deu certo" na solicitação.'
          : "Este pet está em processo de adoção. Use os botões da solicitação para mudar a situação dele.",
      );
    }
    await ctx.db.patch(id, {
      ...updateData,
      searchText: buildSearchText({ ...pet, ...updateData }),
      updatedAt: Date.now(),
    });
    // fotos removidas no formulário de edição
    if (updateData.images) {
      const kept = new Set(updateData.images);
      await scheduleFileDeletion(
        ctx,
        pet.images.filter((image) => !kept.has(image)),
      );
    }
  },
});

// Preenche searchText nos pets cadastrados antes do search index.
// Rodar uma vez por deployment: npx convex run pets:backfillSearchText
// (em lotes; repetir enquanto retornar isDone: false).
export const backfillSearchText = internalMutation({
  args: { cursor: v.optional(v.union(v.string(), v.null())) },
  handler: async (ctx, args) => {
    const { page, isDone, continueCursor } = await ctx.db
      .query("pets")
      .paginate({ numItems: 200, cursor: args.cursor ?? null });
    let updated = 0;
    for (const pet of page) {
      const searchText = buildSearchText(pet);
      if (pet.searchText !== searchText) {
        await ctx.db.patch(pet._id, { searchText });
        updated++;
      }
    }
    return { updated, isDone, continueCursor };
  },
});

export const deletePet = mutation({
  args: { id: v.id("pets") },
  handler: async (ctx, args) => {
    // só o dono pode excluir o pet
    const { doc: pet } = await requireOwner(ctx, await ctx.db.get(args.id));

    // As solicitações ficam como histórico (a página mostra "pet removido"),
    // mas as notificações antigas sobre elas são apagadas para não levar a
    // links quebrados.
    const applications = await ctx.db
      .query("adoptionApplications")
      .withIndex("by_pet", (q) => q.eq("petId", args.id))
      .collect();
    for (const application of applications) {
      await deleteNotificationsAbout(ctx, application._id);
    }
    // As que estavam em aberto são encerradas, com um aviso novo ao adotante.
    await closeOpenApplicationsForPet(ctx, pet, "pet_removido");

    await ctx.db.delete(args.id);
    await scheduleFileDeletion(ctx, pet.images);
  },
});
