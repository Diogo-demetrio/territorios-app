"use client";

import Link from "next/link";
import { useEffect, useState, type FormEvent } from "react";
import { CheckCircle2, LoaderCircle, ShieldCheck } from "lucide-react";
import { supabase } from "@/lib/supabase";

type Convite = { nome: string; email: string };

export default function AceitarConviteCongregacaoPage() {
  const [convite, setConvite] = useState<Convite | null>(null);
  const [erroConvite, setErroConvite] = useState("");
  const [carregandoConvite, setCarregandoConvite] = useState(true);
  const [nomeCongregacao, setNomeCongregacao] = useState("");
  const [numeroOficial, setNumeroOficial] = useState("");
  const [idioma, setIdioma] = useState("portugues");
  const [estadoUf, setEstadoUf] = useState("");
  const [senha, setSenha] = useState("");
  const [confirmarSenha, setConfirmarSenha] = useState("");
  const [enviando, setEnviando] = useState(false);
  const [mensagem, setMensagem] = useState("");
  const [concluido, setConcluido] = useState(false);

  useEffect(() => {
    let ativo = true;
    async function carregarConvite() {
      const { data: sessionData } = await supabase.auth.getSession();
      const session = sessionData.session;
      if (!session) {
        if (ativo) {
          setErroConvite("Abra o link original enviado por e-mail e entre com a conta convidada.");
          setCarregandoConvite(false);
        }
        return;
      }

      const response = await fetch("/api/convite-congregacao/aceitar", {
        headers: { Authorization: `Bearer ${session.access_token}` },
        cache: "no-store",
      });
      const data = await response.json().catch(() => ({}));
      if (!ativo) return;
      if (!response.ok) setErroConvite(data.erro || "Não foi possível validar este convite.");
      else setConvite({ nome: data.nome, email: data.email });
      setCarregandoConvite(false);
    }
    void carregarConvite();
    return () => { ativo = false; };
  }, []);

  async function aceitarConvite(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMensagem("");
    if (senha.length < 6) {
      setMensagem("Escolha uma senha com pelo menos 6 caracteres.");
      return;
    }
    if (senha !== confirmarSenha) {
      setMensagem("As senhas não coincidem.");
      return;
    }

    setEnviando(true);
    const { error: erroSenha } = await supabase.auth.updateUser({ password: senha });
    if (erroSenha) {
      setMensagem(erroSenha.message || "Não foi possível definir a senha.");
      setEnviando(false);
      return;
    }

    const { data: sessionData } = await supabase.auth.getSession();
    const accessToken = sessionData.session?.access_token;
    if (!accessToken) {
      setMensagem("Sua sessão expirou. Abra novamente o link do convite.");
      setEnviando(false);
      return;
    }

    const response = await fetch("/api/convite-congregacao/aceitar", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ nomeCongregacao, numeroOficial, idioma, estadoUf }),
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      setMensagem(data.erro || "Não foi possível cadastrar a congregação.");
      setEnviando(false);
      return;
    }
    await supabase.auth.signOut();
    setConcluido(true);
    setEnviando(false);
  }

  return (
    <main className="min-h-screen bg-[#F4F5F0] px-4 py-8 text-[#17211C]">
      <section className="mx-auto w-full max-w-xl rounded-[24px] border border-[#DDE2DB] bg-white p-5 shadow-[0_8px_28px_rgba(18,61,44,0.08)] sm:p-7">
        <div className="mb-5 flex items-center gap-3">
          <div className="grid h-11 w-11 place-items-center rounded-2xl bg-[#DCE8D5] text-[#123D2C]"><ShieldCheck className="h-6 w-6" /></div>
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.12em] text-[#2F6B4F]">Convite de administrador</p>
            <h1 className="text-xl font-bold">Configurar congregação</h1>
          </div>
        </div>

        {carregandoConvite ? (
          <p className="flex items-center gap-2 text-sm text-[#6F7872]"><LoaderCircle className="h-4 w-4 animate-spin" /> Verificando o convite...</p>
        ) : concluido ? (
          <div className="rounded-2xl border border-[#BFDCC6] bg-[#EAF7EC] p-4 text-[#245A36]">
            <CheckCircle2 className="mb-2 h-6 w-6" />
            <h2 className="font-semibold">Cadastro enviado para aprovação</h2>
            <p className="mt-1 text-sm leading-6">A congregação e sua conta de administrador foram cadastradas. O superadministrador precisa aprovar a congregação antes que ela fique disponível no aplicativo.</p>
          </div>
        ) : erroConvite ? (
          <div className="rounded-2xl border border-red-200 bg-red-50 p-4 text-sm leading-6 text-red-800">{erroConvite}</div>
        ) : convite ? (
          <>
            <p className="mb-5 text-sm text-[#6F7872]">Convite enviado para <strong className="text-[#17211C]">{convite.email}</strong>. Defina sua senha e informe os dados da congregação.</p>
            <form onSubmit={aceitarConvite} className="space-y-4">
              <label className="block text-sm font-medium">Nome do administrador
                <input value={convite.nome} readOnly className="mt-1.5 w-full rounded-xl border border-[#DDE2DB] bg-[#F7F8F5] px-3 py-2.5 text-[#6F7872]" />
              </label>
              <label className="block text-sm font-medium">Nome da congregação
                <input required minLength={2} value={nomeCongregacao} onChange={(event) => setNomeCongregacao(event.target.value)} className="mt-1.5 w-full rounded-xl border border-[#DDE2DB] px-3 py-2.5" placeholder="Ex. Congregação Espanhol Içara" />
              </label>
              <label className="block text-sm font-medium">Número oficial <span className="font-normal text-[#6F7872]">(opcional)</span>
                <input value={numeroOficial} onChange={(event) => setNumeroOficial(event.target.value)} className="mt-1.5 w-full rounded-xl border border-[#DDE2DB] px-3 py-2.5" />
              </label>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <label className="block text-sm font-medium">Idioma
                  <select value={idioma} onChange={(event) => setIdioma(event.target.value)} className="mt-1.5 w-full rounded-xl border border-[#DDE2DB] bg-white px-3 py-2.5">
                    <option value="portugues">Português</option><option value="espanhol">Espanhol</option><option value="outro">Outro</option>
                  </select>
                </label>
                <label className="block text-sm font-medium">Estado
                  <input required value={estadoUf} onChange={(event) => setEstadoUf(event.target.value.toUpperCase().slice(0, 2))} maxLength={2} className="mt-1.5 w-full rounded-xl border border-[#DDE2DB] px-3 py-2.5 uppercase" placeholder="SC" />
                </label>
              </div>
              <label className="block text-sm font-medium">Criar senha
                <input required type="password" minLength={6} autoComplete="new-password" value={senha} onChange={(event) => setSenha(event.target.value)} className="mt-1.5 w-full rounded-xl border border-[#DDE2DB] px-3 py-2.5" />
              </label>
              <label className="block text-sm font-medium">Confirmar senha
                <input required type="password" minLength={6} autoComplete="new-password" value={confirmarSenha} onChange={(event) => setConfirmarSenha(event.target.value)} className="mt-1.5 w-full rounded-xl border border-[#DDE2DB] px-3 py-2.5" />
              </label>
              {mensagem && <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm text-red-800">{mensagem}</p>}
              <button disabled={enviando} className="w-full rounded-xl bg-[#123D2C] px-4 py-3 font-semibold text-white transition hover:bg-[#0B2B20] disabled:opacity-60">
                {enviando ? "Enviando cadastro..." : "Criar conta e enviar para aprovação"}
              </button>
            </form>
          </>
        ) : null}

        <p className="mt-5 text-center text-xs text-[#7A837D]">O convite é pessoal, expira em 7 dias e só pode ser usado uma vez.</p>
        <div className="mt-4 text-center"><Link href="/" className="text-sm font-semibold text-[#2F6B4F] hover:underline">Voltar ao aplicativo</Link></div>
      </section>
    </main>
  );
}
