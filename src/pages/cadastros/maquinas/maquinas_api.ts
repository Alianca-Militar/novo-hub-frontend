import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { errosDosCampos, mensagemDeErro } from "@/shared";

import { api } from "@/api";

/** Espelha o MaquinaSerializer do backend (apps/cadastros/api/serializers_produtos.py). */
export interface Maquina {
  id: number;
  nome: string;
  setor: number | null;
  setor_nome: string | null;
  /** Quantidade disponível dessa máquina na fábrica. */
  quantidade: number;
  observacoes: string;
  /** Link temporário da foto (vazio = sem foto). */
  foto_url: string;
  ativo: boolean;
  atualizado_em: string;
}

export type DadosMaquina = Pick<Maquina, "nome" | "setor" | "quantidade" | "observacoes">;

/** O que fazer com a foto ao salvar: nada, trocar por um arquivo novo ou tirar. */
export type AcaoFoto = { tipo: "manter" } | { tipo: "trocar"; arquivo: File } | { tipo: "remover" };

const CHAVE = ["cadastros", "maquinas"] as const;

export function useMaquinas() {
  return useQuery({
    queryKey: CHAVE,
    queryFn: ({ signal }) => api.get<Maquina[]>("/cadastros/maquinas/", { sinal: signal }),
  });
}

/**
 * Cria (sem id) ou altera (com id) a máquina e depois trata a foto. Se só a foto falhar, a máquina já
 * foi gravada: volta a máquina com `erroFoto` para a tela seguir editando (e não criar de novo).
 */
export function useSalvarMaquina(id?: number) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ dados, foto }: { dados: DadosMaquina; foto: AcaoFoto }) => {
      let maquina =
        id === undefined
          ? await api.post<Maquina>("/cadastros/maquinas/", dados)
          : await api.patch<Maquina>(`/cadastros/maquinas/${id}/`, dados);
      try {
        if (foto.tipo === "trocar") {
          const corpo = new FormData();
          corpo.append("arquivo", foto.arquivo);
          maquina = await api.post<Maquina>(`/cadastros/maquinas/${maquina.id}/foto/`, corpo);
        } else if (foto.tipo === "remover") {
          maquina = await api.delete<Maquina>(`/cadastros/maquinas/${maquina.id}/foto/`);
        }
      } catch (erro) {
        const motivo =
          errosDosCampos(erro).arquivo ?? mensagemDeErro(erro, "Não foi possível enviar a foto.");
        return { maquina, erroFoto: motivo };
      }
      return { maquina, erroFoto: null };
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: CHAVE }),
  });
}

export function useAlterarStatusMaquina() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, ativo }: { id: number; ativo: boolean }) =>
      api.patch<Maquina>(`/cadastros/maquinas/${id}/`, { ativo }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: CHAVE }),
  });
}
