// Páginas do painel que abrem sem login, para que o link de um pet possa ser
// compartilhado (WhatsApp, Instagram) e encontrado no Google. Adotar, editar
// e o resto do painel continuam pedindo login.
// Usado no proxy.js (proteção no servidor) e no layout do painel (menu e
// cabeçalho de visitante).
export const PUBLIC_DASHBOARD_ROUTES = [
  /^\/dashboard\/discover\/?$/,
  /^\/dashboard\/pets\/[^/]+\/?$/,
  /^\/dashboard\/users\/[^/]+\/?$/,
];

export function isPublicDashboardPath(pathname) {
  return PUBLIC_DASHBOARD_ROUTES.some((route) => route.test(pathname ?? ""));
}

// Link para entrar e voltar para a página indicada depois do login.
export function signInHref(redirectTo) {
  return `/sign-in?redirect_url=${encodeURIComponent(redirectTo)}`;
}

export function signUpHref(redirectTo) {
  return `/sign-up?redirect_url=${encodeURIComponent(redirectTo)}`;
}
