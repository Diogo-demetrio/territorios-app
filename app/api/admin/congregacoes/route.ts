import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase-admin";

export const runtime = "nodejs";

function token(request: NextRequest) {
  const value = request.headers.get("authorization");
  return value?.startsWith("Bearer ") ? value.slice(7).trim() : null;
}

async function superadmin(request: NextRequest) {
  const accessToken = token(request);
  if (!accessToken) return null;
  const { data } = await supabaseAdmin.auth.getUser(accessToken);
  if (!data.user) return null;
  const { data: perfil } = await supabaseAdmin
    .from("usuarios_app")
    .select("id, papel, ativo")
    .eq("auth_user_id", data.user.id)
    .eq("ativo", true)
    .maybeSingle();
  return perfil?.papel === "superadmin" ? { id: perfil.id, authId: data.user.id } : null;
}

function slugify(value: string) {
  return value.normalize("NFD").replace(/[\u0300-\u036f]/g, "")
    .toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 70);
}

export async function GET(request: NextRequest) {
  if (!(await superadmin(request))) return NextResponse.json({ erro: "Acesso permitido somente ao superadministrador." }, { status: 403 });
  const { data, error } = await supabaseAdmin.from("congregacoes").select("id,nome,numero_oficial,slug_publico,status_cadastro,ativa,pais,estado_uf,idioma,created_at").order("nome");
  if (error) return NextResponse.json({ erro: "Não foi possível carregar as congregações." }, { status: 500 });
  return NextResponse.json({ congregacoes: data ?? [] });
}

export async function POST(request: NextRequest) {
  const perfil = await superadmin(request);
  if (!perfil) return NextResponse.json({ erro: "Acesso permitido somente ao superadministrador." }, { status: 403 });
  const body = await request.json().catch(() => ({}));
  const nome = String(body.nome ?? "").trim();
  if (!nome) return NextResponse.json({ erro: "Informe o nome da congregação." }, { status: 400 });
  const numero = body.numeroOficial ? String(body.numeroOficial).trim() : null;
  const { data: criada, error } = await supabaseAdmin.from("congregacoes").insert({
    nome, numero_oficial: numero || null, idioma: body.idioma || "portugues", pais: body.pais || "Brasil",
    estado_uf: body.estadoUf || null, status_cadastro: "aguardando_aprovacao", ativa: false,
  }).select("id").single();
  if (error || !criada) {
    if (error?.code === "23505") return NextResponse.json({ erro: "Esse número oficial já está cadastrado." }, { status: 409 });
    return NextResponse.json({ erro: "Não foi possível criar a congregação." }, { status: 500 });
  }
  const base = slugify(nome) || `congregacao-${criada.id}`;
  const slug = `${base}-${criada.id}`;
  await supabaseAdmin.from("congregacoes").update({ slug_publico: slug }).eq("id", criada.id);
  return NextResponse.json({ ok: true, id: criada.id, slugPublico: slug }, { status: 201 });
}

export async function PATCH(request: NextRequest) {
  const perfil = await superadmin(request);
  if (!perfil) return NextResponse.json({ erro: "Acesso permitido somente ao superadministrador." }, { status: 403 });
  const body = await request.json().catch(() => ({}));
  const id = Number(body.id);
  const aprovado = body.status === "aprovada";
  if (!id || !["aprovada", "suspensa", "aguardando_aprovacao"].includes(body.status)) return NextResponse.json({ erro: "Status inválido." }, { status: 400 });
  const { error } = await supabaseAdmin.from("congregacoes").update({ status_cadastro: body.status, ativa: aprovado, aprovado_em: aprovado ? new Date().toISOString() : null, aprovado_por: aprovado ? perfil.authId : null }).eq("id", id);
  if (error) return NextResponse.json({ erro: "Não foi possível atualizar o status." }, { status: 500 });
  return NextResponse.json({ ok: true });
}
