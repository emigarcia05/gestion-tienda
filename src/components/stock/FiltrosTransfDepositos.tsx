"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { ArrowRight } from "lucide-react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import FilterBar, {
  FiltroIndividualContainer,
  FilterRowSelection,
  FilterRowSearch,
  FilaFiltrosDesplegables,
  FILTER_SELECT_WRAPPER_CLASS,
  LimpiarFiltrosButton,
} from "@/components/FilterBar";
import FiltroBusquedaInput from "@/components/shared/FiltroBusquedaInput";
import { useFiltrosConBusqueda } from "@/lib/hooks/useFiltrosConBusqueda";
import { parTransfConSucursalUsuario } from "@/lib/transfDepositosControl";
import type { SucursalTransf as Sucursal, TransfDepositosData } from "@/lib/transfDepositosTypes";
import {
  EVENTO_USUARIO_SESION,
  leerUsuarioSesion,
} from "@/lib/usuarioSesion";
import { SUCURSALES_PREFERIDAS } from "@/lib/sucursalPreferida";

import {
  FILTROS_CONTENEDOR_TIENDA_CARD_CLASS,
  FLEX_ITEMS_CENTER_GAP_3_CLASS,
  INPUT_FILTRO_W_FULL_CLASS,
} from "@/lib/ui-classes";

export type FiltrosTransfDepositosCambio = {
  origen: Sucursal | null;
  destino: Sucursal | null;
  q: string;
  marca: string;
  rubro: string;
  transferencia: FiltroTransferenciaTransf;
};

/** `"si"`: solo ítems con cantidad a transferir > 0. */
export type FiltroTransferenciaTransf = "" | "si";

interface Props {
  data: TransfDepositosData;
  origenActual: Sucursal | null;
  destinoActual: Sucursal | null;
  qActual: string;
  marcaActual: string;
  rubroActual: string;
  transferenciaActual?: FiltroTransferenciaTransf;
  /** Si está, no navega por URL (modal Crear Transferencia). */
  onCambiar?: (next: FiltrosTransfDepositosCambio) => void;
  /** Editar: origen/destino de la versión no se cambian. */
  parFijo?: boolean;
}

/**
 * Filtros de **Trans. Depósitos**:
 * 1) **SUC. ORIGEN** → **SUC. DESTINO** (centrados; una punta = sucursal del usuario;
 *    la otra se fija y no se edita)
 * 2) **MARCA** / **RUBRO** / **TRANSFERENCIA** (SI) + búsqueda (sin desplegable SUCURSAL)
 */
export default function FiltrosTransfDepositos({
  data,
  origenActual,
  destinoActual,
  qActual,
  marcaActual,
  rubroActual,
  transferenciaActual = "",
  onCambiar,
  parFijo = false,
}: Props) {
  const pathname = usePathname();
  const router = useRouter();
  const [sucursalUsuario, setSucursalUsuario] = useState<Sucursal | null>(null);
  const onCambiarRef = useRef(onCambiar);

  useEffect(() => {
    onCambiarRef.current = onCambiar;
  }, [onCambiar]);

  const {
    q,
    setQ,
    ref: inputRef,
    handleQChange,
    isDebouncing,
  } = useFiltrosConBusqueda({
    qActual,
    debounceMs: 700,
    onDebouncedSearch: (value) => navigate({ q: value }),
  });

  const syncUsuario = useCallback(() => {
    setSucursalUsuario(leerUsuarioSesion()?.sucursalPorDefecto ?? null);
  }, []);

  useEffect(() => {
    queueMicrotask(() => {
      syncUsuario();
    });
    window.addEventListener(EVENTO_USUARIO_SESION, syncUsuario);
    return () => window.removeEventListener(EVENTO_USUARIO_SESION, syncUsuario);
  }, [syncUsuario]);

  type ActualizacionFiltros = {
    origen?: Sucursal | null;
    destino?: Sucursal | null;
    q?: string;
    marca?: string;
    rubro?: string;
    transferencia?: FiltroTransferenciaTransf;
  };

  function buildParams(updates: ActualizacionFiltros): URLSearchParams {
    const p = new URLSearchParams();
    const origen =
      updates.origen !== undefined ? updates.origen : origenActual;
    const destino =
      updates.destino !== undefined ? updates.destino : destinoActual;
    const qVal = updates.q !== undefined ? updates.q : q;
    const marcaVal = updates.marca !== undefined ? updates.marca : marcaActual;
    const rubroVal = updates.rubro !== undefined ? updates.rubro : rubroActual;
    const transfVal =
      updates.transferencia !== undefined
        ? updates.transferencia
        : transferenciaActual;

    if (origen) p.set("origen", origen);
    if (destino) p.set("destino", destino);
    if (qVal) p.set("q", qVal);
    if (marcaVal) p.set("marca", marcaVal);
    if (rubroVal) p.set("rubro", rubroVal);
    if (transfVal) p.set("transferencia", transfVal);
    return p;
  }

  function navigate(updates: ActualizacionFiltros) {
    if (onCambiar) {
      const origen = updates.origen !== undefined ? updates.origen : origenActual;
      const destino = updates.destino !== undefined ? updates.destino : destinoActual;
      const qVal = updates.q !== undefined ? updates.q : q;
      const marcaVal = updates.marca !== undefined ? updates.marca : marcaActual;
      const rubroVal = updates.rubro !== undefined ? updates.rubro : rubroActual;
      const transfVal =
        updates.transferencia !== undefined
          ? updates.transferencia
          : transferenciaActual;
      const par = sucursalUsuario
        ? parTransfConSucursalUsuario(origen, destino, sucursalUsuario)
        : { origen, destino };
      onCambiar({
        origen: par.origen,
        destino: par.destino,
        q: qVal,
        marca: marcaVal,
        rubro: rubroVal,
        transferencia: transfVal,
      });
      return;
    }
    const p = buildParams(updates);
    const query = p.toString();
    router.push(query ? `${pathname}?${query}` : pathname);
  }

  function navegarPar(
    origen: Sucursal | null,
    destino: Sucursal | null,
    extras?: { marca?: string; rubro?: string; q?: string }
  ) {
    const par = sucursalUsuario
      ? parTransfConSucursalUsuario(origen, destino, sucursalUsuario)
      : { origen, destino };
    navigate({
      origen: par.origen,
      destino: par.destino,
      ...extras,
    });
  }

  function handleOrigen(value: string) {
    if (!value) {
      navegarPar(null, destinoActual, { marca: "", rubro: "", q: "" });
      setQ("");
      return;
    }
    navegarPar(value as Sucursal, destinoActual, { marca: "", rubro: "" });
  }

  function handleDestino(value: string) {
    if (!value) {
      navegarPar(origenActual, null);
      return;
    }
    navegarPar(origenActual, value as Sucursal);
  }

  function handleMarca(value: string) {
    navigate({ marca: value, rubro: "" });
  }
  function handleRubro(value: string) {
    navigate({ rubro: value });
  }
  function handleTransferencia(value: string) {
    navigate({ transferencia: value === "si" ? "si" : "" });
  }

  function limpiarFiltros() {
    setQ("");
    navigate({ q: "", marca: "", rubro: "", transferencia: "" });
  }

  const origenSeleccionado = origenActual !== null;
  const parActual = sucursalUsuario
    ? parTransfConSucursalUsuario(origenActual, destinoActual, sucursalUsuario)
    : {
        origen: origenActual,
        destino: destinoActual,
        origenBloqueado: false,
        destinoBloqueado: false,
      };

  useEffect(() => {
    if (!sucursalUsuario || parFijo) return;
    const par = parTransfConSucursalUsuario(
      origenActual,
      destinoActual,
      sucursalUsuario
    );
    if (par.origen === origenActual && par.destino === destinoActual) {
      return;
    }
    if (onCambiarRef.current) {
      onCambiarRef.current({
        origen: par.origen,
        destino: par.destino,
        q,
        marca: marcaActual,
        rubro: rubroActual,
        transferencia: transferenciaActual,
      });
      return;
    }
    const p = new URLSearchParams();
    if (par.origen) p.set("origen", par.origen);
    if (par.destino) p.set("destino", par.destino);
    if (q) p.set("q", q);
    if (marcaActual) p.set("marca", marcaActual);
    if (rubroActual) p.set("rubro", rubroActual);
    if (transferenciaActual) p.set("transferencia", transferenciaActual);
    const query = p.toString();
    router.replace(query ? `${pathname}?${query}` : pathname);
  }, [
    sucursalUsuario,
    origenActual,
    destinoActual,
    q,
    marcaActual,
    rubroActual,
    transferenciaActual,
    pathname,
    router,
    parFijo,
  ]);

  return (
    <div className="filtros-doble-bloque-compacto">
      <FilterBar className={FILTROS_CONTENEDOR_TIENDA_CARD_CLASS}>
        <FilterRowSelection className="justify-center">
          <div
            className="mx-auto grid w-full max-w-2xl grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-3"
            aria-label="Sucursal origen hacia sucursal destino"
          >
            <FiltroIndividualContainer
              className={FILTER_SELECT_WRAPPER_CLASS}
              activo={origenActual !== null && !parActual.origenBloqueado && !parFijo}
              onLimpiar={() => handleOrigen("")}
            >
              <Select
                value={origenActual ?? ""}
                onValueChange={(v) => handleOrigen(v)}
                disabled={parActual.origenBloqueado || parFijo}
              >
                <SelectTrigger
                  id="filtro-transf-origen"
                  className={INPUT_FILTRO_W_FULL_CLASS}
                >
                  <SelectValue placeholder="SUC. ORIGEN" />
                </SelectTrigger>
                <SelectContent
                  position="popper"
                  side="bottom"
                  align="start"
                  className="select-content-filtro"
                >
                  {SUCURSALES_PREFERIDAS.filter((s) => s.value !== destinoActual).map(
                    (s) => (
                      <SelectItem key={s.value} value={s.value}>
                        {s.label}
                      </SelectItem>
                    )
                  )}
                </SelectContent>
              </Select>
            </FiltroIndividualContainer>
            <ArrowRight
              className="h-5 w-5 shrink-0 text-primary"
              aria-hidden
            />
            <FiltroIndividualContainer
              className={FILTER_SELECT_WRAPPER_CLASS}
              activo={destinoActual !== null && !parActual.destinoBloqueado && !parFijo}
              onLimpiar={() => handleDestino("")}
            >
              <Select
                value={destinoActual ?? ""}
                onValueChange={(v) => handleDestino(v)}
                disabled={parActual.destinoBloqueado || parFijo}
              >
                <SelectTrigger
                  id="filtro-transf-destino"
                  className={INPUT_FILTRO_W_FULL_CLASS}
                >
                  <SelectValue placeholder="SUC. DESTINO" />
                </SelectTrigger>
                <SelectContent
                  position="popper"
                  side="bottom"
                  align="start"
                  className="select-content-filtro"
                >
                  {SUCURSALES_PREFERIDAS.filter((s) => s.value !== origenActual).map(
                    (s) => (
                      <SelectItem key={s.value} value={s.value}>
                        {s.label}
                      </SelectItem>
                    )
                  )}
                </SelectContent>
              </Select>
            </FiltroIndividualContainer>
          </div>
        </FilterRowSelection>
      </FilterBar>

      <FilterBar className={FILTROS_CONTENEDOR_TIENDA_CARD_CLASS}>
        <FilterRowSelection>
          <FilaFiltrosDesplegables>
            <FiltroIndividualContainer
              className={FILTER_SELECT_WRAPPER_CLASS}
              activo={Boolean(marcaActual)}
              onLimpiar={() => handleMarca("")}
            >
              <Select
                value={marcaActual ?? ""}
                onValueChange={(v) => handleMarca(v)}
                disabled={!origenSeleccionado}
              >
                <SelectTrigger
                  id="filtro-transf-marca"
                  className="input-filtro-unificado"
                >
                  <SelectValue placeholder="MARCA" />
                </SelectTrigger>
                <SelectContent
                  position="popper"
                  side="bottom"
                  align="start"
                  className="select-content-filtro"
                >
                  {data.marcas.map((m) => (
                    <SelectItem key={m} value={m}>
                      {m}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </FiltroIndividualContainer>
            <FiltroIndividualContainer
              className={FILTER_SELECT_WRAPPER_CLASS}
              activo={Boolean(rubroActual)}
              onLimpiar={() => handleRubro("")}
            >
              <Select
                value={rubroActual ?? ""}
                onValueChange={(v) => handleRubro(v)}
                disabled={!origenSeleccionado}
              >
                <SelectTrigger
                  id="filtro-transf-rubro"
                  className="input-filtro-unificado"
                >
                  <SelectValue placeholder="RUBRO" />
                </SelectTrigger>
                <SelectContent
                  position="popper"
                  side="bottom"
                  align="start"
                  className="select-content-filtro"
                >
                  {data.rubros.map((r) => (
                    <SelectItem key={r} value={r}>
                      {r}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </FiltroIndividualContainer>
            <FiltroIndividualContainer
              className={FILTER_SELECT_WRAPPER_CLASS}
              activo={transferenciaActual === "si"}
              onLimpiar={() => handleTransferencia("")}
            >
              <Select
                value={transferenciaActual}
                onValueChange={(v) => handleTransferencia(v)}
                disabled={!origenSeleccionado}
              >
                <SelectTrigger
                  id="filtro-transf-transferencia"
                  className="input-filtro-unificado"
                >
                  <SelectValue placeholder="TRANSFERENCIA" />
                </SelectTrigger>
                <SelectContent
                  position="popper"
                  side="bottom"
                  align="start"
                  className="select-content-filtro"
                >
                  <SelectItem value="si">SI</SelectItem>
                </SelectContent>
              </Select>
            </FiltroIndividualContainer>
          </FilaFiltrosDesplegables>
        </FilterRowSelection>
        <div className={FLEX_ITEMS_CENTER_GAP_3_CLASS}>
          <FilterRowSearch className="flex-1">
            <FiltroBusquedaInput
              id="filtro-transf-busqueda"
              placeholder="BUSCAR POR DESCRIPCIÓN O CÓDIGO..."
              value={q}
              onChange={handleQChange}
              isDebouncing={isDebouncing}
              inputRef={inputRef}
              disabled={!origenSeleccionado}
            />
          </FilterRowSearch>
          <LimpiarFiltrosButton onClick={limpiarFiltros} />
        </div>
      </FilterBar>
    </div>
  );
}
