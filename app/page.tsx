import { supabase } from "@/lib/supabase";
import CongregacaoCard from "@/components/cards/CongregacaoCard";
import { Search, RefreshCw } from "lucide-react";
import { APP_VERSION } from "@/lib/version";
import { connection } from "next/server";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth/current-user";
import { buscarUnidadePublicaPorId } from "@/lib/public-congregation";

export default async function Home() {
  await connection();

  const usuario = await getCurrentUser();

  if (usuario?.papel !== "superadmin") {
    if (usuario?.congregacao_id) {
      const unidade = await buscarUnidadePublicaPorId(usuario.congregacao_id);

      if (unidade?.slug_publico) {
        redirect(`/c/${unidade.slug_publico}`);
      }
    }

    return (
      <main className="grid min-h-screen place-items-center bg-[#F4F5F0] px-4 text-[#17211C]">
        <section className="w-full max-w-md rounded-[24px] border border-[#DDE2DB] bg-white p-6 text-center shadow-[0_8px_28px_rgba(18,61,44,0.08)]">
          <h1 className="text-xl font-semibold text-[#123D2C]">
            Acesso por congregação
          </h1>
          <p className="mt-3 text-sm leading-6 text-[#6F7872]">
            Use o link específico fornecido pela sua congregação para acessar os territórios.
          </p>
          <Link
            href="/configuracoes"
            className="mt-5 inline-flex rounded-xl border border-[#DDE2DB] px-4 py-3 text-sm font-semibold text-[#123D2C] transition hover:bg-[#F4F5F0]"
          >
            Acesso administrativo
          </Link>
        </section>
      </main>
    );
  }

  const { data: congregacoes, error } = await supabase
    .from("v_congregacoes_resumo")
    .select("*")
    .order("nome");

  const cards = (congregacoes ?? []).map((congregacao) => ({
    ...congregacao,

    totalTerritorios:
      congregacao.total_territorios ?? 0,

    totalEnderecos:
      congregacao.total_enderecos ?? 0,
  }));

  return (
    <main className="min-h-screen bg-[#F4F5F0] text-[#17211C]">
      <header className="sticky top-0 z-20 h-10 bg-[#123D2C] px-4 text-white shadow-[0_6px_22px_rgba(11,43,32,0.16)]">
        <div className="mx-auto flex h-full max-w-[720px] items-center justify-between gap-4">
          <div className="flex min-w-0 items-center gap-2.5">
            <h1 className="truncate text-base font-semibold leading-5 tracking-[-0.02em]">
              Congregações
            </h1>

            <span className="shrink-0 rounded-full border border-white/15 bg-white/10 px-2 py-0.5 text-[9px] font-medium leading-3 text-[#DCE8D5]">
              {APP_VERSION}
            </span>
          </div>

          <div className="flex shrink-0 items-center gap-1.5">
            <button
              type="button"
              aria-label="Buscar congregação"
              className="grid h-8 w-8 place-items-center rounded-xl text-[#DCE8D5] transition hover:bg-white/10 active:scale-95 active:bg-white/15"
            >
              <Search className="h-5 w-5" />
            </button>
            <button
              type="button"
              aria-label="Atualizar congregações"
              className="grid h-8 w-8 place-items-center rounded-xl text-[#DCE8D5] transition hover:bg-white/10 active:scale-95 active:bg-white/15"
            >
              <RefreshCw className="h-5 w-5" />
            </button>
          </div>
        </div>
      </header>

      <section className="mx-auto max-w-[720px] px-4 pb-10 pt-7 sm:pt-9">
        <div className="mb-6">
          <h2 className="text-2xl font-semibold tracking-[-0.025em] text-[#17211C] sm:text-[28px]">
            Escolha uma congregação
          </h2>
          <p className="mt-1.5 text-sm leading-6 text-[#6F7872] sm:text-base">
            Selecione a congregação que deseja acessar.
          </p>
        </div>

        {error && (
          <div className="mb-5 rounded-[18px] border border-[#B84A4A]/20 bg-[#B84A4A]/8 p-4 text-sm text-[#B84A4A]">
            Não foi possível carregar as congregações.
          </div>
        )}

        <div className="space-y-3.5">
          {cards.map((congregacao) => (
            <CongregacaoCard
              key={congregacao.id}
              congregacao={congregacao}
            />
          ))}
        </div>
      </section>
    </main>
  );
}
