"use client";

import { Check, Copy, Send, X } from "lucide-react";
import { useState } from "react";
import { useAuth } from "@/components/auth/AuthProvider";
import StatusEndereco from "@/components/enderecos/StatusEndereco";
import { copiarEAbrirWhatsApp, montarMensagemEnderecos } from "@/lib/endereco";

type Props = {
  enderecos: any[];
  territorio: any;
  congregacao: any;
};

export default function ListaEnderecosSelecionavel({
  enderecos,
  territorio,
  congregacao,
}: Props) {
  const modoSelecao = true;
  const [selecionados, setSelecionados] = useState<number[]>([]);
  const [mostrarEnviosIndividuais, setMostrarEnviosIndividuais] = useState(false);
  useAuth();

  const listaSelecionada = enderecos.filter((e) => selecionados.includes(e.id));

  function toggleSelecionado(id: number) {
    setSelecionados((atual) =>
      atual.includes(id) ? atual.filter((item) => item !== id) : [...atual, id]
    );
  }

  function cancelarSelecao() {
    setSelecionados([]);
    setMostrarEnviosIndividuais(false);
  }

  async function encaminharIndividual(endereco: any) {
    try {
      await copiarEAbrirWhatsApp(
        montarMensagemEnderecos({
          enderecos: [endereco],
          territorio,
          congregacao,
        })
      );
    } catch (error) {
      console.error(error);
      alert("Não foi possível abrir o WhatsApp. A mensagem não foi copiada.");
    }
  }

  async function copiarSelecionados() {
    if (listaSelecionada.length === 0) {
      alert("Selecione pelo menos um endereço.");
      return;
    }

    await navigator.clipboard.writeText(
      montarMensagemEnderecos({
        enderecos: listaSelecionada,
        territorio,
        congregacao,
      })
    );

    alert("Endereços copiados.");
  }

  async function encaminharSelecionados() {
    if (listaSelecionada.length === 0) {
      alert("Selecione pelo menos um endereço.");
      return;
    }

    try {
      await copiarEAbrirWhatsApp(
        montarMensagemEnderecos({
          enderecos: listaSelecionada,
          territorio,
          congregacao,
        })
      );
    } catch (error) {
      console.error(error);
      alert("Não foi possível abrir o WhatsApp. A mensagem não foi copiada.");
    }
  }

  return (
    <div>
      <div className="mb-4">
        {modoSelecao && (
          <div className="space-y-3 rounded-[18px] border border-[#8FAF72]/60 bg-[#F9FBF7] p-3.5 shadow-[0_4px_16px_rgba(18,61,44,0.05)]">
            <div className="flex items-center justify-between">
              <span className="text-sm font-semibold text-[#123D2C]">
                {selecionados.length} selecionado(s)
              </span>

              <button
                onClick={cancelarSelecao}
                className="flex min-h-10 items-center gap-1 rounded-xl border border-[#DDE2DB] bg-white px-3 py-2 text-xs font-semibold text-[#6F7872]"
              >
                <X className="h-4 w-4" />
                Cancelar
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <button
                onClick={encaminharSelecionados}
                className="flex min-h-11 items-center justify-center gap-2 rounded-xl bg-[#2F6B4F] py-2 text-sm font-semibold text-white transition hover:bg-[#123D2C]"
              >
                <Send className="h-4 w-4" />
                WhatsApp
              </button>

              <button
                onClick={copiarSelecionados}
                className="flex min-h-11 items-center justify-center gap-2 rounded-xl border border-[#DDE2DB] bg-white py-2 text-sm font-semibold text-[#123D2C]"
              >
                <Copy className="h-4 w-4" />
                Copiar
              </button>
            </div>

            {listaSelecionada.length > 1 && (
              <button
                onClick={() => setMostrarEnviosIndividuais((atual) => !atual)}
                className="min-h-10 w-full rounded-xl border border-[#8FAF72]/50 bg-[#F9FBF7] px-3 py-2 text-xs font-semibold text-[#123D2C]"
              >
                {mostrarEnviosIndividuais ? "Fechar envios individuais" : "Enviar individualmente"}
              </button>
            )}

            {mostrarEnviosIndividuais && (
              <div className="space-y-2 rounded-xl border border-[#DDE2DB] bg-white p-2">
                <p className="px-1 text-xs text-[#6F7872]">
                  Cada botão abre uma mensagem separada no WhatsApp.
                </p>
                {listaSelecionada.map((endereco) => (
                  <div key={endereco.id} className="flex items-center justify-between gap-2 rounded-lg bg-[#F4F5F0] px-3 py-2">
                    <span className="min-w-0 truncate text-xs font-semibold text-[#17211C]">
                      {endereco.rua}, {endereco.numero}
                    </span>
                    <button
                      onClick={() => encaminharIndividual(endereco)}
                      className="shrink-0 rounded-lg bg-[#2F6B4F] px-3 py-2 text-xs font-semibold text-white"
                    >
                      WhatsApp
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      <div className="space-y-3">
        {enderecos.map((endereco) => {
          const selecionado = selecionados.includes(endereco.id);

          return (
            <div
              key={endereco.id}
              className={`relative rounded-[20px] transition-all ${
                selecionado
                  ? "ring-2 ring-[#2F6B4F] ring-offset-2 ring-offset-[#F4F5F0]"
                  : ""
              }`}
            >
              {modoSelecao && (
                <button
                  type="button"
                  onClick={() => toggleSelecionado(endereco.id)}
                  className={`absolute right-4 top-14 z-10 flex h-10 w-10 items-center justify-center rounded-full border-2 transition ${
                    selecionado
                      ? "border-[#123D2C] bg-[#123D2C] text-white"
                      : "border-[#6F887B] bg-white text-transparent shadow-[0_1px_5px_rgba(18,61,44,0.18)]"
                  }`}
                >
                  <Check className="h-4 w-4" />
                </button>
              )}

              <StatusEndereco
                endereco={endereco}
                territorio={territorio}
                congregacao={congregacao}
              />
            </div>
          );
        })}
      </div>
    </div>
  );
}

