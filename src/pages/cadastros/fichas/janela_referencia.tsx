import { useDeferredValue, useState, type ReactNode } from "react";

import { Busca } from "@/components/busca/busca";
import { JanelaFormulario } from "@/components/janela_formulario/janela_formulario";

import { useReferenciasSemFicha } from "./fichas_api";

import "./fichas.css";

/** Janela que escolhe uma referência ativa ainda sem ficha técnica (nova ficha e copiar ficha). */
export function JanelaReferenciaSemFicha({
  titulo,
  textoSalvar,
  ajuda,
  processando,
  erro,
  aoFechar,
  aoEscolher,
}: {
  titulo: string;
  textoSalvar: string;
  ajuda: ReactNode;
  processando: boolean;
  erro: string | null;
  aoFechar: () => void;
  aoEscolher: (referencia: number) => void;
}) {
  const [busca, setBusca] = useState("");
  const buscaAdiada = useDeferredValue(busca);
  const { data: referencias, isPending, isFetching } = useReferenciasSemFicha(buscaAdiada, true);
  const [escolhida, setEscolhida] = useState<number | null>(null);
  const [faltaEscolher, setFaltaEscolher] = useState(false);

  return (
    <JanelaFormulario
      aberta
      titulo={titulo}
      textoSalvar={textoSalvar}
      processando={processando}
      erro={erro ?? (faltaEscolher ? "Escolha a referência." : null)}
      aoFechar={aoFechar}
      aoSalvar={() => {
        if (escolhida === null) setFaltaEscolher(true);
        else aoEscolher(escolhida);
      }}
    >
      <p className="ajuda-janela">{ajuda}</p>
      <Busca valor={busca} aoMudar={setBusca} placeholder="Buscar por código ou nome" />
      <div className={`lista-referencias${isFetching ? " atualizando" : ""}`} role="radiogroup">
        {isPending && <p className="vazio">Carregando…</p>}
        {referencias?.length === 0 && (
          <p className="vazio">
            {busca ? "Nenhuma referência sem ficha com essa busca." : "Todas as referências já têm ficha."}
          </p>
        )}
        {referencias?.map((r) => (
          <label key={r.id} className={escolhida === r.id ? "escolhida" : ""}>
            <input
              type="radio"
              name="referencia"
              checked={escolhida === r.id}
              onChange={() => setEscolhida(r.id)}
            />
            <strong>{r.codigo}</strong>
            <span>{r.descricao}</span>
          </label>
        ))}
      </div>
      {referencias?.length === 200 && (
        <span className="ajuda">Mostrando as 200 primeiras. Use a busca para achar a referência.</span>
      )}
    </JanelaFormulario>
  );
}
