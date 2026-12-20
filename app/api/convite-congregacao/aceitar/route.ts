import { randomInt } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase-admin";

export const runtime = "nodejs";

async function obterConvite(request: NextRequest) {
  const authorization = request.headers.get("authorization");
  const token = authorization?.startsWith("Bearer ")
    ? authorization.slice(7).trim()
    : null;
  if (!token) return { erro: "Entre pelo link enviado no convite.", status: 401 as const };

  const { data: auth, error: erroAuth } = await supabaseAdmin.auth.getUser(token);
  if (erroAuth || !auth.user) return { erro: "O link de convite é inválido ou expirou.", status: 401 as const };

  const conviteId = String(auth.user.user_metadata?.convite_congregacao_id ?? "");
  if (!conviteId || auth.user.user_metadata?.tipo_convite !== "administrador_nova_congregacao") {
    return { erro: "Esta conta não possui um convite para criar uma congregação.", status: 403 as const };
  }

  const { data: convite, error } = await supabaseAdmin
    .from("convites_admin_congregacao")
    .select("id, nome, email, status, expira_em, auth_user_id, criado_por")
    .eq("id", conviteId)
    .eq("auth_user_id", auth.user.id)
    .maybeSingle();

  if (error || !convite) return { erro: "O convite não foi encontrado.", status: 404 as const };
  if (convite.status !== "pendente") return { erro: "Este convite já foi usado ou cancelado.", status: 409 as const };
  if (new Date(convite.expira_em).getTime() <= Date.now()) {
    await supabaseAdmin.from("convites_admin_congregacao").update({ status: "expirado" }).eq("id", convite.id);
    return { erro: "Este convite expirou. Peça um novo convite ao superadministrador.", status: 410 as const };
  }
  if ((auth.user.email ?? "").toLowerCase() !== convite.email.toLowerCase()) {
    return { erro: "Entre com o mesmo e-mail que recebeu o convite.", status: 403 as const };
  }

  return { convite, authUserId: auth.user.id };
}

export async function GET(request: NextRequest) {
  const resultado = await obterConvite(request);
  if ("erro" in resultado) return NextResponse.json({ ok: false, erro: resultado.erro }, { status: resultado.status });
  return NextResponse.json({ ok: true, nome: resultado.convite.nome, email: resultado.convite.email });
}

function slugify(value: string) {
  return value.normalize("NFD").replace(/[\u0300-\u036f]/g, "")
    .toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 70);
}

export async function POST(request: NextRequest) {
  const resultado = await obterConvite(request);
  if ("erro" in resultado) return NextResponse.json({ ok: false, erro: resultado.erro }, { status: resultado.status });

  const body = await request.json().catch(() => ({}));
  const nome = String(body.nomeCongregacao ?? "").trim().replace(/\s+/g, " ");
  const numero = String(body.numeroOficial ?? "").trim() || null;
  const idioma = String(body.idioma ?? "portugues");
  const estadoUf = String(body.estadoUf ?? "").trim().toUpperCase();

  if (nome.length < 2) return NextResponse.json({ ok: false, erro: "Informe o nome da congregação." }, { status: 400 });
  if (!/[A-Z]{2}/.test(estadoUf) || estadoUf.length !== 2) {
    return NextResponse.json({ ok: false, erro: "Informe a sigla de dois caracteres do estado." }, { status: 400 });
  }
  if (!["portugues", "espanhol", "outro"].includes(idioma)) {
    return NextResponse.json({ ok: false, erro: "Selecione um idioma válido." }, { status: 400 });
  }

  const { data: conviteEmProcessamento, error: erroClaim } = await supabaseAdmin
    .from("convites_admin_congregacao")
    .update({ status: "processando" })
    .eq("id", resultado.convite.id)
    .eq("status", "pendente")
    .select("id")
    .maybeSingle();

  if (erroClaim || !conviteEmProcessamento) {
    return NextResponse.json({ ok: false, erro: "Este convite já está sendo usado ou não está mais pendente." }, { status: 409 });
  }

  const liberarConvite = () => supabaseAdmin
    .from("convites_admin_congregacao")
    .update({ status: "pendente" })
    .eq("id", resultado.convite.id)
    .eq("status", "processando");

  const { data: criada, error: erroCriar } = await supabaseAdmin
    .from("congregacoes")
    .insert({
      nome,
      numero_oficial: numero,
      idioma,
      pais: "Brasil",
      estado_uf: estadoUf,
      status_cadastro: "aguardando_aprovacao",
      ativa: false,
    })
    .select("id")
    .single();

  if (erroCriar || !criada) {
    await liberarConvite();
    const status = erroCriar?.code === "23505" ? 409 : 500;
    return NextResponse.json({
      ok: false,
      erro: erroCriar?.code === "23505"
        ? "Esse número oficial já está cadastrado."
        : "Não foi possível cadastrar a congregação.",
    }, { status });
  }

  const base = slugify(nome) || `congregacao-${criada.id}`;
  const slugPublico = `${base}-${criada.id}`;
  const { error: erroSlug } = await supabaseAdmin
    .from("congregacoes")
    .update({ slug_publico: slugPublico })
    .eq("id", criada.id);

  if (erroSlug) {
    await supabaseAdmin.from("congregacoes").delete().eq("id", criada.id);
    await liberarConvite();
    return NextResponse.json({ ok: false, erro: "Não foi possível finalizar o cadastro." }, { status: 500 });
  }

  const nomeUsuario = resultado.convite.email.split("@")[0];
  const { data: perfil, error: erroPerfil } = await supabaseAdmin
    .from("usuarios_app")
    .insert({
      nome: resultado.convite.nome,
      email: resultado.convite.email,
      nome_usuario: `${nomeUsuario}-${randomInt(1000, 9999)}`,
      papel: "admin",
      perfil: "admin",
      congregacao_id: criada.id,
      ativo: true,
      auth_user_id: resultado.authUserId,
      deve_trocar_senha: false,
      criado_por: resultado.convite.criado_por,
    })
    .select("id")
    .single();

  if (erroPerfil || !perfil) {
    await supabaseAdmin.from("congregacoes").delete().eq("id", criada.id);
    await liberarConvite();
    return NextResponse.json({ ok: false, erro: "Não foi possível vincular sua conta à congregação. Peça ajuda ao superadministrador." }, { status: 500 });
  }

  const { error: erroResponsavel } = await supabaseAdmin
    .from("congregacoes")
    .update({ administrador_responsavel_id: perfil.id })
    .eq("id", criada.id);

  if (erroResponsavel) {
    await supabaseAdmin.from("usuarios_app").delete().eq("id", perfil.id);
    await supabaseAdmin.from("congregacoes").delete().eq("id", criada.id);
    await liberarConvite();
    return NextResponse.json({ ok: false, erro: "Não foi possível concluir a vinculação do administrador." }, { status: 500 });
  }

  const { error: erroAtualizarConvite } = await supabaseAdmin
    .from("convites_admin_congregacao")
    .update({ status: "aceito", congregacao_id: criada.id, aceito_em: new Date().toISOString() })
    .eq("id", resultado.convite.id)
    .eq("status", "processando");

  if (erroAtualizarConvite) {
    await supabaseAdmin.from("usuarios_app").delete().eq("id", perfil.id);
    await supabaseAdmin.from("congregacoes").delete().eq("id", criada.id);
    await liberarConvite();
    return NextResponse.json({ ok: false, erro: "Não foi possível confirmar o convite. Tente novamente." }, { status: 500 });
  }

  return NextResponse.json({ ok: true, congregacao: nome, status: "aguardando_aprovacao" }, { status: 201 });
}
