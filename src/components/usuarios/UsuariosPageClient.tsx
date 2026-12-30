"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { KeyRound, Pencil, Plus, Trash2 } from "lucide-react";
import ClassicFilteredTableLayout from "@/components/shared/ClassicFilteredTableLayout";
import ToolbarActionButton from "@/components/shared/ToolbarActionButton";
import EditarUsuarioModal from "@/components/usuarios/EditarUsuarioModal";
import EliminarUsuarioModal from "@/components/usuarios/EliminarUsuarioModal";
import RestablecerContrasenaUsuarioModal from "@/components/usuarios/RestablecerContrasenaUsuarioModal";
import FilterBar, {
  FilterRowSearch,
  LimpiarFiltrosButton,
} from "@/components/FilterBar";
import FiltroBusquedaInput from "@/components/shared/FiltroBusquedaInput";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  EmptyTableRow,
} from "@/components/ui/table";
import type { GlobalPersonalItem } from "@/services/globalPersonal.service";
import { matchByMultiTerm } from "@/lib/busqueda";
import { useFiltrosConBusqueda } from "@/lib/hooks/useFiltrosConBusqueda";
import {
  etiquetaModulosPermitidos,
  etiquetaSucursalPorDefecto,
} from "@/lib/usuarios";
import {
  CELDA_ACCION_DIVIDER_CLASS,
  CELDA_CENTRO_CLASS,
  CELDA_FONT_MEDIUM_UPPER_CLASS,
  CONTENEDOR_TABLA_FLEX_CLASS,
  FILTROS_CONTENEDOR_TIENDA_CARD_CLASS,
  FLEX_ITEMS_CENTER_GAP_3_CLASS,
  TABLA_BLOQUE_SECUNDARIO_HEAD_CENTER_CLASS,
  TABLA_GESTION_W_FULL_CLASS,
  TABLE_ROW_ACTION_ICON_CLASS,
  TABLE_ROW_CELL_ICON_ACTIONS_FLEX_CLASS,
  TABLE_ROW_ICON_BUTTON_FILLED_BRAND_CLASS,
} from "@/lib/ui-classes";
interface Props {
  items: GlobalPersonalItem[];
  esEditor: boolean;
}

export default function UsuariosPageClient({ items, esEditor }: Props) {
  const router = useRouter();
  const [qDebounced, setQDebounced] = useState("");
  const { q, setQ, handleQChange, isDebouncing, ref: searchRef } =
    useFiltrosConBusqueda({
      qActual: qDebounced,
      debounceMs: 300,
      onDebouncedSearch: setQDebounced,
    });
  const [itemEditar, setItemEditar] = useState<GlobalPersonalItem | null>(null);
  const [itemEliminar, setItemEliminar] = useState<GlobalPersonalItem | null>(null);
  const [itemRestablecer, setItemRestablecer] = useState<GlobalPersonalItem | null>(null);
  const [openCrear, setOpenCrear] = useState(false);

  const itemsFiltrados = useMemo(() => {
    if (!qDebounced.trim()) return items;
    return items.filter((item) =>
      matchByMultiTerm(
        [
          item.nombrePersonal,
          item.vistaTablero === "vendedor" ? "VENDEDOR" : "GERENTE",
          etiquetaSucursalPorDefecto(item.sucursalPorDefecto),
          item.superUsuario ? "SUPER" : etiquetaModulosPermitidos(item.modulosPermitidos),
          item.titularFinanciero ? "TITULAR FINANCIERO SI" : "NO",
        ],
        qDebounced
      )
    );
  }, [items, qDebounced]);

  function limpiarFiltros() {
    setQ("");
    setQDebounced("");
  }

  const colSpan = esEditor ? 6 : 5;

  return (
    <>
      <ClassicFilteredTableLayout
        title="Administrador"
        subtitle="Usuarios"
        contentWidth="full"
        actions={
          esEditor ? (
            <ToolbarActionButton
              type="button"
              icon={<Plus />}
              label="Nuevo Usuario"
              onClick={() => {
                setItemEditar(null);
                setOpenCrear(true);
              }}
            />
          ) : null
        }
        filters={
          <FilterBar className={FILTROS_CONTENEDOR_TIENDA_CARD_CLASS}>
            <div className={FLEX_ITEMS_CENTER_GAP_3_CLASS}>
              <FilterRowSearch className="flex-1">
                <FiltroBusquedaInput
                  id="filtro-usuarios-busqueda"
                  placeholder="BUSCAR POR NOMBRE, TABLERO, SUCURSAL, MÓDULO O TITULAR..."
                  value={q}
                  onChange={handleQChange}
                  isDebouncing={isDebouncing}
                  inputRef={searchRef}
                />
              </FilterRowSearch>
              <LimpiarFiltrosButton onClick={limpiarFiltros} />
            </div>
          </FilterBar>
        }
      >
        <div className={CONTENEDOR_TABLA_FLEX_CLASS}>
          <Table variant="compact" className={TABLA_GESTION_W_FULL_CLASS}>
            <colgroup>
              <col className="w-[22%]" />
              <col className="w-[16%]" />
              <col className={esEditor ? "w-[22%]" : "w-[34%]"} />
              <col className="w-[16%]" />
              <col className="w-[12%]" />
              {esEditor ? <col className="w-[12%]" /> : null}
            </colgroup>
            <TableHeader>
              <TableRow>
                <TableHead>NOMBRE</TableHead>
                <TableHead className="text-center">SUCURSAL</TableHead>
                <TableHead>MÓDULOS</TableHead>
                <TableHead className="text-center">TABLERO CONTROL</TableHead>
                <TableHead className="text-center">TITULAR FINANCIERO</TableHead>
                {esEditor ? (
                  <TableHead className={TABLA_BLOQUE_SECUNDARIO_HEAD_CENTER_CLASS}>
                    ACCIONES
                  </TableHead>
                ) : null}
              </TableRow>
            </TableHeader>
            <TableBody>
              {itemsFiltrados.length === 0 ? (
                <EmptyTableRow
                  colSpan={colSpan}
                  message={
                    items.length === 0
                      ? "NO HAY USUARIOS."
                      : "NO HAY USUARIOS CON LOS FILTROS APLICADOS."
                  }
                />
              ) : (
                itemsFiltrados.map((item) => (
                  <TableRow key={item.idPersonal}>
                    <TableCell className={CELDA_FONT_MEDIUM_UPPER_CLASS}>
                      {item.nombrePersonal}
                    </TableCell>
                    <TableCell className={CELDA_CENTRO_CLASS}>
                      {etiquetaSucursalPorDefecto(item.sucursalPorDefecto)}
                    </TableCell>
                    <TableCell className="celda-datos">
                      {item.superUsuario
                        ? "SUPER (TODOS)"
                        : etiquetaModulosPermitidos(item.modulosPermitidos)}
                    </TableCell>
                    <TableCell className={CELDA_CENTRO_CLASS}>
                      {item.vistaTablero === "vendedor" ? "VENDEDOR" : "GERENTE"}
                    </TableCell>
                    <TableCell className={CELDA_CENTRO_CLASS}>
                      {item.titularFinanciero ? "SI" : "NO"}
                    </TableCell>
                    {esEditor ? (
                      <TableCell className={CELDA_ACCION_DIVIDER_CLASS}>
                        <div className={TABLE_ROW_CELL_ICON_ACTIONS_FLEX_CLASS}>
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            className={TABLE_ROW_ICON_BUTTON_FILLED_BRAND_CLASS}
                            title="Editar"
                            aria-label={`Editar ${item.nombrePersonal}`}
                            onClick={() => setItemEditar(item)}
                          >
                            <Pencil
                              className={TABLE_ROW_ACTION_ICON_CLASS}
                              aria-hidden
                            />
                          </Button>
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            className={TABLE_ROW_ICON_BUTTON_FILLED_BRAND_CLASS}
                            title="Restablecer Contraseña"
                            aria-label={`Restablecer contraseña de ${item.nombrePersonal}`}
                            disabled={!item.tieneContrasena}
                            onClick={() => setItemRestablecer(item)}
                          >
                            <KeyRound
                              className={TABLE_ROW_ACTION_ICON_CLASS}
                              aria-hidden
                            />
                          </Button>
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            className={TABLE_ROW_ICON_BUTTON_FILLED_BRAND_CLASS}
                            title="Eliminar"
                            aria-label={`Eliminar ${item.nombrePersonal}`}
                            onClick={() => setItemEliminar(item)}
                          >
                            <Trash2
                              className={TABLE_ROW_ACTION_ICON_CLASS}
                              aria-hidden
                            />
                          </Button>
                        </div>
                      </TableCell>
                    ) : null}
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>
      </ClassicFilteredTableLayout>
      <EditarUsuarioModal
        open={openCrear || itemEditar != null}
        item={openCrear ? null : itemEditar}
        onOpenChange={(open) => {
          if (!open) {
            setItemEditar(null);
            setOpenCrear(false);
          }
        }}
        onSuccess={() => router.refresh()}
      />
      <EliminarUsuarioModal
        open={itemEliminar != null}
        item={itemEliminar}
        onOpenChange={(open) => {
          if (!open) setItemEliminar(null);
        }}
        onDeleted={() => router.refresh()}
      />
      <RestablecerContrasenaUsuarioModal
        open={itemRestablecer != null}
        item={itemRestablecer}
        onOpenChange={(open) => {
          if (!open) setItemRestablecer(null);
        }}
        onSuccess={() => router.refresh()}
      />
    </>
  );
}
