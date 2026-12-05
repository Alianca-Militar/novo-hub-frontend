// Formatação de valores para exibir ou digitar. Use em qualquer módulo: import { … } from "@/utils/formatar".

/** Máscara de telefone brasileiro: (31) 3333-4444 ou (31) 99999-8888. */
export function formatarTelefone(valor: string): string {
  const digitos = valor.replace(/\D/g, "").slice(0, 11);
  if (digitos.length <= 2) return digitos ? `(${digitos}` : "";
  const ddd = digitos.slice(0, 2);
  const numero = digitos.slice(2);
  const corte = numero.length > 8 ? 5 : 4;
  return numero.length > corte
    ? `(${ddd}) ${numero.slice(0, corte)}-${numero.slice(corte)}`
    : `(${ddd}) ${numero}`;
}

/** Data e hora da API → "hoje, 12:18", "ontem, 08:05" ou "01/12/2026". */
export function formatarQuando(iso: string | null | undefined): string {
  if (!iso) return "";
  const data = new Date(iso);
  const hora = data.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });
  const dia = (d: Date) => d.toDateString();
  const hoje = new Date();
  const ontem = new Date(hoje);
  ontem.setDate(hoje.getDate() - 1);
  if (dia(data) === dia(hoje)) return `hoje, ${hora}`;
  if (dia(data) === dia(ontem)) return `ontem, ${hora}`;
  return data.toLocaleDateString("pt-BR");
}

/** "Estoque 1 – Preparação" → "estoque-1-preparacao" (códigos fixos usados pelo sistema). */
export function paraCodigo(texto: string): string {
  return texto
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 30);
}
