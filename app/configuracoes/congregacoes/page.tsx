"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { useAuth } from "@/components/auth/AuthProvider";
import MobileBottomNav from "@/components/layout/MobileBottomNav";
import { supabase } from "@/lib/supabase";

type Congregacao = {
  id: number;
  nome: string;
  numero_oficial: string | null;
  slug_publico: string | null;
  status_cadastro: string;
  ativa: boolean;
  idioma: string | null;
  estado_uf: string | null;
};

type Convite = {
  id: string;
  nome: string;
  email: string;
  criado_em: string;
  expira_em: string;
};

async function tokenAtual() {
  const { data } = await supabase.auth.getSession();
  return data.session?.access_token;
}

export default function CongregacoesPage() {
  const { usuario, isSuperAdmin } = useAuth();
  const [lista, setLista] = useState<Congregacao[]>([]);
  const [convites, setConvites] = useState<Convite[]>([]);
  const [nomeAdmin, setNomeAdmin] = useState("");
  const [emailAdmin, setEmailAdmin] = useState("");
  const [nome, setNome] = useState("");
  const [numero, setNumero] = useState("");
  const [idioma, setIdioma] = useState("portugues");
  const [estadoUf, setEstadoUf] = useState("SC");
  const [mensagem, setMensagem] = useState("");
  const [mensagemConvite, setMensagemConvite] = useState("");
  const [enviando, setEnviando] = useState(false);

  async function carregar() {
    const token = await tokenAtual();
    if (!token) return;
    const headers = { Authorization: `Bearer ${token}` };
    const [resCongregacoes, resConvites] = await Promise.all([
      fetch("/api/admin/congregacoes", { headers, cache: "no-store" }),
      fetch("/api/admin/convites-congregacao", { headers, cache: "no-store" }),
    ]);
    const [dadosCongregacoes, dadosConvites] = await Promise.all([
      resCongregacoes.json().catch(() => ({})),
      resConvites.json().catch(() => ({})),
    ]);
    setLista(dadosCongregacoes.congregacoes ?? []);
    setConvites(dadosConvites.convites ?? []);
    if (!resConvites.ok) {
      setMensagemConvite(dadosConvites.erro || "Não foi possível carregar os convites.");
    }
  }

  useEffect(() => {
    if (!isSuperAdmin) return;
    let ativo = true;
    async function iniciarCarregamento() {
      if (ativo) await carregar();
    }
    void iniciarCarregamento();
    return () => { ativo = false; };
  }, [isSuperAdmin]);

  async function convidar(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMensagemConvite("");
    setEnviando(true);
    const token = await tokenAtual();
    const response = await fetch("/api/admin/convites-congregacao", {
      method: "POST",
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      body: JSON.stringify({ nome: nomeAdmin, email: emailAdmin }),
    });
    const data = await response.json().catch(() => ({}));
    setEnviando(false);
    if (!response.ok) {
      setMensagemConvite(data.erro || "Não foi possível enviar o convite.");
      return;
    }
    setMensagemConvite(`Convite enviado para ${data.email}. O link expira em 7 dias.`);
    setNomeAdmin("");
    setEmailAdmin("");
    await carregar();
  }

  async function cancelarConvite(id: string) {
    if (!window.confirm("Cancelar este convite? O link deixará de funcionar e a conta convidada será removida.")) return;
    const token = await tokenAtual();
    const response = await fetch("/api/admin/convites-congregacao", {
      method: "PATCH",
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      body: JSON.stringify({ id }),
    });
    const data = await response.json().catch(() => ({}));
    setMensagemConvite(response.ok ? "Convite cancelado." : data.erro || "Não foi possível cancelar o convite.");
    await carregar();
  }

  async function criar(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMensagem("");
    const token = await tokenAtual();
    const response = await fetch("/api/admin/congregacoes", {
      method: "POST",
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      body: JSON.stringify({ nome, numeroOficial: numero, idioma, estadoUf }),
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      setMensagem(data.erro || "Não foi possível criar a congregação.");
      return;
    }
    setNome("");
    setNumero("");
    setMensagem("Congregação criada e aguardando aprovação.");
    await carregar();
  }

  async function alterar(id: number, status: string) {
    const token = await tokenAtual();
    await fetch("/api/admin/congregacoes", {
      method: "PATCH",
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      body: JSON.stringify({ id, status }),
    });
    await carregar();
  }

  if (!usuario || !isSuperAdmin) {
    return <main className="mx-auto max-w-2xl p-6">Acesso permitido somente ao superadministrador.</main>;
  }

  return (
    <main className="min-h-screen bg-[#F4F5F0] pb-28 text-[#17211C] [font-family:var(--font-geist-sans),Arial,sans-serif]">
      <header className="sticky top-0 z-30 h-10 bg-[#123D2C] px-4 text-white shadow-[0_5px_20px_rgba(11,43,32,0.16)]">
        <div className="mx-auto flex h-full max-w-3xl items-center gap-3">
          <Link href="/configuracoes" aria-label="Voltar para configurações" className="grid h-8 w-8 shrink-0 place-items-center rounded-full text-[#DCE8D5] transition hover:bg-white/10">
            <ArrowLeft className="h-5 w-5" />
          </Link>
          <h1 className="truncate text-sm font-semibold">Congregações</h1>
        </div>
      </header>

      <div className="mx-auto max-w-3xl space-y-5 px-4 py-5">

      <section className="rounded-2xl border border-[#DDE2DB] bg-white p-5 shadow-sm">
        <h2 className="text-lg font-semibold">Convidar administrador</h2>
        <p className="mt-1 text-sm leading-6 text-[#6F7872]">Enviaremos um convite pessoal por e-mail. A pessoa define a senha e cadastra a congregação, que ficará aguardando sua aprovação.</p>
        <form onSubmit={convidar} className="mt-4 grid gap-3 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
          <label className="text-sm font-medium">Nome do administrador
            <input required minLength={2} value={nomeAdmin} onChange={(event) => setNomeAdmin(event.target.value)} className="mt-1.5 w-full rounded-xl border border-[#DDE2DB] px-3 py-2.5" />
          </label>
          <label className="text-sm font-medium">E-mail
            <input required type="email" value={emailAdmin} onChange={(event) => setEmailAdmin(event.target.value)} className="mt-1.5 w-full rounded-xl border border-[#DDE2DB] px-3 py-2.5" />
          </label>
          <button disabled={enviando} className="rounded-xl bg-[#123D2C] px-4 py-2.5 font-semibold text-white transition hover:bg-[#0B2B20] disabled:opacity-60">
            {enviando ? "Enviando..." : "Enviar convite"}
          </button>
        </form>
        {mensagemConvite && <p role="status" className="mt-3 rounded-xl bg-[#F3F6EF] p-3 text-sm">{mensagemConvite}</p>}
        {convites.length > 0 && (
          <div className="mt-4 space-y-2">
            <h3 className="text-sm font-semibold">Convites pendentes</h3>
            {convites.map((convite) => (
              <article key={convite.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#E5E9E2] p-3">
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold">{convite.nome}</p>
                  <p className="truncate text-xs text-[#6F7872]">{convite.email}</p>
                  <p className="mt-1 text-xs text-[#6F7872]">Expira em {new Date(convite.expira_em).toLocaleDateString("pt-BR")}</p>
                </div>
                <button type="button" onClick={() => void cancelarConvite(convite.id)} className="rounded-lg border border-[#DDE2DB] px-3 py-2 text-sm font-medium text-[#6F7872] hover:bg-[#F4F5F0]">Cancelar</button>
              </article>
            ))}
          </div>
        )}
      </section>

      <details className="rounded-2xl border border-[#DDE2DB] bg-white p-5 shadow-sm">
        <summary className="cursor-pointer font-semibold">Cadastrar congregação manualmente</summary>
        <p className="mt-2 text-sm text-[#6F7872]">Use este cadastro se não for enviar um convite de administrador agora.</p>
        <form onSubmit={criar} className="mt-4 space-y-3">
          <input required value={nome} onChange={(event) => setNome(event.target.value)} placeholder="Nome da congregação" className="w-full rounded-xl border border-[#DDE2DB] p-3" />
          <input value={numero} onChange={(event) => setNumero(event.target.value)} placeholder="Número oficial (opcional)" className="w-full rounded-xl border border-[#DDE2DB] p-3" />
          <div className="flex gap-3">
            <select value={idioma} onChange={(event) => setIdioma(event.target.value)} className="rounded-xl border border-[#DDE2DB] p-3"><option value="portugues">Português</option><option value="espanhol">Espanhol</option><option value="outro">Outro</option></select>
            <input value={estadoUf} onChange={(event) => setEstadoUf(event.target.value.toUpperCase().slice(0, 2))} maxLength={2} placeholder="UF" className="w-24 rounded-xl border border-[#DDE2DB] p-3" />
          </div>
          <button className="rounded-xl bg-[#123D2C] px-4 py-3 font-semibold text-white">Criar congregação</button>
          {mensagem && <p className="text-sm">{mensagem}</p>}
        </form>
      </details>

      <div className="space-y-3">
        {lista.map((congregacao) => (
          <article key={congregacao.id} className="rounded-2xl border border-[#DDE2DB] bg-white p-4">
            <div className="flex justify-between gap-3">
              <div>
                <h2 className="font-bold">{congregacao.nome}</h2>
                <p className="text-sm text-[#6F7872]">Nº {congregacao.numero_oficial || "a definir"} · {congregacao.idioma || "-"} · {congregacao.estado_uf || "-"}</p>
                <p className="text-sm">Status: <strong>{congregacao.status_cadastro}</strong></p>
                {congregacao.slug_publico && <p className="break-all text-xs text-[#6F7872]">/c/{congregacao.slug_publico}</p>}
              </div>
              <div className="flex gap-2">
                {congregacao.status_cadastro !== "aprovada" && <button onClick={() => void alterar(congregacao.id, "aprovada")} className="h-fit rounded-lg bg-[#DCE8D5] px-3 py-2 text-sm">Aprovar</button>}
                {congregacao.status_cadastro === "aprovada" && <button onClick={() => void alterar(congregacao.id, "suspensa")} className="h-fit rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">Suspender</button>}
              </div>
            </div>
          </article>
        ))}
      </div>
      </div>
      <MobileBottomNav congregacaoId="" variant="green" activeItem="congregacoes" superAdmin />
    </main>
  );
}
