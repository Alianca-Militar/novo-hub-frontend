import { ErroApi, mensagemDeErro } from "@/shared";
import { ArrowLeft, Copy, History, ImagePlus, Printer, Trash2 } from "lucide-react";
import { useRef, useState, type FormEvent } from "react";
import { Link, NavLink, useNavigate, useParams } from "react-router";

import { usePermissao } from "@/auth/use_permissao";
import { useSessao } from "@/auth/use_sessao";
import { Confirmacao } from "@/components/confirmacao/confirmacao";

import {
  CLASSE_STATUS,
  data,
  reais,
  useCopiarFicha,
  useExcluirFicha,
  useFicha,
  useImagemFicha,
  useSalvarFicha,
  useStatusFicha,
  type AcaoStatus,
  type DadosFicha,
  type Ficha,
  type ImagemFicha,
} from "../fichas_api";
import { JanelaReferenciaSemFicha } from "../janela_referencia";
import { SecaoFluxo } from "./fluxo";
import { ImpressaoFicha, JanelaImprimir } from "./impressao";
import type { ParteImpressao } from "./impressao_opcoes";
import { SecaoMateriasPrimas } from "./materias";
import { SecaoPartesCorte } from "./partes_corte";
import { SecaoRoteiro } from "./roteiro";

import "./ficha.css";

/** Cadastros → Fichas técnicas → uma ficha. Os dados do produto vêm da referência (só leitura aqui). */
export function FichaPagina() {
  const id = Number(useParams().id);
  const { data: ficha, isPending, error } = useFicha(id);

  if (isPending) return <p className="carregando-tela">Carregando…</p>;
  if (error || !ficha) {
    const naoExiste = error instanceof ErroApi && error.status === 404;
    return (
      <div className="alerta-erro" role="alert">
        {naoExiste
          ? "Ficha técnica não encontrada."
          : mensagemDeErro(error, "Não foi possível carregar a ficha.")}{" "}
        <Link to="/cadastros/fichas">Voltar para as fichas</Link>
      </div>
    );
  }
  return <ConteudoFicha ficha={ficha} />;
}

const CONFIRMAR: Record<AcaoStatus, { titulo: string; botao: string; texto: string }> = {
  enviar: {
    titulo: "Enviar para aprovação",
    botao: "Enviar",
    texto: "A ficha fica travada para alterações até ser aprovada ou devolvida para ajustes.",
  },
  aprovar: {
    titulo: "Aprovar ficha técnica",
    botao: "Aprovar",
    texto: "A ficha aprovada passa a valer. Para mudar depois, abre-se uma nova revisão.",
  },
  devolver: {
    titulo: "Devolver para ajustes",
    botao: "Devolver",
    texto: "A ficha volta a rascunho e pode ser alterada de novo.",
  },
  "nova-revisao": {
    titulo: "Abrir nova revisão",
    botao: "Abrir revisão",
    texto:
      "A ficha volta a rascunho com o número da revisão + 1 e a data de hoje, e precisa ser aprovada de novo.",
  },
};

function ConteudoFicha({ ficha }: { ficha: Ficha }) {
  const pode = usePermissao("cadastros");
  const { usuario } = useSessao();
  const navegar = useNavigate();
  const mudarStatus = useStatusFicha(ficha.id);
  const excluir = useExcluirFicha(ficha.id);
  const copiar = useCopiarFicha(ficha.id);
  const [copiando, setCopiando] = useState(false);
  const [confirmar, setConfirmar] = useState<AcaoStatus | "excluir" | null>(null);
  // "escolher" = janela de opções aberta; Set = imprimindo essas partes.
  const [imprimindo, setImprimindo] = useState<"escolher" | Set<ParteImpressao> | null>(null);
  const podeEditar = ficha.editavel && pode("editar");
  const ref = ficha.referencia;

  const acoes: { acao: AcaoStatus; rotulo: string; primaria?: boolean }[] = [];
  if (ficha.status === "rascunho" && pode("editar"))
    acoes.push({ acao: "enviar", rotulo: "Enviar para aprovação", primaria: true });
  if (ficha.status === "pendente" && pode("aprovar")) {
    acoes.push({ acao: "devolver", rotulo: "Devolver para ajustes" });
    acoes.push({ acao: "aprovar", rotulo: "Aprovar", primaria: true });
  }
  if (ficha.status === "aprovada" && pode("editar"))
    acoes.push({ acao: "nova-revisao", rotulo: "Nova revisão" });
  const podeExcluir = ficha.status === "rascunho" && ficha.revisao === 0 && pode("excluir");

  return (
    <div className="pagina-ficha">
      <div className="topo">
        <Link to="/cadastros/fichas" className="botao-link voltar">
          <ArrowLeft size={16} />
          Fichas técnicas
        </Link>
        <div className="acoes-topo">
          {usuario?.is_staff && (
            <Link
              className="botao botao-secundario botao-pequeno"
              to={`/admin/logs?${new URLSearchParams({
                entidade: "Ficha técnica",
                entidade_id: String(ficha.id),
                titulo: `Ficha ${ref.codigo} · ${ref.descricao}`,
              })}`}
            >
              <History size={14} />
              Histórico
            </Link>
          )}
          <button className="botao botao-secundario botao-pequeno" onClick={() => setImprimindo("escolher")}>
            <Printer size={14} />
            Imprimir
          </button>
          {pode("criar") && (
            <button className="botao botao-secundario botao-pequeno" onClick={() => setCopiando(true)}>
              <Copy size={14} />
              Copiar ficha
            </button>
          )}
          {podeExcluir && (
            <button className="botao botao-secundario botao-pequeno" onClick={() => setConfirmar("excluir")}>
              <Trash2 size={14} />
              Excluir
            </button>
          )}
          {acoes.map((a) => (
            <button
              key={a.acao}
              className={`botao botao-pequeno ${a.primaria ? "botao-primario" : "botao-secundario"}`}
              onClick={() => setConfirmar(a.acao)}
            >
              {a.rotulo}
            </button>
          ))}
        </div>
      </div>

      {ficha.conjunto && (
        <nav className="abas-conjunto" aria-label="Fichas do conjunto">
          {ficha.conjunto.abas.map((aba) =>
            aba.ficha ? (
              <NavLink key={aba.referencia} to={`/cadastros/fichas/${aba.ficha}`} end>
                {aba.rotulo} <small>{aba.status_rotulo}</small>
              </NavLink>
            ) : (
              <Link key={aba.referencia} className="sem-ficha" to="/cadastros/fichas" title="Criar a ficha">
                {aba.rotulo} <small>sem ficha</small>
              </Link>
            ),
          )}
        </nav>
      )}

      <section className="cartao bloco">
        <h2>
          {ref.codigo} <span>· {ref.descricao}</span>
          <span className={`etiqueta ${CLASSE_STATUS[ficha.status]}`}>{ficha.status_rotulo}</span>
          <span className="revisao">
            Rev. {ficha.revisao} · {data(ficha.revisao_em)}
          </span>
        </h2>
        {!ficha.editavel && (
          <p className="aviso-travada">
            {ficha.status === "pendente"
              ? "Ficha aguardando aprovação: não dá para alterar. Para ajustar, devolva para ajustes."
              : `Ficha aprovada${ficha.aprovada_por ? ` por ${ficha.aprovada_por}` : ""}${
                  ficha.aprovada_em ? ` em ${data(ficha.aprovada_em)}` : ""
                }. Para alterar, abra uma nova revisão.`}
          </p>
        )}
        <DadosProduto ficha={ficha} podeEditar={podeEditar} />
      </section>

      <section className="cartao bloco">
        <h2>Imagens</h2>
        <div className="imagens">
          <ImagemDaFicha
            ficha={ficha}
            imagem="etiqueta"
            titulo="Etiqueta principal"
            podeEditar={podeEditar}
          />
          <ImagemDaFicha ficha={ficha} imagem="desenho" titulo="Desenho técnico" podeEditar={podeEditar} />
        </div>
      </section>

      <SecaoMateriasPrimas ficha={ficha} podeEditar={podeEditar} />
      <SecaoFluxo ficha={ficha} podeEditar={podeEditar} />
      {ficha.conjunto?.e_conjunto ? (
        <section className="cartao bloco">
          <h2>Roteiro e partes do corte</h2>
          <p className="ajuda-bloco">
            O conjunto não tem roteiro nem partes do corte: cada subproduto tem os seus (veja as abas acima).
            Aqui ficam só os materiais do conjunto (ex.: saco, cabide, etiqueta do conjunto). A ficha do
            conjunto só pode ser enviada para aprovação depois que as fichas dos subprodutos estiverem
            aprovadas.
          </p>
        </section>
      ) : (
        <>
          <SecaoRoteiro ficha={ficha} podeEditar={podeEditar} />
          <SecaoPartesCorte ficha={ficha} podeEditar={podeEditar} />
        </>
      )}
      {ficha.ve_custos && <Totais ficha={ficha} />}

      {copiando && (
        <JanelaReferenciaSemFicha
          titulo={`Copiar a ficha ${ref.codigo}`}
          textoSalvar="Copiar"
          ajuda={
            <>
              Escolha a referência que vai receber a cópia (só aparecem as que ainda não têm ficha). Vão os
              dados, as imagens, as matérias-primas, o fluxo, o roteiro com a cronoanálise e as partes do
              corte. A cópia nasce em rascunho, revisão 0.
            </>
          }
          processando={copiar.isPending}
          erro={copiar.error ? mensagemDeErro(copiar.error) : null}
          aoFechar={() => {
            setCopiando(false);
            copiar.reset();
          }}
          aoEscolher={(referencia) =>
            copiar.mutate(referencia, {
              onSuccess: (copia) => {
                setCopiando(false);
                navegar(`/cadastros/fichas/${copia.id}`);
              },
            })
          }
        />
      )}

      {confirmar && (
        <Confirmacao
          aberta
          titulo={confirmar === "excluir" ? "Excluir ficha técnica" : CONFIRMAR[confirmar].titulo}
          textoConfirmar={confirmar === "excluir" ? "Excluir" : CONFIRMAR[confirmar].botao}
          tipo={confirmar === "excluir" || confirmar === "devolver" ? "perigo" : "normal"}
          processando={mudarStatus.isPending || excluir.isPending}
          erro={
            mudarStatus.error || excluir.error ? mensagemDeErro(mudarStatus.error ?? excluir.error) : null
          }
          aoCancelar={() => {
            setConfirmar(null);
            mudarStatus.reset();
            excluir.reset();
          }}
          aoConfirmar={() => {
            if (confirmar === "excluir")
              excluir.mutate(undefined, { onSuccess: () => navegar("/cadastros/fichas") });
            else mudarStatus.mutate(confirmar, { onSuccess: () => setConfirmar(null) });
          }}
        >
          <p>
            {confirmar === "excluir"
              ? `A ficha da referência ${ref.codigo} será apagada, com as matérias-primas, o roteiro e as partes. A referência volta para a lista de referências sem ficha.`
              : CONFIRMAR[confirmar].texto}
          </p>
        </Confirmacao>
      )}

      {imprimindo === "escolher" && (
        <JanelaImprimir
          veCustos={ficha.ve_custos}
          aoImprimir={setImprimindo}
          aoFechar={() => setImprimindo(null)}
        />
      )}
      {imprimindo instanceof Set && (
        <ImpressaoFicha ficha={ficha} partes={imprimindo} aoTerminar={() => setImprimindo(null)} />
      )}
    </div>
  );
}

const dadosDe = (f: Ficha): Pick<DadosFicha, "composicao" | "descricao" | "observacoes"> => ({
  composicao: f.composicao,
  descricao: f.descricao,
  observacoes: f.observacoes,
});

/** Dados da referência (só leitura) + o que é da ficha (composição, descrição, observações). */
function DadosProduto({ ficha, podeEditar }: { ficha: Ficha; podeEditar: boolean }) {
  const ref = ficha.referencia;
  const salvar = useSalvarFicha(ficha.id);
  const [dados, setDados] = useState(() => dadosDe(ficha));
  const [base, setBase] = useState(ficha.atualizado_em);
  // Ficha recarregada com outro conteúdo (salvou aqui ou em outra aba): recomeça o formulário.
  if (base !== ficha.atualizado_em && !salvar.isPending) {
    setBase(ficha.atualizado_em);
    setDados(dadosDe(ficha));
  }
  const alterado = JSON.stringify(dados) !== JSON.stringify(dadosDe(ficha));

  function mudar<K extends keyof typeof dados>(campo: K, valor: string) {
    setDados((atual) => ({ ...atual, [campo]: valor }));
  }

  function enviar(evento: FormEvent) {
    evento.preventDefault();
    salvar.mutate(dados);
  }

  const vazio = (texto: string) => texto || "—";

  return (
    <form className="dados-produto" onSubmit={enviar} noValidate>
      <div className="foto-produto">
        {ref.foto_url ? (
          <img src={ref.foto_url} alt={`Foto da referência ${ref.codigo}`} />
        ) : (
          <span>Sem foto</span>
        )}
      </div>
      <div className="colunas">
        <p className="origem">
          Estes dados vêm da referência e só mudam lá:{" "}
          <Link to={`/cadastros/referencias/${ref.id}`}>abrir a referência {ref.codigo}</Link>.
        </p>
        <dl className="dados">
          <div>
            <dt>Código do produto (referência)</dt>
            <dd>{ref.codigo}</dd>
          </div>
          <div>
            <dt>Nome do produto</dt>
            <dd>{ref.descricao}</dd>
          </div>
          <div>
            <dt>Gênero</dt>
            <dd>{vazio(ref.genero)}</dd>
          </div>
          <div>
            <dt>Grupo</dt>
            <dd>{vazio(ref.grupo)}</dd>
          </div>
          <div>
            <dt>Categoria</dt>
            <dd>{vazio(ref.categoria)}</dd>
          </div>
          <div>
            <dt>Subcategoria</dt>
            <dd>{vazio(ref.subcategoria)}</dd>
          </div>
          <div>
            <dt>Tipo de corporação</dt>
            <dd>{vazio(ref.tipo_corporacao)}</dd>
          </div>
          <div>
            <dt>Corporação</dt>
            <dd>{vazio(ref.corporacao)}</dd>
          </div>
          <div>
            <dt>Cor</dt>
            <dd>{vazio(ref.cores.join(", "))}</dd>
          </div>
          <div>
            <dt>Tamanho / grade</dt>
            <dd>{vazio(ref.tamanhos.join("/"))}</dd>
          </div>
        </dl>

        <div className="campos-ficha">
          <div className="campo">
            <label htmlFor="ficha-composicao">Composição</label>
            <input
              id="ficha-composicao"
              maxLength={200}
              value={dados.composicao}
              disabled={!podeEditar}
              placeholder="Ex.: 100% POLIAMIDA"
              onChange={(e) => mudar("composicao", e.target.value.toUpperCase())}
            />
          </div>
          <div className="campo largo">
            <label htmlFor="ficha-descricao">Descrição do produto</label>
            <textarea
              id="ficha-descricao"
              rows={2}
              value={dados.descricao}
              disabled={!podeEditar}
              onChange={(e) => mudar("descricao", e.target.value)}
            />
          </div>
          <div className="campo largo">
            <label htmlFor="ficha-observacoes">
              Observações <span className="opcional">(opcional)</span>
            </label>
            <textarea
              id="ficha-observacoes"
              rows={2}
              value={dados.observacoes}
              disabled={!podeEditar}
              onChange={(e) => mudar("observacoes", e.target.value)}
            />
          </div>
        </div>

        {podeEditar && (
          <div className="barra-salvar">
            {salvar.error ? (
              <span className="erro-campo" role="alert">
                {mensagemDeErro(salvar.error)}
              </span>
            ) : (
              <span className="estado">
                {alterado ? "Alterações não salvas" : salvar.isSuccess ? "Salvo." : ""}
              </span>
            )}
            <button
              type="submit"
              className="botao botao-primario botao-pequeno"
              disabled={!alterado || salvar.isPending}
            >
              {salvar.isPending ? "Salvando…" : "Salvar"}
            </button>
          </div>
        )}
      </div>
    </form>
  );
}

/** Etiqueta principal ou desenho técnico: envia na hora (não espera o "Salvar"). */
function ImagemDaFicha({
  ficha,
  imagem,
  titulo,
  podeEditar,
}: {
  ficha: Ficha;
  imagem: ImagemFicha;
  titulo: string;
  podeEditar: boolean;
}) {
  const enviar = useImagemFicha(ficha.id, imagem);
  const seletor = useRef<HTMLInputElement>(null);
  const url = imagem === "etiqueta" ? ficha.etiqueta_url : ficha.desenho_url;

  return (
    <div className="imagem-ficha">
      <h3>{titulo}</h3>
      <div className={`moldura${url ? "" : " vazia"}`}>
        {url ? <img src={url} alt={titulo} /> : <span>Sem imagem</span>}
        {enviar.isPending && <span className="enviando">Enviando…</span>}
      </div>
      {podeEditar && (
        <div className="acoes-foto">
          <input
            ref={seletor}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            hidden
            onChange={(e) => {
              const arquivo = e.target.files?.[0];
              if (arquivo) enviar.mutate(arquivo);
              e.target.value = "";
            }}
          />
          <button
            type="button"
            className="botao botao-secundario botao-pequeno"
            disabled={enviar.isPending}
            onClick={() => seletor.current?.click()}
          >
            <ImagePlus size={14} />
            {url ? "Trocar imagem" : "Enviar imagem"}
          </button>
          {url && (
            <button
              type="button"
              className="botao-link perigo"
              disabled={enviar.isPending}
              onClick={() => enviar.mutate(null)}
            >
              <Trash2 size={14} />
              Remover
            </button>
          )}
        </div>
      )}
      {enviar.error && <span className="erro-campo">{mensagemDeErro(enviar.error)}</span>}
    </div>
  );
}

function Totais({ ficha }: { ficha: Ficha }) {
  const t = ficha.totais;
  return (
    <section className="cartao bloco">
      <h2>Custos</h2>
      {t.valor_hora_homem === null && (
        <p className="aviso-travada">
          O valor da hora-homem ainda não foi cadastrado: os processos ficam sem custo.{" "}
          <Link to="/cadastros/maquinas">Cadastrar em Máquinas</Link>.
        </p>
      )}
      <div className="totais">
        <div>
          <span>Total de matérias-primas</span>
          <strong>{reais(t.materias_primas)}</strong>
          {(t.materias_sem_preco ?? 0) > 0 && (
            <small>{t.materias_sem_preco} sem preço de compra (contam como R$ 0,00)</small>
          )}
        </div>
        <div>
          <span>Total de processos</span>
          <strong>{reais(t.processos)}</strong>
          <small>
            {Number(t.tempo_total).toLocaleString("pt-BR", { maximumFractionDigits: 2 })} min
            {t.valor_hora_homem !== null && ` × ${reais(t.valor_hora_homem)}/h`}
          </small>
        </div>
        <div>
          <span>Custo total do produto</span>
          <strong>{reais(t.custo)}</strong>
        </div>
        <div className="destaque">
          <span>Preço sugerido</span>
          <strong>{reais(t.preco_sugerido)}</strong>
          <small>margem de {Number(t.margem).toLocaleString("pt-BR")}%</small>
        </div>
      </div>
    </section>
  );
}
