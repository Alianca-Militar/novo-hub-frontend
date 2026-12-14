import { mensagemDeErro } from "@/shared";
import { Plus } from "lucide-react";
import { useDeferredValue, useState } from "react";
import { Link, useNavigate } from "react-router";

import { usePermissao } from "@/auth/use_permissao";
import { Busca } from "@/components/busca/busca";
import { Paginacao } from "@/components/paginacao/paginacao";

import {
  CLASSE_STATUS,
  data,
  POR_PAGINA,
  STATUS_FICHA,
  useCriarFicha,
  useFichas,
  type FiltrosFichas,
} from "./fichas_api";
import { JanelaReferenciaSemFicha } from "./janela_referencia";

import "./fichas.css";

/** Cadastros → Fichas técnicas: uma por referência. Clicar abre a ficha. */
export function Fichas() {
  const pode = usePermissao("cadastros");
  const navegar = useNavigate();
  const [filtros, setFiltros] = useState<FiltrosFichas>({ busca: "", status: "", pagina: 1 });
  const buscaAdiada = useDeferredValue(filtros.busca);
  const { data: pagina, isPending, isFetching, error } = useFichas({ ...filtros, busca: buscaAdiada });
  const [criando, setCriando] = useState(false);

  function filtrar(mudanca: Partial<FiltrosFichas>) {
    setFiltros((atual) => ({ ...atual, ...mudanca, pagina: 1 }));
  }

  return (
    <div className="pagina-fichas">
      <div className="topo">
        <p>
          Ficha técnica de cada referência: matérias-primas, fluxo, roteiro operacional (cronoanálise) e
          partes do corte. Clique em uma ficha para abrir.
        </p>
        {pode("criar") && (
          <button className="botao botao-primario" onClick={() => setCriando(true)}>
            <Plus size={16} />
            Nova ficha técnica
          </button>
        )}
      </div>

      <div className="filtros">
        <Busca
          valor={filtros.busca}
          aoMudar={(busca) => filtrar({ busca })}
          placeholder="Buscar por código ou nome da referência"
        />
        <select
          aria-label="Status"
          value={filtros.status}
          onChange={(e) => filtrar({ status: e.target.value as FiltrosFichas["status"] })}
        >
          <option value="">Todos os status</option>
          {STATUS_FICHA.map((s) => (
            <option key={s.valor} value={s.valor}>
              {s.rotulo}
            </option>
          ))}
        </select>
      </div>

      {error && (
        <div className="alerta-erro" role="alert">
          {mensagemDeErro(error, "Não foi possível carregar as fichas técnicas.")}
        </div>
      )}

      <div className={`cartao tabela-rolagem${isFetching ? " atualizando" : ""}`}>
        <table className="tabela">
          <thead>
            <tr>
              <th>Referência</th>
              <th>Produto</th>
              <th>Status</th>
              <th>Revisão</th>
              <th>Data da revisão</th>
            </tr>
          </thead>
          <tbody>
            {isPending && (
              <tr>
                <td className="vazio" colSpan={5}>
                  Carregando…
                </td>
              </tr>
            )}
            {pagina?.results.length === 0 && (
              <tr>
                <td className="vazio" colSpan={5}>
                  {filtros.busca || filtros.status
                    ? "Nenhuma ficha com esses filtros."
                    : "Nenhuma ficha técnica cadastrada ainda."}
                </td>
              </tr>
            )}
            {pagina?.results.map((f) => (
              <tr key={f.id} onClick={() => navegar(String(f.id))}>
                <td>
                  <Link className="codigo" to={String(f.id)} onClick={(e) => e.stopPropagation()}>
                    {f.codigo}
                  </Link>
                </td>
                <td>{f.descricao}</td>
                <td>
                  <span className={`etiqueta ${CLASSE_STATUS[f.status]}`}>{f.status_rotulo}</span>
                </td>
                <td>{f.revisao}</td>
                <td>{data(f.revisao_em)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {pagina && (
        <Paginacao
          pagina={filtros.pagina}
          total={pagina.count}
          porPagina={POR_PAGINA}
          rotulo="fichas"
          aoMudar={(p) => setFiltros((atual) => ({ ...atual, pagina: p }))}
        />
      )}

      {criando && (
        <JanelaNovaFicha aoFechar={() => setCriando(false)} aoCriar={(id) => navegar(String(id))} />
      )}
    </div>
  );
}

/** Escolhe uma referência ainda sem ficha técnica e cria a ficha (em rascunho). */
function JanelaNovaFicha({ aoFechar, aoCriar }: { aoFechar: () => void; aoCriar: (id: number) => void }) {
  const criar = useCriarFicha();
  return (
    <JanelaReferenciaSemFicha
      titulo="Nova ficha técnica"
      textoSalvar="Criar ficha"
      ajuda="Escolha a referência. Só aparecem as referências ativas que ainda não têm ficha técnica."
      processando={criar.isPending}
      erro={criar.error ? mensagemDeErro(criar.error) : null}
      aoFechar={aoFechar}
      aoEscolher={(referencia) => criar.mutate(referencia, { onSuccess: (ficha) => aoCriar(ficha.id) })}
    />
  );
}
