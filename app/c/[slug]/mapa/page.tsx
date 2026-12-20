import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { notFound } from "next/navigation";

import { supabase } from "@/lib/supabase";
import { buscarUnidadePublica } from "@/lib/public-congregation";
import MobileBottomNav from "@/components/layout/MobileBottomNav";
import MapaFiltros, { type EnderecoMapa } from "@/components/maps/MapaFiltros";
import { createClient } from "@/lib/supabase/server";
import { getCurrentUser } from "@/lib/auth/current-user";
import type { LimiteCongregacao } from "@/components/maps/types";

export default async function MapaPublicoPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const unidade = await buscarUnidadePublica(slug);
  if (!unidade) notFound();
  const usuario = await getCurrentUser();
  const podeVerLimites = Boolean(
    usuario &&
      (usuario.papel === "superadmin" || usuario.congregacao_id === unidade.id)
  );

  const { data: enderecos } = await supabase
    .from("enderecos")
    .select(`
      id, rua, numero, bairro_id, cidade_id, bairro, cidade, ativo, status,
      latlong, latitude, longitude, link_google_maps,
      territorios!inner (id, nome, bairro, cidade, congregacao_id)
    `)
    .eq("ativo", true)
    .eq("territorios.congregacao_id", unidade.id);

  const enderecosMapa = (enderecos ?? []).map((endereco) => ({
    ...endereco,
    territorios: Array.isArray(endereco.territorios)
      ? endereco.territorios[0] ?? null
      : endereco.territorios,
  })) as EnderecoMapa[];

  const supabaseServidor = await createClient();
  const { data: limites } = podeVerLimites
    ? await supabaseServidor
        .from("limites_congregacoes")
        .select("id, nome, numero, idioma, cor, atualizado_origem_em, coordenadas")
        .eq("ativo", true)
        .order("idioma")
        .order("nome")
    : { data: [] };

  return (
    <main className="min-h-screen bg-[#F4F5F0] pb-24 text-[#17211C]">
      <header className="sticky top-0 z-20 h-10 bg-[#123D2C] px-4 text-white">
        <div className="mx-auto flex h-full max-w-[820px] items-center gap-3">
          <Link href={`/c/${slug}`} aria-label="Voltar" className="grid h-8 w-8 place-items-center rounded-full">
            <ArrowLeft className="h-5 w-5" />
          </Link>
          <div className="min-w-0">
            <h1 className="text-sm font-semibold leading-4">Mapa</h1>
            <p className="truncate text-[10px] leading-3 text-white/70">{unidade.nome}</p>
          </div>
        </div>
      </header>
      <section className="mx-auto max-w-[820px] px-4 py-3 sm:py-4">
        <MapaFiltros
          enderecos={enderecosMapa}
          limites={(limites ?? []) as LimiteCongregacao[]}
          podeVerLimites={podeVerLimites}
        />
      </section>
      <MobileBottomNav congregacaoId={String(unidade.id)} variant="green" activeItem="mapa" publicSlug={slug} />
    </main>
  );
}
