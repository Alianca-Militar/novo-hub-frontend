import { ErroApi, mensagemDeErro } from "@/shared";
import { ArrowLeft, Pencil, Power } from "lucide-react";
import { useState } from "react";
import { Link, useParams } from "react-router";

import { usePermissao } from "@/auth/use_permissao";
import { Confirmacao } from "@/components/confirmacao/confirmacao";

import { FormularioFaccionista } from "../faccionistas";
import { formatarTelefone, useFaccionista, useSalvarFaccionista } from "../faccionistas_api";

import "./faccionista.css";

/** Produção › Outsourcing › Faccionistas → um faccionista: os dados e os envios feitos para ele. */
export function FaccionistaPagina() {
  const id = Number(useParams().id);
  const pode = usePermissao("outsourcing");
  const { data: faccionista, isPending, error } = useFaccionista(id);
  const alterarStatus = useSalvarFaccionista(id);
  const [editando, setEditando] = useState(false);
  const [confirmarStatus, setConfirmarStatus] = useState(false);

  if (isPending) return <p className="carregando-tela">Carregando…</p>;
  if (error || !faccionista) {
    const naoExiste = error instanceof ErroApi && error.status === 404;
    return (
      <div className="alerta-erro" role="alert">
        {naoExiste
          ? "Faccionista não encontrado."
          : mensagemDeErro(error, "Não foi possível carregar o faccionista.")}{" "}
        <Link to="/outsourcing/faccionistas">Voltar para os faccionistas</Link>
      </div>
    );
  }

  const dados: [string, string][] = [
    ["Nome", faccionista.nome],
    ["Contato", faccionista.contato],
    ["Telefone", faccionista.telefone ? formatarTelefone(faccionista.telefone) : ""],
    ["E-mail", faccionista.email],
    ["Endereço", faccionista.endereco],
    ["Observações", faccionista.observacoes],
  ];

  return (
    <div className="pagina-faccionista">
      <Link to="/outsourcing/faccionistas" className="botao-link voltar">
        <ArrowLeft size={16} />
        Voltar
      </Link>

      <section className="cartao bloco">
        <div className="titulo-bloco">
          <h2>
            {faccionista.nome}
            <span className={`etiqueta ${faccionista.ativo ? "sucesso" : "neutra"}`}>
              {faccionista.ativo ? "Ativo" : "Inativo"}
            </span>
          </h2>
          {pode("editar") && (
            <div className="acoes-bloco">
              <button className="botao botao-secundario botao-pequeno" onClick={() => setEditando(true)}>
                <Pencil size={14} />
                Editar
              </button>
              <button
                className={`botao botao-pequeno ${faccionista.ativo ? "botao-perigo" : "botao-secundario"}`}
                onClick={() => setConfirmarStatus(true)}
              >
                <Power size={14} />
                {faccionista.ativo ? "Desativar" : "Reativar"}
              </button>
            </div>
          )}
        </div>

        <dl className="dados">
          {dados.map(([rotulo, valor]) => (
            <div key={rotulo} className={rotulo === "Observações" ? "largo" : ""}>
              <dt>{rotulo}</dt>
              <dd>{valor || "—"}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section className="cartao bloco">
        <h2>
          Envios <span>(0)</span>
        </h2>
        <div className="tabela-rolagem">
          <table className="tabela">
            <thead>
              <tr>
                <th>Código</th>
                <th>OP</th>
                <th>Data</th>
                <th className="numero">Qtd</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td className="vazio" colSpan={5}>
                  Os envios para este faccionista aparecem aqui quando a tela de envios estiver pronta.
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      {editando && <FormularioFaccionista faccionista={faccionista} aoFechar={() => setEditando(false)} />}

      <Confirmacao
        aberta={confirmarStatus}
        titulo={faccionista.ativo ? "Desativar faccionista" : "Reativar faccionista"}
        textoConfirmar={faccionista.ativo ? "Desativar" : "Reativar"}
        tipo={faccionista.ativo ? "perigo" : "normal"}
        processando={alterarStatus.isPending}
        erro={alterarStatus.error ? mensagemDeErro(alterarStatus.error) : null}
        aoConfirmar={() =>
          alterarStatus.mutate({ ativo: !faccionista.ativo }, { onSuccess: () => setConfirmarStatus(false) })
        }
        aoCancelar={() => {
          alterarStatus.reset();
          setConfirmarStatus(false);
        }}
      >
        {faccionista.ativo
          ? `${faccionista.nome} deixa de aparecer para novos envios. O histórico continua aqui.`
          : `${faccionista.nome} volta a aparecer para novos envios.`}
      </Confirmacao>
    </div>
  );
}
