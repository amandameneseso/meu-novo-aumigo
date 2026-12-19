import { internalMutation } from "./_generated/server";

// Migração única (2026-12): corrige valores antigos que ficaram fora das
// listas de convex/lib/validators.js, antes de o schema passar a exigi-las.
// Rodar com: npx convex run migrations:normalizeEnumValues
// Pode ser repetida sem efeito colateral.

const PET_FIXES = {
  type: {
    Cachorro: "cachorro",
    Gato: "gato",
    Aves: "aves",
    Coelho: "coelho",
    Outros: "outros",
  },
  size: { small: "Pequeno", medium: "Médio", large: "Grande" },
  gender: { male: "Macho", female: "Fêmea" },
  activityLevel: { low: "Baixo", medium: "Médio", high: "Alto" },
};

const STATUS_FIXES = {
  pending: "pendente",
  aprovado: "aceita",
  approved: "aceita",
  accepted: "aceita",
  rejected: "rejeitada",
};

export const normalizeEnumValues = internalMutation({
  args: {},
  handler: async (ctx) => {
    const changes = [];

    for await (const pet of ctx.db.query("pets")) {
      const patch = {};
      for (const [field, map] of Object.entries(PET_FIXES)) {
        if (map[pet[field]]) patch[field] = map[pet[field]];
      }
      if (Object.keys(patch).length > 0) {
        await ctx.db.patch(pet._id, patch);
        changes.push({ table: "pets", id: pet._id, patch });
      }
    }

    for await (const app of ctx.db.query("adoptionApplications")) {
      const status = STATUS_FIXES[app.status];
      if (status) {
        await ctx.db.patch(app._id, { status });
        changes.push({ table: "adoptionApplications", id: app._id, status });
      }
    }

    // preferências: remove valores vazios ("") e "none" (= sem preferência)
    for await (const user of ctx.db.query("users")) {
      if (!user.preferences) continue;
      const prefs = { ...user.preferences };
      let changed = false;
      for (const field of ["activityLevel", "livingSpace", "experience"]) {
        if (prefs[field] === "" || prefs[field] === "none") {
          delete prefs[field];
          changed = true;
        }
      }
      if (changed) {
        await ctx.db.patch(user._id, { preferences: prefs });
        changes.push({ table: "users", id: user._id, preferences: prefs });
      }
    }

    return changes;
  },
});
