import { internal } from "../_generated/api";

// Fotos enviadas pelo UploadThing ficam em https://<app>.ufs.sh/f/<chave>
// (ou no endereço antigo https://utfs.io/f/<chave>). Outras URLs (ex.:
// imagens de exemplo) não são nossas e nunca são apagadas.
const UPLOAD_HOST = /(^|\.)ufs\.sh$|^utfs\.io$/;

export function fileKeyFromUrl(url) {
  try {
    const { hostname, pathname } = new URL(url);
    if (!UPLOAD_HOST.test(hostname)) return null;
    const match = pathname.match(/^\/f\/([^/]+)$/);
    return match ? decodeURIComponent(match[1]) : null;
  } catch {
    return null;
  }
}

// Agenda a remoção das fotos no UploadThing logo depois da mutation (só se
// ela der certo). A action confere antes se nenhum pet ainda usa a foto.
export async function scheduleFileDeletion(ctx, urls) {
  const ours = [...new Set(urls.filter((url) => url && fileKeyFromUrl(url)))];
  if (ours.length === 0) return;
  await ctx.scheduler.runAfter(0, internal.files.deleteUploadedFiles, {
    urls: ours,
  });
}
