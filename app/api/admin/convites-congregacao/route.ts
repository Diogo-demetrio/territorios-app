import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase-admin";

export const runtime = "nodejs";

async function autenticarSuperadmin(request: NextRequest) {
  const authorization = request.headers.get("authorization");
  const token = authorization?.startsWith("Bearer ")
    ? authorization.slice(7).trim()
    : null;
  if (!token) return null;

  const { data: auth } = await supabaseAdmin.auth.getUser(token);
  if (!auth.user) return null;

  const { data: perfil } = await supabaseAdmin
    .from("usuarios_app")
    .select("id, papel, ativo")
    .eq("auth_user_id", auth.user.id)
    .eq("ativo", true)
    .maybeSingle();

  return perfil?.papel === "superadmin" ? { id: perfil.id } : null;
}

function respostaErro(erro: string, status: number) {
  return NextResponse.json({ ok: false, erro }, { status });
}

export async function GET(request: NextRequest) {
  if (!(await autenticarSuperadmin(request))) {
    return respostaErro("Acesso permitido somente ao superadministrador.", 403);
  }

  const { data, error } = await supabaseAdmin
    .from("convites_admin_congregacao")
    .select("id, nome, email, status, criado_em, expira_em")
    .eq("status", "pendente")
    .order("criado_em", { ascending: false });

  if (error) return respostaErro("Não foi possível carregar os convites.", 500);
  const agora = Date.now();
  return NextResponse.json({ convites: (data ?? []).filter((item) => new Date(item.expira_em).getTime() > agora) });
}

export async function POST(request: NextRequest) {
  const perfil = await autenticarSuperadmin(request);
  if (!perfil) return respostaErro("Acesso permitido somente ao superadministrador.", 403);

  const body = await request.json().catch(() => ({}));
  const nome = String(body.nome ?? "").trim().replace(/\s+/g, " ");
  const email = String(body.email ?? "").trim().toLowerCase();
  if (nome.length < 2) return respostaErro("Informe o nome completo do administrador.", 400);
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return respostaErro("Informe um e-mail válido.", 400);
  }

  const { data: existente } = await supabaseAdmin
    .from("convites_admin_congregacao")
    .select("id, expira_em, auth_user_id")
    .eq("email", email)
    .eq("status", "pendente")
    .maybeSingle();

  if (existente) {
    if (new Date(existente.expira_em).getTime() <= Date.now()) {
      await supabaseAdmin
        .from("convites_admin_congregacao")
        .update({ status: "expirado" })
        .eq("id", existente.id);
      if (existente.auth_user_id) {
        const { data: perfilExistente } = await supabaseAdmin
          .from("usuarios_app")
          .select("id")
          .eq("auth_user_id", existente.auth_user_id)
          .maybeSingle();
        if (!perfilExistente) {
          await supabaseAdmin.auth.admin.deleteUser(existente.auth_user_id);
        }
      }
    } else {
      return respostaErro("Já existe um convite pendente para esse e-mail.", 409);
    }
  }

  const { data: perfilComEmail } = await supabaseAdmin
    .from("usuarios_app")
    .select("id, auth_user_id")
    .eq("email", email)
    .maybeSingle();
  if (perfilComEmail) {
    return respostaErro(
      perfilComEmail.auth_user_id
        ? "Esse e-mail já está associado a uma conta do aplicativo. O convite de nova congregação exige um e-mail sem conta existente."
        : "Esse e-mail já está cadastrado como perfil do aplicativo. Resolva esse cadastro antes de enviar o convite.",
      409
    );
  }

  const { data: convite, error: erroConvite } = await supabaseAdmin
    .from("convites_admin_congregacao")
    .insert({ nome, email, criado_por: perfil.id })
    .select("id")
    .single();

  if (erroConvite || !convite) {
    return respostaErro(
      erroConvite?.code === "23505"
        ? "Já existe um convite pendente para esse e-mail."
        : "Não foi possível preparar o convite.",
      erroConvite?.code === "23505" ? 409 : 500
    );
  }

  const configuredAppUrl = process.env.NEXT_PUBLIC_APP_URL?.trim();
  const configuredHostname = configuredAppUrl ? new URL(configuredAppUrl).hostname : "";
  const baseUrl = (
    configuredAppUrl && !["localhost", "127.0.0.1", "::1"].includes(configuredHostname)
      ? configuredAppUrl
      : request.nextUrl.origin
  ).replace(/\/$/, "");
  const { data: auth, error: erroAuth } = await supabaseAdmin.auth.admin.inviteUserByEmail(email, {
    data: {
      nome,
      tipo_convite: "administrador_nova_congregacao",
      convite_congregacao_id: convite.id,
    },
    redirectTo: `${baseUrl}/convite-congregacao/aceitar`,
  });

  if (erroAuth || !auth.user) {
    await supabaseAdmin
      .from("convites_admin_congregacao")
      .delete()
      .eq("id", convite.id);
    const jaExiste = /already|registered|exists/i.test(erroAuth?.message ?? "");
    return respostaErro(
      jaExiste
        ? "Esse e-mail já tem uma conta no Supabase. O convite de nova congregação exige um e-mail sem conta existente."
        : "O convite não foi enviado. Verifique as configurações de e-mail do Supabase e tente novamente.",
      jaExiste ? 409 : 502
    );
  }

  const { error: erroVinculo } = await supabaseAdmin
    .from("convites_admin_congregacao")
    .update({ auth_user_id: auth.user.id })
    .eq("id", convite.id);

  if (erroVinculo) {
    await supabaseAdmin.auth.admin.deleteUser(auth.user.id);
    await supabaseAdmin.from("convites_admin_congregacao").delete().eq("id", convite.id);
    return respostaErro("O convite foi criado, mas não pôde ser vinculado. Nenhuma conta foi mantida.", 500);
  }

  return NextResponse.json({ ok: true, email, expiraEmDias: 7 }, { status: 201 });
}

export async function PATCH(request: NextRequest) {
  if (!(await autenticarSuperadmin(request))) {
    return respostaErro("Acesso permitido somente ao superadministrador.", 403);
  }
  const body = await request.json().catch(() => ({}));
  const id = String(body.id ?? "");
  if (!id) return respostaErro("Convite inválido.", 400);

  const { data, error } = await supabaseAdmin
    .from("convites_admin_congregacao")
    .update({ status: "cancelado", cancelado_em: new Date().toISOString() })
    .eq("id", id)
    .eq("status", "pendente")
    .select("id, auth_user_id")
    .maybeSingle();

  if (error) return respostaErro("Não foi possível cancelar o convite.", 500);
  if (!data) return respostaErro("O convite não está mais pendente.", 409);

  if (data.auth_user_id) {
    await supabaseAdmin.auth.admin.deleteUser(data.auth_user_id);
  }
  return NextResponse.json({ ok: true });
}
