import { internalAction, internalQuery } from "./_generated/server";
import { internal } from "./_generated/api";
import { v } from "convex/values";
import { fileKeyFromUrl } from "./lib/files";

const DELETE_FILES_URL = "https://api.uploadthing.com/v6/deleteFiles";

// A chave da API fica dentro do UPLOADTHING_TOKEN (base64 de um JSON com
// apiKey), o mesmo token do site. Configurar no Convex:
//   npx convex env set UPLOADTHING_TOKEN <token>   (e com --prod)
function readApiKey(token) {
  // aceita o valor copiado com aspas em volta (como no .env.local)
  const clean = token?.trim().replace(/^['"]|['"]$/g, "");
  if (!clean) return null;
  try {
    return JSON.parse(atob(clean)).apiKey ?? null;
  } catch {
    return null;
  }
}

// Das URLs pedidas, as que algum pet ainda usa (não podem ser apagadas).
// Lê a tabela de pets inteira: aceitável enquanto o site for pequeno.
export const imagesStillInUse = internalQuery({
  args: { urls: v.array(v.string()) },
  handler: async (ctx, { urls }) => {
    const wanted = new Set(urls);
    const used = new Set();
    for await (const pet of ctx.db.query("pets")) {
      for (const image of pet.images) {
        if (wanted.has(image)) used.add(image);
      }
    }
    return [...used];
  },
});

// Apaga do UploadThing as fotos que nenhum pet usa mais (pet excluído, foto
// removida na edição, conta excluída). Agendada por scheduleFileDeletion.
export const deleteUploadedFiles = internalAction({
  args: { urls: v.array(v.string()) },
  handler: async (ctx, { urls }) => {
    const apiKey = readApiKey(process.env.UPLOADTHING_TOKEN);
    if (!apiKey) {
      console.warn(
        `UPLOADTHING_TOKEN não configurado no Convex: ${urls.length} foto(s) não apagada(s).`,
      );
      return { deleted: 0 };
    }

    const inUse = new Set(
      await ctx.runQuery(internal.files.imagesStillInUse, { urls }),
    );
    const fileKeys = [
      ...new Set(
        urls
          .filter((url) => !inUse.has(url))
          .map(fileKeyFromUrl)
          .filter(Boolean),
      ),
    ];
    if (fileKeys.length === 0) return { deleted: 0 };

    const response = await fetch(DELETE_FILES_URL, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "x-uploadthing-api-key": apiKey,
      },
      body: JSON.stringify({ fileKeys }),
    });
    if (!response.ok) {
      // aparece nos logs do Convex; a foto fica guardada
      throw new Error(
        `UploadThing não apagou ${fileKeys.length} foto(s): HTTP ${response.status}`,
      );
    }
    const { deletedCount } = await response.json();
    return { deleted: deletedCount ?? fileKeys.length };
  },
});
