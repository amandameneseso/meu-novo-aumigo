import { getCurrentUserOrNull } from "./auth";

// Junta a cada pet de uma lista o que o card precisa (components/pet-card.jsx):
// - owner: nome e foto de quem está doando;
// - myApplication: a última solicitação de quem está vendo para este pet.
// Antes, cada card fazia essas 2 consultas sozinho (20 pets = 40 consultas).
// Aqui são 1 leitura por dono diferente + 1 busca nas solicitações de quem
// está vendo, feitas junto com a lista.
export async function withCardInfo(ctx, pets) {
  if (pets.length === 0) return pets;

  const ownerIds = [...new Set(pets.map((pet) => pet.ownerId))];
  const owners = new Map(
    await Promise.all(
      ownerIds.map(async (id) => {
        const owner = await ctx.db.get(id);
        // só o perfil público, como no getUserById
        return [
          id,
          owner
            ? {
                _id: owner._id,
                name: owner.name,
                profileImage: owner.profileImage,
              }
            : null,
        ];
      }),
    ),
  );

  // última solicitação de quem está vendo, por pet (visitante: nenhuma)
  const myApplications = new Map();
  const viewer = await getCurrentUserOrNull(ctx);
  if (viewer) {
    const petIds = new Set(pets.map((pet) => pet._id));
    const applications = await ctx.db
      .query("adoptionApplications")
      .withIndex("by_applicant", (q) => q.eq("applicantId", viewer._id))
      .collect();
    // em ordem de criação: a mais recente sobrescreve as anteriores
    for (const app of applications) {
      if (petIds.has(app.petId)) {
        myApplications.set(app.petId, { _id: app._id, status: app.status });
      }
    }
  }

  return pets.map((pet) => ({
    ...pet,
    owner: owners.get(pet.ownerId) ?? null,
    myApplication: myApplications.get(pet._id) ?? null,
  }));
}
