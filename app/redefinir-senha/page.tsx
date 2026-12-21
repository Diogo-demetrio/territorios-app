"use client";

import Link from "next/link";
import { useEffect, useState, type FormEvent } from "react";
import { ArrowLeft, CheckCircle2, LockKeyhole } from "lucide-react";
import { supabase } from "@/lib/supabase";

export default function RedefinirSenhaPage() {
  const [sessaoValida, setSessaoValida] = useState(false);
  const [carregando, setCarregando] = useState(true);
  const [senha, setSenha] = useState("");
  const [confirmacao, setConfirmacao] = useState("");
  const [mensagem, setMensagem] = useState("");
  const [salva, setSalva] = useState(false);

  useEffect(() => {
    let ativo = true;

    async function verificarSessao() {
      const { data, error } = await supabase.auth.getSession();
      if (ativo) {
        setSessaoValida(!error && Boolean(data.session));
        setCarregando(false);
      }
    }

    void verificarSessao();
    const { data: { subscription } } = supabase.auth.onAuthStateChange((evento, session) => {
      if (!ativo) return;
      if (evento === "PASSWORD_RECOVERY" || session) {
        setSessaoValida(Boolean(session));
        setCarregando(false);
      }
    });

    return () => {
      ativo = false;
      subscription.unsubscribe();
    };
  }, []);

  async function salvarNovaSenha(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMensagem("");

    if (senha.length < 8) {
      setMensagem("A senha precisa ter pelo menos 8 caracteres.");
      return;
    }
    if (senha !== confirmacao) {
      setMensagem("As senhas não coincidem.");
      return;
    }

    setCarregando(true);
    const { error } = await supabase.auth.updateUser({ password: senha });
    setCarregando(false);

    if (error) {
      setMensagem(error.message);
      return;
    }

    setSalva(true);
    setMensagem("Senha atualizada. Você já pode acessar o app com a nova senha.");
    setSenha("");
    setConfirmacao("");
  }

  return (
    <main className="min-h-screen bg-[#F4F5F0] px-4 text-[#17211C] [font-family:var(--font-geist-sans),Arial,sans-serif]">
      <header className="sticky top-0 z-30 h-10 bg-[#123D2C] px-4 text-white shadow-[0_5px_20px_rgba(11,43,32,0.16)]">
        <div className="mx-auto flex h-full max-w-3xl items-center gap-3">
          <Link href="/configuracoes" aria-label="Voltar ao acesso administrativo" className="grid h-8 w-8 place-items-center rounded-full text-[#DCE8D5] hover:bg-white/10">
            <ArrowLeft className="h-5 w-5" />
          </Link>
          <h1 className="text-sm font-semibold">Redefinir senha</h1>
        </div>
      </header>

      <section className="mx-auto mt-8 w-full max-w-md rounded-2xl border border-[#DDE2DB] bg-white p-6 shadow-sm">
        <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-[#DCE8D5] text-[#123D2C]">
          {salva ? <CheckCircle2 className="h-6 w-6" /> : <LockKeyhole className="h-6 w-6" />}
        </div>
        <h2 className="text-xl font-semibold">Crie uma nova senha</h2>

        {carregando ? (
          <p className="mt-3 text-sm text-[#6F7872]">Validando o link de recuperação…</p>
        ) : salva ? (
          <>
            <p role="status" className="mt-3 rounded-xl bg-[#F3F6EF] p-3 text-sm text-[#31523D]">{mensagem}</p>
            <Link href="/configuracoes" className="mt-5 inline-flex rounded-xl bg-[#123D2C] px-4 py-3 text-sm font-semibold text-white">Ir para o acesso administrativo</Link>
          </>
        ) : sessaoValida ? (
          <form onSubmit={salvarNovaSenha} className="mt-4 space-y-3">
            <label className="block text-sm font-medium">Nova senha
              <input required type="password" autoComplete="new-password" minLength={8} value={senha} onChange={(event) => setSenha(event.target.value)} className="mt-1.5 w-full rounded-xl border border-[#DDE2DB] p-3 outline-none focus:border-[#2F6B4F] focus:ring-2 focus:ring-[#DCE8D5]" />
            </label>
            <label className="block text-sm font-medium">Confirme a nova senha
              <input required type="password" autoComplete="new-password" minLength={8} value={confirmacao} onChange={(event) => setConfirmacao(event.target.value)} className="mt-1.5 w-full rounded-xl border border-[#DDE2DB] p-3 outline-none focus:border-[#2F6B4F] focus:ring-2 focus:ring-[#DCE8D5]" />
            </label>
            {mensagem && <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm text-red-800">{mensagem}</p>}
            <button disabled={carregando} className="w-full rounded-xl bg-[#123D2C] px-4 py-3 font-semibold text-white disabled:opacity-60">{carregando ? "Salvando…" : "Salvar nova senha"}</button>
          </form>
        ) : (
          <>
            <p className="mt-3 text-sm leading-6 text-[#6F7872]">Este link expirou ou já foi usado. Volte ao acesso administrativo e solicite outro link com seu e-mail.</p>
            <Link href="/configuracoes" className="mt-5 inline-flex rounded-xl bg-[#123D2C] px-4 py-3 text-sm font-semibold text-white">Voltar ao acesso administrativo</Link>
          </>
        )}
      </section>
    </main>
  );
}
