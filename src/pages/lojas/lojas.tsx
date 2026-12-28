import { mensagemDeErro } from "@/shared";
import { Store } from "lucide-react";
import { Link, Navigate, Outlet, useNavigate, useParams } from "react-router";

import { Abas } from "@/components/abas/abas";
import { EmConstrucao } from "@/components/em_construcao/em_construcao";

import { useMinhasLojas } from "./lojas_api";

import "./lojas.css";

const ABAS = [
  { caminho: "dashboard", rotulo: "Dashboard" },
  { caminho: "pedidos", rotulo: "Pedidos" },
  { caminho: "historico", rotulo: "Histórico" },
];

/** Comercial › Lojas (/lojas): com uma loja só, entra direto nela; com várias, escolhe. */
export function EscolherLoja() {
  const { data, error, isPending } = useMinhasLojas();
  if (isPending) return <div className="carregando-tela">Carregando…</div>;
  if (error) {
    return (
      <div className="alerta-erro" role="alert">
        {mensagemDeErro(error, "Não foi possível carregar as lojas.")}
      </div>
    );
  }
  if (data.length === 1) return <Navigate to={`/lojas/${data[0].id}`} replace />;
  return (
    <div className="pagina-lojas">
      <div className="cabecalho-pagina">
        <div>
          <h1>Lojas</h1>
          <p>Pedidos das lojas para a fábrica.</p>
        </div>
      </div>
      {data.length === 0 ? (
        <div className="cartao aviso-sem-loja">
          <Store size={32} />
          <p>
            Você não está vinculado a nenhuma loja. Peça ao administrador para marcar a sua loja no seu
            cadastro.
          </p>
        </div>
      ) : (
        <div className="escolher-loja">
          {data.map((loja) => (
            <Link key={loja.id} to={`/lojas/${loja.id}`} className="cartao">
              <Store size={28} />
              <strong>{loja.nome}</strong>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}

/** /lojas/:loja: a loja escolhida, com as abas. Quem enxerga mais de uma pode trocar no topo. */
export function LojaLayout() {
  const { loja: lojaId } = useParams();
  const { data } = useMinhasLojas();
  const navegar = useNavigate();
  const loja = data?.find((l) => String(l.id) === lojaId);

  if (data && !loja) return <Navigate to="/lojas" replace />;
  return (
    <div className="pagina-lojas">
      <div className="cabecalho-pagina">
        <div>
          <h1>{loja?.nome ?? "Loja"}</h1>
          <p>Pedidos da loja para a fábrica.</p>
        </div>
        {data && data.length > 1 && (
          <select
            aria-label="Trocar de loja"
            value={lojaId}
            onChange={(e) => navegar(`/lojas/${e.target.value}`)}
          >
            {data.map((l) => (
              <option key={l.id} value={l.id}>
                {l.nome}
              </option>
            ))}
          </select>
        )}
      </div>
      <Abas abas={ABAS} rotulo="Loja" />
      <Outlet />
    </div>
  );
}

export function EmBreveLoja({ titulo }: { titulo: string }) {
  return (
    <EmConstrucao
      titulo={titulo}
      descricao="Chega na próxima etapa da S14 (pedidos das lojas)."
      icone={Store}
    />
  );
}
