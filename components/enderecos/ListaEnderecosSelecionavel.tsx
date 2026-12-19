"use client";
import { Check, Copy, Send } from "lucide-react";
import { useState } from "react";
import StatusEndereco from "@/components/enderecos/StatusEndereco";
import { copiarEAbrirWhatsApp, montarMensagemEnderecos } from "@/lib/endereco";

type Props = { enderecos: any[]; territorio: any; congregacao: any };

export default function ListaEnderecosSelecionavel({ enderecos, territorio, congregacao }: Props) {
  const [selecionados, setSelecionados] = useState<number[]>([]);
  const listaSelecionada = enderecos.filter((e) => selecionados.includes(e.id));
  const mensagem = () => montarMensagemEnderecos({ enderecos: listaSelecionada, territorio, congregacao });
  function toggle(id: number) { setSelecionados((atual) => atual.includes(id) ? atual.filter((item) => item !== id) : [...atual, id]); }
  async function copiar() { if (!listaSelecionada.length) return; await navigator.clipboard.writeText(mensagem()); alert("Endereço(s) copiado(s)."); }
  async function whatsapp() { if (!listaSelecionada.length) return; try { await copiarEAbrirWhatsApp(mensagem()); } catch { alert("Não foi possível abrir o WhatsApp. A mensagem não foi copiada."); } }
  return <div className="space-y-3">
    {enderecos.map((endereco) => { const selecionado = selecionados.includes(endereco.id); return <div key={endereco.id} className={`relative rounded-[20px] transition-all ${selecionado ? "ring-2 ring-[#2F6B4F] ring-offset-2 ring-offset-[#F4F5F0]" : ""}`}>
      <button type="button" onClick={() => toggle(endereco.id)} aria-label={selecionado ? "Desmarcar endereço" : "Selecionar endereço"} className={`absolute right-16 top-4 z-10 flex h-10 w-10 items-center justify-center rounded-full border-2 transition ${selecionado ? "border-[#123D2C] bg-[#123D2C] text-white shadow-[0_2px_8px_rgba(18,61,44,0.28)]" : "border-[#6F887B] bg-white text-transparent shadow-[0_1px_5px_rgba(18,61,44,0.18)]"}`}><Check className="h-4 w-4" /></button>
      <StatusEndereco endereco={endereco} territorio={territorio} congregacao={congregacao} />
    </div>; })}
    {selecionados.length > 0 && <div className="fixed bottom-24 right-5 z-40 flex flex-col-reverse gap-3 sm:bottom-24 sm:right-6">
      <button onClick={whatsapp} aria-label="Enviar endereços pelo WhatsApp" className="grid h-14 w-14 place-items-center rounded-full bg-[#2F6B4F] text-white shadow-[0_5px_18px_rgba(18,61,44,0.3)] transition hover:bg-[#123D2C]"><Send className="h-6 w-6" /></button>
      <button onClick={copiar} aria-label="Copiar endereços selecionados" className="grid h-14 w-14 place-items-center rounded-full border border-[#8FAF72] bg-[#DCE8D5] text-[#123D2C] shadow-[0_5px_18px_rgba(18,61,44,0.22)] transition hover:bg-[#C9DDBE]"><Copy className="h-6 w-6" /></button>
    </div>}
  </div>;
}
