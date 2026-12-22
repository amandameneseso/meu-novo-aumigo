import { HOUR, RateLimiter } from "@convex-dev/rate-limiter";
import { ConvexError } from "convex/values";
import { components } from "../_generated/api";

const DAY = 24 * HOUR;

// Limites por usuário, para ninguém mandar muitos envios seguidos
// (componente @convex-dev/rate-limiter, instalado em convex/convex.config.js).
// "token bucket": permite `capacity` envios seguidos; depois, as fichas
// voltam aos poucos, no ritmo de `rate` por `period`.
export const rateLimiter = new RateLimiter(components.rateLimiter, {
  // até 5 seguidas; depois, 1 a cada 6 minutos (10 por hora)
  createApplication: {
    kind: "token bucket",
    rate: 10,
    period: HOUR,
    capacity: 5,
  },
  // até 5 seguidos; depois, 10 por dia
  createPet: { kind: "token bucket", rate: 10, period: DAY, capacity: 5 },
});

const MESSAGES = {
  createApplication: "Você enviou muitas solicitações em pouco tempo.",
  createPet: "Você cadastrou muitos pets em pouco tempo.",
};

function formatWait(ms) {
  const minutes = Math.max(1, Math.ceil(ms / 60_000));
  if (minutes < 60) {
    return minutes === 1 ? "1 minuto" : `${minutes} minutos`;
  }
  const hours = Math.ceil(minutes / 60);
  return hours === 1 ? "1 hora" : `${hours} horas`;
}

// Consome uma ficha do usuário ou recusa com o tempo de espera. Se a
// mutation falhar depois, a ficha volta (tudo na mesma transação).
export async function enforceRateLimit(ctx, name, userId) {
  const { ok, retryAfter } = await rateLimiter.limit(ctx, name, {
    key: userId,
  });
  if (!ok) {
    throw new ConvexError(
      `${MESSAGES[name]} Tente de novo em ${formatWait(retryAfter)}.`,
    );
  }
}
