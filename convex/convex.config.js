// Componentes do Convex usados pelo app.
import { defineApp } from "convex/server";
import rateLimiter from "@convex-dev/rate-limiter/convex.config.js";

const app = defineApp();

// limite de envios por usuário (convex/lib/rateLimits.js)
app.use(rateLimiter);

export default app;
