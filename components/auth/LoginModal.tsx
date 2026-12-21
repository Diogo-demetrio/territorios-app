"use client";

import { useState } from "react";
import { loginUsuario } from "@/lib/auth";
import { useAuth } from "@/components/auth/AuthProvider";
import { supabase } from "@/lib/supabase";

export default function LoginModal({
  aberto,
  fechar,
  aoEntrar,
}: {
  aberto: boolean;
  fechar: () => void;
  aoEntrar?: () => void | Promise<void>;
}) {
  const { recarregarUsuario } = useAuth();

  const [email, setEmail] = useState("");
  const [senha, setSenha] = useState("");
  const [carregando, setCarregando] = useState(false);
  const [recuperacao, setRecuperacao] = useState("");

  if (!aberto) return null;

  async function entrar() {
    if (!email.trim()) {
      return alert("Informe o e-mail.");
    }

    if (!senha.trim()) {
      return alert("Informe a senha.");
    }

    try {
      setCarregando(true);

      await loginUsuario(email, senha);
      await recarregarUsuario();

      setEmail("");
      setSenha("");
      fechar();
      await aoEntrar?.();
    } catch (error: unknown) {
      alert(
        (error instanceof Error ? error.message : null) ||
          "E-mail ou senha inválidos."
      );
    } finally {
      setCarregando(false);
    }
  }

  async function recuperarSenha() {
    if (!email.trim()) {
      setRecuperacao("Informe seu e-mail para receber o link de redefinição.");
      return;
    }

    setCarregando(true);
    setRecuperacao("");
    const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
      redirectTo: `${window.location.origin}/redefinir-senha`,
    });
    setCarregando(false);

    setRecuperacao(
      error
        ? error.message
        : "Se este e-mail estiver cadastrado, enviaremos um link para redefinir a senha. Confira também o spam."
    );
  }

  function pressionarTecla(
    event: React.KeyboardEvent<HTMLInputElement>
  ) {
    if (event.key === "Enter" && !carregando) {
      entrar();
    }
  }

  return (
    <div className="fixed inset-0 z-[999] flex items-center justify-center bg-black/40 px-4">
      <div className="w-full max-w-sm rounded-3xl bg-white p-6 shadow-2xl">
        <h2 className="mb-1 text-xl font-bold text-[#123D2C]">
          Acesso administrativo
        </h2>

        <p className="mb-5 text-sm text-slate-500">
          Entre para acessar as funções autorizadas do
          aplicativo.
        </p>

        <label className="mb-1 block text-xs font-semibold text-slate-600">
          E-mail
        </label>

        <input
          type="email"
          autoComplete="email"
          value={email}
          onChange={(event) =>
            setEmail(event.target.value)
          }
          onKeyDown={pressionarTecla}
          placeholder="seuemail@exemplo.com"
          className="mb-3 w-full rounded-xl border border-[#DDE2DB] p-3 text-sm outline-none focus:border-[#2F6B4F] focus:ring-2 focus:ring-[#DCE8D5]"
        />

        <label className="mb-1 block text-xs font-semibold text-slate-600">
          Senha
        </label>

        <input
          type="password"
          autoComplete="current-password"
          value={senha}
          onChange={(event) =>
            setSenha(event.target.value)
          }
          onKeyDown={pressionarTecla}
          placeholder="Sua senha"
          className="mb-5 w-full rounded-xl border border-[#DDE2DB] p-3 text-sm outline-none focus:border-[#2F6B4F] focus:ring-2 focus:ring-[#DCE8D5]"
        />

        {recuperacao && (
          <p role="status" className="mb-3 rounded-xl bg-[#F3F6EF] p-3 text-sm text-[#31523D]">
            {recuperacao}
          </p>
        )}

        <button
          type="button"
          onClick={() => void recuperarSenha()}
          disabled={carregando}
          className="mb-5 text-sm font-semibold text-[#2F6B4F] underline underline-offset-2 disabled:opacity-60"
        >
          Esqueci minha senha
        </button>

        <div className="flex gap-2">
          <button
            type="button"
            onClick={fechar}
            disabled={carregando}
            className="flex-1 rounded-xl border border-[#DDE2DB] py-3 text-sm font-semibold text-[#4E5B54] transition hover:bg-[#F4F5F0] disabled:opacity-60"
          >
            Cancelar
          </button>

          <button
            type="button"
            onClick={entrar}
            disabled={carregando}
            className="flex-1 rounded-xl bg-[#123D2C] py-3 text-sm font-semibold text-white transition hover:bg-[#0B2B20] disabled:opacity-60"
          >
            {carregando ? "Entrando..." : "Entrar"}
          </button>
        </div>
      </div>
    </div>
  );
}
