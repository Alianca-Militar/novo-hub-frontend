import { mensagemDeErro } from "@/shared";
import { Plus } from "lucide-react";
import { useDeferredValue, useState } from "react";
import { Link, useNavigate } from "react-router";

import { usePermissao } from "@/auth/use_permissao";
import { JanelaFormulario } from "@/components/janela_formulario/janela_formulario";

import {
  dataHora,
  useAbrirInventario,
  useFiltros,
  useInventarios,
  useReferenciasEstoque,
  type EscopoInventario,
} from "../estoque_api";

const CLASSE = { aberto: "destaque", fechado: "sucesso", cancelado: "neutra" } as const;

/** Estoque → Inventários: contagens por parte do estoque, até o saldo ficar real. */
export function Inventarios() {
  const [status, setStatus] = useState("");
  const [abrindo, setAbrindo] = useState(false);
  const { data, error, isPending } = useInventarios(status);
  const pode = usePermissao("estoque");

  return (
    <div>
      <div className="filtros">
        <select aria-label="Status" value={status} onChange={(e) => setStatus(e.target.value)}>
          <option value="">Todos</option>
          <option value="aberto">Abertos</option>
          <option value="fechado">Fechados</option>
          <option value="cancelado">Cancelados</option>
        </select>
        <p className="ajuda">
          Conte uma parte por vez (uma linha, uma referência). No coletor: Expedição › Contar inventário.
        </p>
        {pode("criar") && (
          <button className="botao botao-primario direita" onClick={() => setAbrindo(true)}>
            <Plus size={16} /> Abrir inventário
          </button>
        )}
      </div>

      {error && (
        <div className="alerta-erro" role="alert">
          {mensagemDeErro(error, "Não foi possível carregar os inventários.")}
        </div>
      )}

      <div className="cartao tabela-rolagem">
        <table className="tabela">
          <thead>
            <tr>
              <th>Inventário</th>
              <th>O que contar</th>
              <th>Status</th>
              <th className="numero">SKUs contados</th>
              <th>Aberto</th>
              <th>Fechado / cancelado</th>
            </tr>
          </thead>
          <tbody>
            {isPending && (
              <tr>
                <td className="vazio" colSpan={6}>
                  Carregando…
                </td>
              </tr>
            )}
            {data?.length === 0 && (
              <tr>
                <td className="vazio" colSpan={6}>
                  Nenhum inventário.
                </td>
              </tr>
            )}
            {data?.map((i) => (
              <tr key={i.id}>
                <td>
                  <Link to={`/estoque/inventarios/${i.id}`}>{i.codigo}</Link>
                  {i.observacao && <small>{i.observacao}</small>}
                </td>
                <td>{i.escopo_descricao}</td>
                <td>
                  <span className={`etiqueta ${CLASSE[i.status]}`}>{i.status_rotulo}</span>
                </td>
                <td className="numero">{i.skus_contados ?? ""}</td>
                <td>
                  {dataHora(i.aberto_em)}
                  <small>{i.aberto_por}</small>
                </td>
                <td>
                  {i.fechado_em ? dataHora(i.fechado_em) : "—"}
                  <small>{i.fechado_por}</small>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <JanelaAbrir aberta={abrindo} aoFechar={() => setAbrindo(false)} />
    </div>
  );
}

function JanelaAbrir({ aberta, aoFechar }: { aberta: boolean; aoFechar: () => void }) {
  const [escopo, setEscopo] = useState<EscopoInventario>("subcategoria");
  const [alvo, setAlvo] = useState("");
  const [buscaRef, setBuscaRef] = useState("");
  const [observacao, setObservacao] = useState("");
  const filtros = useFiltros();
  const referencias = useReferenciasEstoque(useDeferredValue(buscaRef));
  const abrir = useAbrirInventario();
  const navegar = useNavigate();

  function fechar() {
    setAlvo("");
    setBuscaRef("");
    setObservacao("");
    abrir.reset();
    aoFechar();
  }

  function salvar() {
    const id = alvo ? Number(alvo) : null;
    abrir.mutate(
      {
        escopo,
        categoria: escopo === "categoria" ? id : null,
        subcategoria: escopo === "subcategoria" ? id : null,
        referencia: escopo === "referencia" ? id : null,
        observacao,
      },
      { onSuccess: (inv) => navegar(`/estoque/inventarios/${inv.id}`) },
    );
  }

  return (
    <JanelaFormulario
      aberta={aberta}
      titulo="Abrir inventário"
      textoSalvar="Abrir"
      processando={abrir.isPending}
      erro={abrir.error ? mensagemDeErro(abrir.error) : null}
      aoSalvar={salvar}
      aoFechar={fechar}
    >
      <div className="campo">
        <label htmlFor="escopo">O que vai ser contado</label>
        <select
          id="escopo"
          value={escopo}
          onChange={(e) => {
            setEscopo(e.target.value as EscopoInventario);
            setAlvo("");
          }}
        >
          <option value="subcategoria">Uma linha (subcategoria)</option>
          <option value="categoria">Uma categoria</option>
          <option value="referencia">Uma referência</option>
          <option value="tudo">Todo o estoque</option>
        </select>
      </div>
      {escopo === "subcategoria" && (
        <div className="campo">
          <label htmlFor="alvo">Linha</label>
          <select id="alvo" value={alvo} onChange={(e) => setAlvo(e.target.value)}>
            <option value="">Escolha…</option>
            {filtros.data?.subcategorias.map((s) => (
              <option key={s.id} value={s.id}>
                {s.categoria_nome} › {s.nome}
              </option>
            ))}
          </select>
        </div>
      )}
      {escopo === "categoria" && (
        <div className="campo">
          <label htmlFor="alvo">Categoria</label>
          <select id="alvo" value={alvo} onChange={(e) => setAlvo(e.target.value)}>
            <option value="">Escolha…</option>
            {filtros.data?.categorias.map((c) => (
              <option key={c.id} value={c.id}>
                {c.nome}
              </option>
            ))}
          </select>
        </div>
      )}
      {escopo === "referencia" && (
        <div className="campo">
          <label htmlFor="busca-ref">Referência</label>
          <input
            id="busca-ref"
            placeholder="Digite o código ou a descrição"
            value={buscaRef}
            onChange={(e) => setBuscaRef(e.target.value)}
          />
          <select aria-label="Referência" value={alvo} onChange={(e) => setAlvo(e.target.value)}>
            <option value="">{referencias.data?.length ? "Escolha…" : "Digite acima para buscar"}</option>
            {referencias.data?.map((r) => (
              <option key={r.id} value={r.id}>
                {r.codigo} · {r.descricao}
              </option>
            ))}
          </select>
        </div>
      )}
      <div className="campo">
        <label htmlFor="obs-inv">Observação</label>
        <input
          id="obs-inv"
          maxLength={300}
          value={observacao}
          onChange={(e) => setObservacao(e.target.value)}
        />
      </div>
    </JanelaFormulario>
  );
}
