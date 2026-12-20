"use client";

import { useEffect, useState } from "react";
import { BookOpen, CheckCircle2, ChevronDown, CircleHelp, LockKeyhole, MapPinned, MessageCircle, Pencil, ShieldCheck, Users } from "lucide-react";
import { useAuth } from "@/components/auth/AuthProvider";
import MobileBottomNav from "@/components/layout/MobileBottomNav";

type Idioma = "pt" | "es";

const publico = {
  pt: {
    titulo: "Como usar o aplicativo",
    subtitulo: "Um guia rápido para encontrar e visitar os territórios.",
    passos: [
      ["Escolha um território", "Abra Territórios e escolha a cidade e o território que você vai trabalhar.", MapPinned],
      ["Consulte os endereços", "Toque em um endereço para ver os detalhes, abrir no Maps ou copiar a mensagem.", BookOpen],
      ["Consulte o status", "Veja o status atualizado do endereço. Somente usuários de suporte ou administradores podem alterar essas informações.", CheckCircle2],
      ["Envie pelo WhatsApp", "Use WhatsApp para copiar a mensagem completa do território e abrir o aplicativo de mensagens.", MessageCircle],
    ] as const,
    dica: "A localização no mapa é apenas do seu aparelho e não é salva no sistema.",
  },
  es: {
    titulo: "Cómo usar la aplicación",
    subtitulo: "Una guía rápida para encontrar y visitar los territorios.",
    passos: [
      ["Elija un territorio", "Abra Territorios y elija la ciudad y el territorio que va a trabajar.", MapPinned],
      ["Consulte las direcciones", "Toque una dirección para ver los detalles, abrir Maps o copiar el mensaje.", BookOpen],
      ["Consulte el estado", "Vea el estado actualizado de la dirección. Solo los usuarios de soporte o administradores pueden cambiar esta información.", CheckCircle2],
      ["Envíe por WhatsApp", "Use WhatsApp para copiar el mensaje completo del territorio y abrir la aplicación de mensajes.", MessageCircle],
    ] as const,
    dica: "La ubicación del mapa solo corresponde a su dispositivo y no se guarda en el sistema.",
  },
};

const suporte = {
  pt: [
    ["Acessar a congregação", "Entre pelo link da congregação e use Acesso administrativo para entrar com seu usuário de suporte.", LockKeyhole],
    ["Atualizar o status", "No endereço, o suporte pode alterar somente o status da visita e a data da última visita.", CheckCircle2],
    ["Consultar limites", "Use o mapa e os limites para orientar os publicadores. A localização do aparelho é apenas temporária.", MapPinned],
    ["Usar o perfil", "Em Configurações, abra seu perfil para trocar a senha provisória e atualizar sua própria senha.", Pencil],
  ],
  es: [
    ["Acceder a la congregación", "Entre por el enlace de la congregación y use Acceso administrativo con su usuario de soporte.", LockKeyhole],
    ["Actualizar el estado", "En la dirección, el soporte solo puede cambiar el estado de la visita y la fecha de la última visita.", CheckCircle2],
    ["Consultar límites", "Use el mapa y los límites para orientar a los publicadores. La ubicación del dispositivo es solo temporal.", MapPinned],
    ["Usar el perfil", "En Configuración, abra su perfil para cambiar la contraseña provisoria y actualizar su propia contraseña.", Pencil],
  ],
} as const;

const administrador = [
  ["Gerenciar endereços", "Cadastre, edite, inative e reative endereços. Confira cidade, bairro, território e número antes de salvar.", BookOpen],
  ["Gerenciar territórios", "Crie territórios, associe endereços e acompanhe os status de atendimento.", MapPinned],
  ["Gerenciar usuários", "Cadastre suporte e administradores, altere dados, ative ou desative acessos e envie instruções de senha.", Users],
  ["Configurar cidades e limites", "Cadastre cidades e limites da congregação. A importação KML deve conter um único polígono macro por arquivo.", ShieldCheck],
] as const;

function Passo({ titulo, texto, Icon }: { titulo: string; texto: string; Icon: React.ElementType }) {
  const [aberto, setAberto] = useState(true);
  return (
    <button type="button" onClick={() => setAberto(!aberto)} className="w-full rounded-2xl border border-[#DDE2DB] bg-white p-4 text-left shadow-sm transition hover:border-[#8FAF72]">
      <div className="flex items-center gap-3">
        <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-[#DCE8D5] text-[#123D2C]"><Icon className="h-5 w-5" /></span>
        <span className="flex-1 font-bold text-[#17211C]">{titulo}</span>
        <ChevronDown className={`h-5 w-5 text-[#557064] transition ${aberto ? "rotate-180" : ""}`} />
      </div>
      {aberto && <p className="ml-14 mt-3 text-sm leading-6 text-[#557064]">{texto}</p>}
    </button>
  );
}

export default function AjudaPage() {
  const { usuario, isAdmin, isSuporte, carregando } = useAuth();
  const [slugPublico, setSlugPublico] = useState<string>();
  useEffect(() => {
    setSlugPublico(new URLSearchParams(window.location.search).get("congregacao") || undefined);
  }, []);
  const [idioma, setIdioma] = useState<Idioma>("pt");
  const texto = publico[idioma];
  const perfil = !carregando && usuario ? (isAdmin ? "Administrador" : isSuporte ? "Suporte" : "Usuário") : "Publicador";
  const passos = perfil === "Administrador" ? administrador : perfil === "Suporte" ? suporte[idioma] : texto.passos;

  return (
    <main className="min-h-screen bg-[#F4F5F0] pb-28 text-[#17211C]">
      <header className="sticky top-0 z-20 h-10 bg-[#123D2C] px-4 text-white shadow-[0_5px_20px_rgba(11,43,32,0.16)]">
        <div className="mx-auto flex h-full max-w-3xl items-center justify-between gap-3">
          <div className="flex min-w-0 items-center gap-2 text-[#DCE8D5]"><CircleHelp className="h-5 w-5 shrink-0" /><span className="truncate text-sm font-semibold">Central de ajuda</span></div>
          {(perfil === "Publicador" || perfil === "Suporte") && <div className="inline-flex shrink-0 rounded-lg bg-white/10 p-0.5"><button type="button" onClick={() => setIdioma("pt")} className={`rounded-md px-2 py-1 text-xs font-semibold ${idioma === "pt" ? "bg-white text-[#123D2C]" : "text-white"}`}>Português</button><button type="button" onClick={() => setIdioma("es")} className={`rounded-md px-2 py-1 text-xs font-semibold ${idioma === "es" ? "bg-white text-[#123D2C]" : "text-white"}`}>Español</button></div>}
        </div>
      </header>
      <section className="mx-auto max-w-3xl space-y-4 px-5 py-6">
        <div className="rounded-2xl bg-[#123D2C] p-4 text-white shadow-sm">
          <h1 className="text-xl font-bold">{perfil === "Publicador" ? texto.titulo : perfil === "Suporte" ? (idioma === "pt" ? "Ajuda para suporte" : "Ayuda para soporte") : "Ajuda para administrador"}</h1>
          <p className="mt-1 text-sm leading-6 text-[#DCE8D5]">{perfil === "Publicador" ? texto.subtitulo : perfil === "Suporte" && idioma === "es" ? "Vea lo que su perfil puede hacer y cómo realizar cada tarea." : "Veja o que seu perfil pode fazer e como realizar cada tarefa."}</p>
        </div>
        <div className="rounded-2xl border border-[#DDE2DB] bg-[#EAF2E5] p-4 text-sm leading-6 text-[#315541]">
          <strong>{perfil === "Publicador" ? (idioma === "pt" ? "Dica importante" : "Consejo importante") : idioma === "es" && perfil === "Suporte" ? "Orientación" : "Orientação"}</strong><br />
          {perfil === "Publicador" ? texto.dica : idioma === "es" && perfil === "Suporte" ? "Los permisos están controlados por su perfil. Si una opción no aparece, no forma parte de su nivel de acceso." : "As permissões são controladas pelo seu perfil. Se uma opção não aparecer, ela não faz parte do seu nível de acesso."}
        </div>
        {passos.map(([titulo, textoPasso, Icon]) => <Passo key={titulo} titulo={titulo} texto={textoPasso} Icon={Icon} />)}
      </section>
      <MobileBottomNav variant="green" congregacaoId={usuario?.congregacao_id ? String(usuario.congregacao_id) : ""} publicSlug={!usuario ? slugPublico : undefined} activeItem="ajuda" />
    </main>
  );
}
