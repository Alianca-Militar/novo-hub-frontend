import { useState } from "react";

import "./avatar.css";

interface PropsAvatar {
  nome: string;
  /** Link da foto. Vazio, ou se a imagem não carregar, mostra as iniciais. */
  url?: string;
  iniciais?: string;
  tamanho?: number;
}

/** Mesma regra do backend (avatar_iniciais): primeira letra do primeiro e do último nome. */
function calcularIniciais(nome: string): string {
  const partes = nome.trim().split(/\s+/).filter(Boolean);
  if (partes.length === 0) return "?";
  const letras = partes[0][0] + (partes.length > 1 ? partes[partes.length - 1][0] : "");
  return letras.toUpperCase();
}

/** Foto do usuário, ou um círculo com as iniciais (avatar auxiliar). */
export function Avatar({ nome, url, iniciais, tamanho = 32 }: PropsAvatar) {
  const [falhou, setFalhou] = useState<string | null>(null);
  const letras = iniciais || calcularIniciais(nome);
  const estilo = { width: tamanho, height: tamanho, fontSize: Math.round(tamanho * 0.4) };

  if (url && falhou !== url) {
    return (
      <img
        className="avatar"
        src={url}
        alt={nome}
        title={nome}
        style={estilo}
        onError={() => setFalhou(url)}
      />
    );
  }
  return (
    <span className="avatar avatar-iniciais" title={nome} aria-label={nome} style={estilo}>
      {letras}
    </span>
  );
}
