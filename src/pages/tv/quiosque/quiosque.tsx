import { useQuery } from "@tanstack/react-query";
import { Tv } from "lucide-react";
import { useEffect, useState } from "react";

import { TvKanban } from "../kanban/kanban";
import { TvProducao } from "../producao/producao";
import { apiTv, ativacaoGuardada, tokenTv, tvPerdeuAcesso, type Ativacao } from "../tv_api";

import "./quiosque.css";

/** A cada quanto a TV não ativada pergunta se alguém já digitou o código. */
const INTERVALO_SITUACAO = 3_000;

/**
 * /tv: a TV da fábrica em modo quiosque, sem login de usuário.
 *
 * Sem token: mostra um código para ativar em Cadastros → TVs. Com token: abre a tela escolhida para a TV e
 * confere de tempos em tempos se ela continua ativa (desativada = volta para o código).
 */
export function TvQuiosque() {
  const [token, setToken] = useState(() => tokenTv.ler());

  if (!token) return <AtivarTv aoAtivar={setToken} />;
  return (
    <TvAtivada
      token={token}
      aoPerderAcesso={() => {
        tokenTv.limpar();
        setToken(null);
      }}
    />
  );
}

function TvAtivada({ token, aoPerderAcesso }: { token: string; aoPerderAcesso: () => void }) {
  const { data: tv, error } = useQuery({
    queryKey: ["tv", "eu", token],
    queryFn: ({ signal }) => apiTv.eu(signal),
    refetchInterval: 60_000,
    refetchIntervalInBackground: true,
    retry: (falhas, erro) => !tvPerdeuAcesso(erro) && falhas < 3,
  });

  useEffect(() => {
    if (tvPerdeuAcesso(error)) aoPerderAcesso();
  }, [error, aoPerderAcesso]);

  useEffect(() => {
    if (tv) document.title = `${tv.nome} · HUB`;
  }, [tv]);

  if (!tv) {
    return (
      <div className="tv-quiosque">
        <p className="aviso">{error ? "Sem conexão com o HUB. Tentando de novo…" : "Carregando…"}</p>
      </div>
    );
  }
  return tv.tela === "producao" ? <TvProducao naTv /> : <TvKanban naTv />;
}

function AtivarTv({ aoAtivar }: { aoAtivar: (token: string) => void }) {
  const [ativacao, setAtivacao] = useState<Ativacao | null>(() => ativacaoGuardada.ler());
  const [erro, setErro] = useState(false);
  const [agora, setAgora] = useState(() => Date.now());

  // Pede um código novo quando não tem (ou quando o anterior venceu).
  useEffect(() => {
    if (ativacao) return;
    let cancelado = false;
    let espera: number | undefined;
    const pedir = () => {
      apiTv
        .pedirCodigo()
        .then((nova) => {
          if (cancelado) return;
          ativacaoGuardada.salvar(nova);
          setErro(false);
          setAtivacao(nova);
        })
        .catch(() => {
          if (cancelado) return;
          setErro(true);
          espera = window.setTimeout(pedir, 10_000);
        });
    };
    pedir();
    return () => {
      cancelado = true;
      window.clearTimeout(espera);
    };
  }, [ativacao]);

  // Pergunta se já ativaram. Expirou: pede outro código.
  useEffect(() => {
    if (!ativacao) return;
    const id = window.setInterval(() => {
      setAgora(Date.now());
      apiTv
        .situacao(ativacao.chave)
        .then((resposta) => {
          if (resposta.situacao === "ativada") {
            ativacaoGuardada.limpar();
            tokenTv.salvar(resposta.token);
            aoAtivar(resposta.token);
          }
        })
        .catch((e: unknown) => {
          if (e && typeof e === "object" && "status" in e && e.status === 404) {
            ativacaoGuardada.limpar();
            setAtivacao(null);
          }
        });
    }, INTERVALO_SITUACAO);
    return () => window.clearInterval(id);
  }, [ativacao, aoAtivar]);

  const minutos = ativacao
    ? Math.max(0, Math.ceil((new Date(ativacao.expira_em).getTime() - agora) / 60_000))
    : 0;

  return (
    <div className="tv-quiosque">
      <div className="ativar">
        <Tv size={72} strokeWidth={1.5} />
        <h1>Ativar esta TV</h1>
        {ativacao ? (
          <>
            <p>
              No HUB, abra <strong>Cadastros › TVs</strong>, clique em <strong>Ativar TV</strong> e digite o
              código:
            </p>
            <p className="codigo" aria-label={`Código ${ativacao.codigo.split("").join(" ")}`}>
              {ativacao.codigo}
            </p>
            <p className="validade">Vale por mais {minutos} min. Depois aparece um código novo sozinho.</p>
          </>
        ) : (
          <p className="aviso">{erro ? "Sem conexão com o HUB. Tentando de novo…" : "Gerando o código…"}</p>
        )}
      </div>
    </div>
  );
}
