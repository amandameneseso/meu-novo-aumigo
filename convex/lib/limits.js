import { ConvexError } from "convex/values";

// Tamanho máximo dos textos, conferido no servidor (os formulários usam os
// mesmos números no maxLength, mas o servidor não confia no navegador).
export const LIMITS = {
  userName: 80,
  userLocation: 100,
  bio: 500,
  petName: 50,
  breed: 60,
  description: 2000,
  medicalInfo: 1000,
  // motivo, referências e informações adicionais da solicitação
  applicationText: 450,
  rejectionReason: 500,
};

// Recusa texto maior que o limite. undefined (campo não enviado) passa.
export function assertMaxLength(value, max, label) {
  if (value !== undefined && value.length > max) {
    throw new ConvexError(`${label} pode ter no máximo ${max} caracteres.`);
  }
}

// Campo obrigatório: recusa vazio ou só com espaços. undefined passa (num
// update, quer dizer "não mudar").
export function assertNotBlank(value, label) {
  if (value !== undefined && value.trim() === "") {
    throw new ConvexError(`${label} não pode ficar em branco.`);
  }
}

// Telefone brasileiro com DDD: fixo (10 dígitos) ou celular (11, começando
// com 9). Aceita qualquer pontuação e o +55, e devolve no formato
// "(86) 99999-9999" ou "(86) 3333-4444". null = formato inválido.
export function normalizePhone(phone) {
  let digits = phone.replace(/\D/g, "");
  if (
    (digits.length === 12 || digits.length === 13) &&
    digits.startsWith("55")
  ) {
    digits = digits.slice(2);
  }
  const ddd = digits.slice(0, 2);
  const number = digits.slice(2);
  if (!/^[1-9][1-9]$/.test(ddd)) return null;
  if (number.length === 9 && number.startsWith("9")) {
    return `(${ddd}) ${number.slice(0, 5)}-${number.slice(5)}`;
  }
  if (number.length === 8 && /^[2-5]/.test(number)) {
    return `(${ddd}) ${number.slice(0, 4)}-${number.slice(4)}`;
  }
  return null;
}
