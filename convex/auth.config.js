// Diz ao Convex para aceitar os tokens (JWT) emitidos pelo Clerk.
// CLERK_JWT_ISSUER_DOMAIN é configurada no deployment do Convex
// (npx convex env set CLERK_JWT_ISSUER_DOMAIN https://xxxx.clerk.accounts.dev)
const authConfig = {
  providers: [
    {
      domain: process.env.CLERK_JWT_ISSUER_DOMAIN,
      applicationID: "convex",
    },
  ],
};

export default authConfig;
