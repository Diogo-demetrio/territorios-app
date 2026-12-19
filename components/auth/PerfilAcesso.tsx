"use client";

import { KeyRound, ShieldCheck } from "lucide-react";
import { useState } from "react";

import { useAuth } from "@/components/auth/AuthProvider";
import { supabase } from "@/lib/supabase";

function tituloPapel(papel: string) {
  if (papel === "superadmin") return "Superadministrador";
  if (papel === "admin") return "Administrador";
  return "Suporte";
}

export default function PerfilAcesso() {
  const { usuario, recarregarUsuario } = useAuth();
  const [novaSenha, setNovaSenha] = useState("");
  const [confirmacao, setConfirmacao] = useState("");
  const [aberto, setAberto] = useState(Boolean(usuario?.deve_trocar_senha));
  const [salvando, setSalvando] = useState(false);

  if (!usuario) return null;
  async function trocarSenha() {
    if (novaSenha.length < 8) {
      alert("A nova senha precisa ter pelo menos 8 caracteres.");
      return;
    }

    if (novaSenha !== confirmacao) {
      alert("A confirmação da senha não confere.");
      return;
    }

    setSalvando(true);
    const { data: sessao } = await supabase.auth.getSession();
    const token = sessao.session?.access_token;
    if (!token) {
      setSalvando(false);
      alert("Sua sessão expirou. Entre novamente.");
      return;
    }

    const resposta = await fetch("/api/auth/minha-senha", {
      method: "PATCH",
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      body: JSON.stringify({ novaSenha }),
    });
    const dados = await resposta.json().catch(() => ({}));
    const erroSenha = resposta.ok ? null : new Error(dados.erro || "Não foi possível alterar a senha.");

    if (erroSenha) {
      setSalvando(false);
      alert(erroSenha.message || "Não foi possível alterar a senha.");
      return;
    }

    setSalvando(false);

    setNovaSenha("");
    setConfirmacao("");
    setAberto(false);
    await recarregarUsuario();
    alert("Senha alterada com sucesso.");
  }

  return (
    <section className="mt-5 rounded-[20px] border border-[#DDE2DB] bg-white p-4 shadow-[0_5px_20px_rgba(23,33,28,0.05)] sm:p-5">
      <div className="flex items-start gap-3">
        <div className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-[#DCE8D5] text-[#123D2C]">
          <ShieldCheck className="h-5 w-5" />
        </div>
        <div className="min-w-0 flex-1">
          <h2 className="font-bold text-[#17211C]">Meu perfil</h2>
          <p className="mt-1 text-sm text-[#6F7872]">{usuario.nome} · {tituloPapel(usuario.papel)}</p>
          {usuario.deve_trocar_senha && (
            <p className="mt-2 rounded-xl bg-[#B78335]/10 px-3 py-2 text-xs font-semibold text-[#805A23]">
              Sua senha provisória precisa ser trocada.
            </p>
          )}
        </div>
      </div>

      <button
        type="button"
        onClick={() => setAberto((valor) => !valor)}
        className="mt-4 flex min-h-11 w-full items-center justify-center gap-2 rounded-xl border border-[#8FAF72]/50 bg-[#DCE8D5]/60 px-4 py-2.5 text-sm font-semibold text-[#123D2C] transition hover:bg-[#DCE8D5]"
      >
        <KeyRound className="h-4 w-4" />
        {aberto ? "Fechar troca de senha" : "Trocar minha senha"}
      </button>

      {aberto && (
        <div className="mt-4 space-y-3 border-t border-[#DDE2DB] pt-4">
          <label className="block text-sm font-semibold text-[#17211C]">
            Nova senha
            <input
              type="password"
              autoComplete="new-password"
              value={novaSenha}
              onChange={(event) => setNovaSenha(event.target.value)}
              className="mt-1.5 w-full rounded-xl border border-[#DDE2DB] px-3 py-3 font-normal outline-none focus:border-[#2F6B4F] focus:ring-2 focus:ring-[#DCE8D5]"
            />
          </label>
          <label className="block text-sm font-semibold text-[#17211C]">
            Confirmar nova senha
            <input
              type="password"
              autoComplete="new-password"
              value={confirmacao}
              onChange={(event) => setConfirmacao(event.target.value)}
              className="mt-1.5 w-full rounded-xl border border-[#DDE2DB] px-3 py-3 font-normal outline-none focus:border-[#2F6B4F] focus:ring-2 focus:ring-[#DCE8D5]"
            />
          </label>
          <button
            type="button"
            onClick={trocarSenha}
            disabled={salvando}
            className="min-h-11 w-full rounded-xl bg-[#123D2C] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#0B2B20] disabled:opacity-60"
          >
            {salvando ? "Salvando..." : "Salvar nova senha"}
          </button>
        </div>
      )}
    </section>
  );
}
