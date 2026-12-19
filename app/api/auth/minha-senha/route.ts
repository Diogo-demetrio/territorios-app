import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase-admin";

export const runtime = "nodejs";

export async function PATCH(request: NextRequest) {
  const authorization = request.headers.get("authorization");
  const token = authorization?.startsWith("Bearer ") ? authorization.slice(7).trim() : null;
  if (!token) return NextResponse.json({ erro: "Sessão não informada." }, { status: 401 });
  const { data: auth, error: authError } = await supabaseAdmin.auth.getUser(token);
  if (authError || !auth.user) return NextResponse.json({ erro: "Sessão inválida ou expirada." }, { status: 401 });
  const { error: senhaError } = await request.json().then((body) =>
    supabaseAdmin.auth.admin.updateUserById(auth.user!.id, { password: String(body.novaSenha ?? "") })
  );
  if (senhaError) return NextResponse.json({ erro: senhaError.message }, { status: 400 });
  const { error: perfilError } = await supabaseAdmin.from("usuarios_app").update({ deve_trocar_senha: false, updated_at: new Date().toISOString() }).eq("auth_user_id", auth.user.id);
  if (perfilError) return NextResponse.json({ erro: "Senha alterada, mas não foi possível atualizar o status do perfil." }, { status: 500 });
  return NextResponse.json({ ok: true });
}
