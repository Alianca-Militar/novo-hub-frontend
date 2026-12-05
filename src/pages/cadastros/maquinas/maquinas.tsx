import { errosDosCampos, mensagemDeErro } from "@/shared";
import { Cog, ImagePlus, Pencil, Plus, Trash2 } from "lucide-react";
import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";

import { usePermissao } from "@/auth/use_permissao";
import { Interruptor } from "@/components/interruptor/interruptor";
import { JanelaFormulario } from "@/components/janela_formulario/janela_formulario";

import { paraDecimal, useParametrosFabrica, useSalvarParametros } from "../fichas/fichas_api";
import { useSetores } from "../setores/setores_api";
import {
  useAlterarStatusMaquina,
  useMaquinas,
  useSalvarMaquina,
  type AcaoFoto,
  type DadosMaquina,
  type Maquina,
} from "./maquinas_api";

import "./maquinas.css";

const VAZIO: DadosMaquina = { nome: "", setor: null, quantidade: 0, observacoes: "" };

/** Cadastros → Máquinas: máquinas da fábrica, o setor onde ficam e quantas existem. */
export function Maquinas() {
  const pode = usePermissao("cadastros");
  const veCustos = usePermissao("custos")();
  const { data: maquinas, isPending, error } = useMaquinas();
  const alterarStatus = useAlterarStatusMaquina();
  // undefined = janela fechada; null = nova máquina; Maquina = editando.
  const [editando, setEditando] = useState<Maquina | null | undefined>(undefined);

  return (
    <div className="pagina-maquinas">
      <div className="topo">
        <p>Máquinas da fábrica, o setor onde ficam e quantas existem de cada.</p>
        {pode("criar") && (
          <button className="botao botao-primario" onClick={() => setEditando(null)}>
            <Plus size={16} />
            Nova máquina
          </button>
        )}
      </div>

      {veCustos && <ParametrosFabrica podeEditar={pode("editar")} />}

      {(error || alterarStatus.error) && (
        <div className="alerta-erro" role="alert">
          {mensagemDeErro(error ?? alterarStatus.error, "Não foi possível carregar as máquinas.")}
        </div>
      )}

      <div className="cartao tabela-rolagem">
        <table className="tabela">
          <thead>
            <tr>
              <th className="miniatura" aria-label="Foto" />
              <th>Máquina</th>
              <th>Setor</th>
              <th className="numero">Quantidade</th>
              <th>Status</th>
              <th className="acoes" aria-label="Ações" />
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
            {maquinas?.length === 0 && (
              <tr>
                <td className="vazio" colSpan={6}>
                  Nenhuma máquina cadastrada ainda.
                </td>
              </tr>
            )}
            {maquinas?.map((m) => (
              <tr key={m.id} className={m.ativo ? "" : "inativo"}>
                <td className="miniatura">
                  {m.foto_url ? (
                    <img src={m.foto_url} alt="" loading="lazy" />
                  ) : (
                    <span className="sem-foto">
                      <Cog size={18} />
                    </span>
                  )}
                </td>
                <td>
                  <span className="nome">{m.nome}</span>
                  {m.observacoes && <small className="observacoes">{m.observacoes}</small>}
                </td>
                <td>{m.setor_nome ?? <span className="falta">Sem setor</span>}</td>
                <td className="numero">{m.quantidade}</td>
                <td>
                  <Interruptor
                    ligado={m.ativo}
                    rotulo={m.ativo ? "Ativa" : "Inativa"}
                    descricao={`${m.nome}: máquina ativa`}
                    desabilitado={!pode("editar") || alterarStatus.isPending}
                    aoAlternar={(ativo) => alterarStatus.mutate({ id: m.id, ativo })}
                  />
                </td>
                <td className="acoes">
                  {pode("editar") && (
                    <button className="botao botao-secundario botao-pequeno" onClick={() => setEditando(m)}>
                      <Pencil size={14} />
                      Editar
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {editando !== undefined && (
        <FormularioMaquina
          key={editando?.id ?? "nova"}
          maquina={editando ?? undefined}
          aoFechar={() => setEditando(undefined)}
        />
      )}
    </div>
  );
}

const paraTela = (valor: string | null) =>
  valor === null ? "" : Number(valor).toLocaleString("pt-BR", { maximumFractionDigits: 2 });

/**
 * Valor da hora-homem e margem da fábrica: entram no custo dos processos e no preço sugerido das fichas
 * técnicas (custo do processo = tempo × hora-homem ÷ 60; preço = custo × (1 + margem)).
 */
function ParametrosFabrica({ podeEditar }: { podeEditar: boolean }) {
  const { data: parametros, error } = useParametrosFabrica();
  const salvar = useSalvarParametros();
  const [hora, setHora] = useState<string | null>(null);
  const [margem, setMargem] = useState<string | null>(null);
  const erros = errosDosCampos(salvar.error);
  // null = campo não mexido: mostra o valor salvo.
  const horaTela = hora ?? paraTela(parametros?.valor_hora_homem ?? null);
  const margemTela = margem ?? paraTela(parametros?.margem ?? null);
  const alterado = hora !== null || margem !== null;

  function enviar(evento: FormEvent) {
    evento.preventDefault();
    salvar.mutate(
      {
        ...(hora !== null ? { valor_hora_homem: paraDecimal(hora) || null } : {}),
        ...(margem !== null ? { margem: paraDecimal(margem) || "0" } : {}),
      },
      {
        onSuccess: () => {
          setHora(null);
          setMargem(null);
        },
      },
    );
  }

  return (
    <form className="cartao parametros-fabrica" onSubmit={enviar} noValidate>
      <div className="texto">
        <h2>Custos da ficha técnica</h2>
        <p>
          O custo de cada processo é o tempo × o valor da hora-homem; o preço sugerido é o custo do produto +
          a margem da fábrica.
        </p>
      </div>
      <div className="campo">
        <label htmlFor="parametros-hora">Valor da hora-homem (R$)</label>
        <input
          id="parametros-hora"
          inputMode="decimal"
          value={horaTela}
          placeholder="Não cadastrado"
          disabled={!podeEditar || !parametros}
          onChange={(e) => setHora(e.target.value.replace(/[^\d,.]/g, ""))}
          aria-invalid={erros.valor_hora_homem ? true : undefined}
        />
        {erros.valor_hora_homem && <span className="erro-campo">{erros.valor_hora_homem}</span>}
      </div>
      <div className="campo">
        <label htmlFor="parametros-margem">Margem da fábrica (%)</label>
        <input
          id="parametros-margem"
          inputMode="decimal"
          value={margemTela}
          disabled={!podeEditar || !parametros}
          onChange={(e) => setMargem(e.target.value.replace(/[^\d,.]/g, ""))}
          aria-invalid={erros.margem ? true : undefined}
        />
        {erros.margem && <span className="erro-campo">{erros.margem}</span>}
      </div>
      {podeEditar && (
        <button type="submit" className="botao botao-primario" disabled={!alterado || salvar.isPending}>
          {salvar.isPending ? "Salvando…" : "Salvar"}
        </button>
      )}
      {(error || (salvar.error && Object.keys(erros).length === 0)) && (
        <span className="erro-campo" role="alert">
          {mensagemDeErro(error ?? salvar.error)}
        </span>
      )}
    </form>
  );
}

function FormularioMaquina({ maquina, aoFechar }: { maquina?: Maquina; aoFechar: () => void }) {
  const { data: setores } = useSetores();
  const [dados, setDados] = useState<DadosMaquina>(() =>
    maquina
      ? {
          nome: maquina.nome,
          setor: maquina.setor,
          quantidade: maquina.quantidade,
          observacoes: maquina.observacoes,
        }
      : VAZIO,
  );
  const [foto, setFoto] = useState<AcaoFoto>({ tipo: "manter" });
  const [erroFoto, setErroFoto] = useState<string | null>(null);
  const seletor = useRef<HTMLInputElement>(null);
  // Máquina nova gravada com a foto falhando: o próximo "Salvar" altera essa (não cria outra).
  const [gravada, setGravada] = useState<Maquina | undefined>(maquina);
  const salvar = useSalvarMaquina(gravada?.id);
  const erros = errosDosCampos(salvar.error);
  const erroGeral =
    erroFoto ?? (salvar.error && Object.keys(erros).length === 0 ? mensagemDeErro(salvar.error) : null);

  // Prévia do arquivo escolhido (antes de enviar). O link local é liberado ao trocar ou fechar.
  const previa = useMemo(() => (foto.tipo === "trocar" ? URL.createObjectURL(foto.arquivo) : null), [foto]);
  useEffect(() => () => (previa ? URL.revokeObjectURL(previa) : undefined), [previa]);
  const fotoAtual = foto.tipo === "remover" ? "" : (previa ?? gravada?.foto_url ?? "");

  // Setores ativos, e o atual mesmo se já foi desativado (para não sumir da tela).
  const opcoesSetor = setores?.filter((s) => s.ativo || s.id === maquina?.setor) ?? [];

  function mudar<K extends keyof DadosMaquina>(campo: K, valor: DadosMaquina[K]) {
    setDados((atual) => ({ ...atual, [campo]: valor }));
  }

  function enviar() {
    setErroFoto(null);
    salvar.mutate(
      { dados, foto },
      {
        onSuccess: ({ maquina: salva, erroFoto: falhaFoto }) => {
          if (!falhaFoto) {
            aoFechar();
            return;
          }
          setGravada(salva);
          setErroFoto(`Máquina salva, mas a foto não foi: ${falhaFoto}`);
        },
      },
    );
  }

  return (
    <JanelaFormulario
      aberta
      titulo={maquina ? `Editar ${maquina.nome}` : "Cadastro de máquina"}
      textoSalvar="Salvar máquina"
      processando={salvar.isPending}
      erro={erroGeral}
      aoSalvar={enviar}
      aoFechar={aoFechar}
    >
      <div className="foto-maquina">
        <div className={`moldura${fotoAtual ? "" : " vazia"}`}>
          {fotoAtual ? <img src={fotoAtual} alt="Foto da máquina" /> : <Cog size={32} />}
        </div>
        <div className="acoes-foto">
          <input
            ref={seletor}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            hidden
            onChange={(e) => {
              const arquivo = e.target.files?.[0];
              if (arquivo) setFoto({ tipo: "trocar", arquivo });
              e.target.value = "";
            }}
          />
          <button
            type="button"
            className="botao botao-secundario botao-pequeno"
            onClick={() => seletor.current?.click()}
          >
            <ImagePlus size={14} />
            {fotoAtual ? "Trocar foto" : "Colocar foto"}
          </button>
          {fotoAtual && (
            <button
              type="button"
              className="botao-link perigo"
              onClick={() =>
                setFoto(
                  gravada?.foto_url && foto.tipo !== "trocar" ? { tipo: "remover" } : { tipo: "manter" },
                )
              }
            >
              <Trash2 size={14} />
              Tirar foto
            </button>
          )}
          <span className="ajuda">JPG, PNG ou WebP, até 10 MB.</span>
        </div>
      </div>

      <div className="campo">
        <label htmlFor="maquina-nome">Nome da máquina</label>
        <input
          id="maquina-nome"
          maxLength={80}
          value={dados.nome}
          placeholder="Ex.: OVERLOQUE"
          onChange={(e) => mudar("nome", e.target.value.toUpperCase())}
          aria-invalid={erros.nome ? true : undefined}
        />
        {erros.nome && <span className="erro-campo">{erros.nome}</span>}
      </div>
      <div className="campo">
        <label htmlFor="maquina-setor">Setor</label>
        <select
          id="maquina-setor"
          value={dados.setor ?? ""}
          onChange={(e) => mudar("setor", e.target.value ? Number(e.target.value) : null)}
          aria-invalid={erros.setor ? true : undefined}
        >
          <option value="">Sem setor</option>
          {opcoesSetor.map((s) => (
            <option key={s.id} value={s.id}>
              {s.nome}
              {s.ativo ? "" : " (inativo)"}
            </option>
          ))}
        </select>
        {erros.setor && <span className="erro-campo">{erros.setor}</span>}
      </div>
      <div className="campo">
        <label htmlFor="maquina-quantidade">Quantidade disponível</label>
        <input
          id="maquina-quantidade"
          inputMode="numeric"
          value={dados.quantidade}
          onChange={(e) => mudar("quantidade", Number(e.target.value.replace(/\D/g, "")) || 0)}
          aria-invalid={erros.quantidade ? true : undefined}
        />
        {erros.quantidade && <span className="erro-campo">{erros.quantidade}</span>}
      </div>
      <div className="campo">
        <label htmlFor="maquina-observacoes">
          Observações <span className="opcional">(opcional)</span>
        </label>
        <textarea
          id="maquina-observacoes"
          rows={3}
          value={dados.observacoes}
          onChange={(e) => mudar("observacoes", e.target.value)}
        />
      </div>
    </JanelaFormulario>
  );
}
