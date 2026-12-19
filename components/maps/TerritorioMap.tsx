"use client";

import "leaflet/dist/leaflet.css";
import {
  MapContainer,
  TileLayer,
  CircleMarker,
  Polygon,
  Popup,
  Tooltip,
  useMap,
} from "react-leaflet";
import { useEffect, useState } from "react";
import L from "leaflet";
import {
  AlertTriangle,
  Map,
  MapPinned,
  Navigation,
  CheckCircle,
  Locate,
} from "lucide-react";

import { STATUS_ENDERECO, normalizarStatus } from "@/lib/status";
import { obterGoogleMapsUrl } from "@/lib/endereco";
import type { EnderecoMapa } from "@/components/maps/MapaFiltros";
import type { LimiteCongregacao } from "@/components/maps/types";

type Props = {
  enderecos: EnderecoMapa[];
  limites: LimiteCongregacao[];
};

type PontoMapa = EnderecoMapa & { coords: [number, number] };
type Localizacao = { coords: [number, number]; accuracy: number };

function coordenadas(endereco: EnderecoMapa): [number, number] | null {
  if (endereco.latitude && endereco.longitude) {
    return [Number(endereco.latitude), Number(endereco.longitude)];
  }

  if (endereco.latlong?.includes(",")) {
    const [lat, lng] = endereco.latlong
      .split(",")
      .map((v: string) => Number(v.trim()));

    if (!Number.isNaN(lat) && !Number.isNaN(lng)) return [lat, lng];
  }

  return null;
}

function AjustarZoom({ pontos }: { pontos: PontoMapa[] }) {
  const map = useMap();

  if (pontos.length > 0) {
    setTimeout(() => {
      const bounds = L.latLngBounds(pontos.map((p) => p.coords));
      map.fitBounds(bounds, {
        padding: [40, 40],
        maxZoom: 17,
      });
    }, 100);
  }

  return null;
}

function RecentralizarLocalizacao({ coords }: { coords: [number, number] | null }) {
  const map = useMap();
  useEffect(() => {
    if (coords) map.flyTo(coords, Math.max(map.getZoom(), 15), { duration: 0.8 });
  }, [coords, map]);
  return null;
}

function distanciaMetros(a: [number, number], b: [number, number]) {
  const raio = 6371000;
  const rad = (valor: number) => (valor * Math.PI) / 180;
  const dLat = rad(b[0] - a[0]);
  const dLng = rad(b[1] - a[1]);
  const valor = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a[0])) * Math.cos(rad(b[0])) * Math.sin(dLng / 2) ** 2;
  return 2 * raio * Math.atan2(Math.sqrt(valor), Math.sqrt(1 - valor));
}

function formatarDistancia(metros: number) {
  return metros < 1000 ? `${Math.round(metros)} m` : `${(metros / 1000).toFixed(1).replace(".", ",")} km`;
}

export default function TerritorioMap({ enderecos, limites }: Props) {
  const pontos = enderecos
    .map((e) => ({ ...e, coords: coordenadas(e) }))
    .filter((e): e is PontoMapa => e.coords !== null);

  const centro: [number, number] = pontos[0]?.coords ?? [-28.6778, -49.3697];
  const [localizacao, setLocalizacao] = useState<Localizacao | null>(null);
  const [localizando, setLocalizando] = useState(false);

  function localizar() {
    if (!navigator.geolocation) {
      window.alert("Seu dispositivo não disponibilizou a localização.");
      return;
    }
    setLocalizando(true);
    navigator.geolocation.getCurrentPosition(
      (posicao) => {
        setLocalizacao({ coords: [posicao.coords.latitude, posicao.coords.longitude], accuracy: posicao.coords.accuracy });
        setLocalizando(false);
      },
      () => {
        setLocalizando(false);
        window.alert("Não foi possível obter sua localização. Verifique a permissão do navegador.");
      },
      { enableHighAccuracy: true, maximumAge: 30000, timeout: 10000 },
    );
  }

  return (
    <div className="relative z-0 mb-24 overflow-hidden rounded-[20px] border border-[#DDE2DB] bg-white shadow-[0_8px_28px_rgba(23,33,28,0.08)]">
      <MapContainer center={centro} zoom={13} className="h-[60vh] min-h-[440px] w-full sm:h-[560px]">
        <TileLayer
          attribution="© OpenStreetMap"
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />

        <AjustarZoom pontos={pontos} />
        <RecentralizarLocalizacao coords={localizacao?.coords ?? null} />

        {localizacao && (
          <CircleMarker center={localizacao.coords} radius={8} pathOptions={{ color: "#ffffff", weight: 3, fillColor: "#2563EB", fillOpacity: 1 }}>
            <Tooltip permanent direction="top" offset={[0, -8]}>Você está aqui</Tooltip>
          </CircleMarker>
        )}

        {limites.flatMap((limite) => {
          const partes = Array.isArray(limite.coordenadas[0]?.[0])
            ? limite.coordenadas as [number, number][][]
            : [limite.coordenadas as [number, number][]];
          return partes.map((parte, indice) => (
            <Polygon
              key={`${limite.id}-${indice}`}
              positions={parte}
              pathOptions={{ color: limite.cor, weight: 3, fillColor: limite.cor, fillOpacity: 0.12 }}
            >
              <Tooltip sticky>
                <strong>{limite.nome}</strong>
                <br />
                {limite.idioma}
                {limite.numero ? ` · Nº ${limite.numero}` : ""}
              </Tooltip>
            </Polygon>
          ));
        })}

        {pontos.map((endereco) => {
          const mapsUrl = obterGoogleMapsUrl(endereco);

          const status = STATUS_ENDERECO[normalizarStatus(endereco.status)];

          return (
            <CircleMarker
              key={endereco.id}
              center={endereco.coords}
              radius={9}
              pathOptions={{
                color: "#ffffff",
                weight: 2,
                fillColor: status.pin,
                fillOpacity: 0.95,
              }}
            >
              <Popup>
                <div className="w-[300px] space-y-3 text-slate-800">
                  <div>
                    <h3 className="text-lg font-bold leading-tight">
                      {endereco.rua}, {endereco.numero}
                    </h3>

                    <p className="mt-1 text-sm text-slate-600">
                      {endereco.bairro} · {endereco.cidade}
                    </p>
                  </div>

                  <div className="flex items-center gap-2 text-sm text-slate-600">
                    <Map className="h-4 w-4 text-[#2F6B4F]" />
                    <span>Território:</span>
                    <span className="font-semibold text-[#123D2C]">
                      {endereco.territorios?.nome}
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    <CheckCircle className="h-4 w-4 text-slate-500" />
                    <span className="text-sm text-slate-600">Status:</span>
                    <span
                      className={`rounded-full px-2.5 py-1 text-xs font-semibold ${status.badge}`}
                    >
                      {status.label}
                    </span>
                  </div>

                  {localizacao && (
                    <div className="rounded-lg bg-blue-50 px-3 py-2 text-sm font-semibold text-blue-800">
                      Aproximadamente {formatarDistancia(distanciaMetros(localizacao.coords, endereco.coords))} daqui
                    </div>
                  )}

                  {endereco.possivelDuplicado && (
                    <div className="rounded-lg border border-red-200 bg-red-50 p-2.5 text-red-800">
                      <div className="flex items-center gap-2 font-semibold">
                        <AlertTriangle className="h-4 w-4" />
                        Possível endereço duplicado
                      </div>
                      <p className="mt-1 text-xs">
                        Encontrado em: {endereco.territoriosDuplicados?.join(", ")}
                      </p>
                    </div>
                  )}

                  <div className="grid grid-cols-2 gap-2 pt-1">
                    <a
                      href={`/territorios/${endereco.territorios?.id}`}
                      className="inline-flex min-h-11 items-center justify-center gap-1 rounded-xl border border-[#DDE2DB] bg-white px-3 py-2 text-sm font-semibold !text-[#123D2C] no-underline shadow-sm hover:bg-[#F4F5F0]"
                    >
                      <MapPinned className="h-4 w-4" />
                      Abrir
                    </a>

                    <a
                      href={mapsUrl}
                      target="_blank"
                      rel="noreferrer"
                      aria-label="Abrir localização no Google Maps"
                      className="inline-flex min-h-11 items-center justify-center gap-1 rounded-xl bg-[#123D2C] px-3 py-2 text-sm font-semibold !text-white no-underline shadow-sm hover:bg-[#0B2B20]"
                      style={{ backgroundColor: "#123D2C", color: "#FFFFFF" }}
                    >
                      <Navigation className="h-4 w-4" />
                      Ir para o mapa
                    </a>
                  </div>
                </div>
              </Popup>
            </CircleMarker>
          );
        })}
      </MapContainer>
      <div className="pointer-events-none absolute right-3 top-3 z-[500]">
        <button type="button" onClick={localizar} disabled={localizando} className="pointer-events-auto inline-flex min-h-11 items-center gap-2 rounded-xl border border-[#DDE2DB] bg-white px-3 py-2 text-sm font-semibold text-[#123D2C] shadow-lg transition hover:bg-[#F4F5F0] disabled:opacity-60">
          <Locate className="h-4 w-4" />
          {localizando ? "Localizando…" : "Minha localização"}
        </button>
      </div>
    </div>
  );
}
