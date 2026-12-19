import { mutation, query } from "./_generated/server";
import { ConvexError, v } from "convex/values";
import { getCurrentUserOrNull, requireOwner, requireUser } from "./lib/auth";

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

function assertValidImages(images) {
  if (images && !images.every(isAllowedImageUrl)) {
    throw new ConvexError("Imagem inválida: envie as fotos pelo formulário");
  }
}

export const createPet = mutation({
  args: {
    name: v.string(),
    type: v.string(),
    breed: v.string(),
    age: v.number(),
    size: v.string(),
    gender: v.string(),
    description: v.string(),
    images: v.array(v.string()),
    activityLevel: v.string(),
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
    assertValidImages(args.images);
    return await ctx.db.insert("pets", {
      ...args,
      ownerId: user._id,
      isAvailable: true,
      createdAt: Date.now(),
      updatedAt: Date.now(),
    });
  },
});

export const getAllPets = query({
  handler: async (ctx, args) => {
    return await ctx.db
      .query("pets")
      .withIndex("by_availability", (q) => q.eq("isAvailable", true))
      .collect();
  },
});

export const getFilteredPets = query({
  args: {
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
    let pets = await ctx.db
      .query("pets")
      .withIndex("by_availability", (q) => q.eq("isAvailable", true))
      .collect();

    // Aplicar termo de pesquisa
    if (args.searchTerm) {
      const searchLower = args.searchTerm.toLowerCase();

      pets = pets.filter(
        (pet) =>
          pet.name.toLowerCase().includes(searchLower) ||
          pet.breed.toLowerCase().includes(searchLower) ||
          pet.description.toLowerCase().includes(searchLower) ||
          pet.type.toLowerCase().includes(searchLower),
      );
    }

    // Aplicar filtros
    const { filters } = args;

    if (filters.type) {
      pets = pets.filter((pet) => pet.type === filters.type);
    }

    if (filters.size) {
      pets = pets.filter((pet) => pet.size === filters.size);
    }

    if (filters.gender) {
      pets = pets.filter((pet) => pet.gender === filters.gender);
    }

    if (filters.activityLevel) {
      pets = pets.filter((pet) => pet.activityLevel === filters.activityLevel);
    }

    if (filters.goodWithKids) {
      const value = filters.goodWithKids === "true";
      pets = pets.filter((pet) => pet.goodWithKids === value);
    }

    if (filters.goodWithPets) {
      const value = filters.goodWithPets === "true";
      pets = pets.filter((pet) => pet.goodWithPets === value);
    }

    if (filters.isHouseTrained) {
      const value = filters.isHouseTrained === "true";
      pets = pets.filter((pet) => pet.isHouseTrained === value);
    }

    if (filters.isCastrado) {
      const value = filters.isCastrado === "true";
      pets = pets.filter((pet) => pet.isCastrado === value);
    }

    if (filters.location) {
      pets = pets.filter((pet) =>
        pet.location.toLowerCase().includes(filters.location.toLowerCase()),
      );
    }

    if (filters.age) {
      pets = pets.filter((pet) => {
        switch (filters.age) {
          case "filhote":
            return pet.age <= 2;
          case "jovem":
            return pet.age >= 3 && pet.age <= 7;
          case "adulto":
            return pet.age >= 8;
          default:
            return true;
        }
      });
    }

    return pets;
  },
});

export const getRecommendedPets = query({
  args: {},
  handler: async (ctx) => {
    // usuário e preferências vêm do servidor, não do cliente
    const user = await getCurrentUserOrNull(ctx);
    if (!user) return [];

    let pets = await ctx.db
      .query("pets")
      .withIndex("by_availability", (q) => q.eq("isAvailable", true))
      .collect();

    // filtrar animais de estimação pertencentes ao usuário
    pets = pets.filter((pet) => pet.ownerId !== user._id);

    // se não houver preferências, retornar todos os animais disponíveis
    if (!user.preferences) {
      return pets.slice(0, 12);
    }

    const { petType, size, age, activityLevel } = user.preferences;

    if (petType && petType.length > 0) {
      pets = pets.filter((pet) => petType.includes(pet.type));
    }

    if (size && size.length > 0) {
      pets = pets.filter((pet) => size.includes(pet.size));
    }

    if (activityLevel) {
      pets = pets.filter((pet) => pet.activityLevel === activityLevel);
    }

    if (age && age.length > 0) {
      pets = pets.filter((pet) => {
        return age.some((ageRange) => {
          switch (ageRange) {
            case "filhote":
              return pet.age <= 2;
            case "jovem":
              return pet.age >= 3 && pet.age <= 7;
            case "adulto":
              return pet.age >= 8;
            default:
              return true;
          }
        });
      });
    }

    // se não houver preferências, retornar animais aleatórios
    if (pets.length === 0) {
      pets = await ctx.db
        .query("pets")
        .withIndex("by_availability", (q) => q.eq("isAvailable", true))
        .collect();
      pets = pets.filter((pet) => pet.ownerId !== user._id);
    }

    return pets.slice(0, 12);
  },
});

export const getPetsByOwner = query({
  args: { ownerId: v.id("users") },
  handler: async (ctx, args) => {
    return await ctx.db
      .query("pets")
      .withIndex("by_owner", (q) => q.eq("ownerId", args.ownerId))
      .collect();
  },
});

export const getPetById = query({
  args: { id: v.id("pets") },
  handler: async (ctx, args) => {
    return await ctx.db.get(args.id);
  },
});

export const updatePet = mutation({
  args: {
    id: v.id("pets"),
    name: v.optional(v.string()),
    type: v.optional(v.string()),
    breed: v.optional(v.string()),
    age: v.optional(v.number()),
    size: v.optional(v.string()),
    gender: v.optional(v.string()),
    description: v.optional(v.string()),
    images: v.optional(v.array(v.string())),
    isAvailable: v.optional(v.boolean()),
    activityLevel: v.optional(v.string()),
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
    await requireOwner(ctx, await ctx.db.get(id));
    assertValidImages(updateData.images);
    return await ctx.db.patch(id, {
      ...updateData,
      updatedAt: Date.now(),
    });
  },
});

export const deletePet = mutation({
  args: { id: v.id("pets") },
  handler: async (ctx, args) => {
    // só o dono pode excluir o pet
    await requireOwner(ctx, await ctx.db.get(args.id));
    return await ctx.db.delete(args.id);
  },
});
