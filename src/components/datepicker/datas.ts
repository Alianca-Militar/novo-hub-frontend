// Utilitários de data usados com o <Datepicker>. Datas da API trafegam como "AAAA-MM-DD".

/** "2026-12-02" → "02/12/2026" (para exibir datas da API). */
export function formatarData(iso: string | null | undefined): string {
  if (!iso) return "";
  const [ano, mes, dia] = iso.slice(0, 10).split("-");
  return `${dia}/${mes}/${ano}`;
}

/** Data de hoje no fuso local, em "AAAA-MM-DD". */
export function hoje(): string {
  const agora = new Date();
  agora.setMinutes(agora.getMinutes() - agora.getTimezoneOffset());
  return agora.toISOString().slice(0, 10);
}

/** Data e hora da API (ISO com fuso) → "02/12/2026 14:35" no horário local. */
export function formatarDataHora(iso: string | null | undefined): string {
  if (!iso) return "";
  return new Date(iso).toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" });
}
