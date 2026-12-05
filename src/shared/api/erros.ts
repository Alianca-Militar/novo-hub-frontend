import { ErroApi } from "./cliente";

/** Erros por campo devolvidos pelo DRF ({"email": ["Já existe..."]}) → {email: "Já existe..."}. */
export function errosDosCampos(erro: unknown): Record<string, string> {
  if (!(erro instanceof ErroApi) || erro.status !== 400) return {};
  const dados = erro.dados;
  if (!dados || typeof dados !== "object" || Array.isArray(dados)) return {};

  const campos: Record<string, string> = {};
  for (const [campo, valor] of Object.entries(dados)) {
    if (campo === "detail" || campo === "non_field_errors") continue;
    campos[campo] = Array.isArray(valor) ? valor.join(" ") : String(valor);
  }
  return campos;
}

/** Mensagem geral para mostrar num alerta (detail, non_field_errors ou o texto padrão). */
export function mensagemDeErro(erro: unknown, padrao = "Não foi possível concluir. Tente de novo."): string {
  if (erro instanceof ErroApi) {
    if (erro.status === 403) return "Você não tem permissão para isso.";
    if (erro.status === 429) return "Muitas tentativas. Aguarde um minuto e tente de novo.";
    const dados = erro.dados as { detail?: unknown; non_field_errors?: unknown } | null;
    if (dados?.detail) return String(dados.detail);
    if (Array.isArray(dados?.non_field_errors)) return dados.non_field_errors.join(" ");
  }
  return padrao;
}
