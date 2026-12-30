"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  FileDown,
  Palette,
  Paintbrush,
  ScanSearch,
  Settings2,
} from "lucide-react";
import { toast } from "sonner";
import AsistenteIaDisenarColoresVista, {
  type AsistenteIaDisenarColoresCatalogos,
} from "@/components/asistente-ia/AsistenteIaDisenarColoresVista";
import AsistenteIaFuncionTile from "@/components/asistente-ia/AsistenteIaFuncionTile";
import AsistenteIaProcesoPaso from "@/components/asistente-ia/AsistenteIaProcesoPaso";
import CuentagotasImagenMuestra, {
  type MuestraPuntoImagen,
} from "@/components/asistente-ia/CuentagotasImagenMuestra";
import GestionarProdIaDisenoHubModal from "@/components/asistente-ia/GestionarProdIaDisenoHubModal";
import GestionarProdIaDisenoPrompModal from "@/components/asistente-ia/GestionarProdIaDisenoPrompModal";
import ClassicFilteredTableLayout from "@/components/shared/ClassicFilteredTableLayout";
import { Button } from "@/components/ui/button";
import { resolverConfigAsistenteIaAction } from "@/actions/prodIaDisenoPromp";
import {
  aplicarRgbAlPromptBuscarColor,
  getDefaultConfigDisenarColores,
  moduloVariableDesdeSubmodulo,
} from "@/lib/asistenteIa";
import type {
  AsistenteIaConfigSubmodulo,
  ProdIaDisenoPrompItem,
} from "@/lib/asistenteIa";
import type { RgbColor } from "@/lib/colorMuestraImagen";
import { descargarPdfAproximacionCodigoImagen } from "@/lib/exportAproximacionCodigoPdfClient";
import { parseRespuestaIaCoincidencias } from "@/lib/parseRespuestaIaCoincidencias";
import { cn } from "@/lib/utils";
import { BTN_H10_PX4_GAP_2_CLASS, BTN_H10_PX4_CLASS, FLEX_WRAP_ITEMS_CENTER_GAP_2_CLASS, FLEX_GAP_2_CLASS } from "@/lib/ui-classes";

type VistaActiva = "hub" | "buscar-codigo" | "disenar-colores";

interface Props {
  configBuscarCodigo: AsistenteIaConfigSubmodulo;
  configDisenarColores: AsistenteIaConfigSubmodulo;
  catalogoInicial: ProdIaDisenoPrompItem[];
  catalogosDiseno: AsistenteIaDisenarColoresCatalogos;
  esEditor: boolean;
  /** Vista inicial al entrar desde sidebar (evita hub). */
  initialVista?: VistaActiva;
}

export default function AsistenteIaBuscarColorImagenPageClient({
  configBuscarCodigo: _configBuscarCodigo,
  configDisenarColores,
  catalogoInicial,
  catalogosDiseno,
  esEditor,
  initialVista = "hub",
}: Props) {
  const router = useRouter();
  const [vista, setVista] = useState<VistaActiva>(initialVista);
  const [gestionarOpen, setGestionarOpen] = useState(false);
  const [gestionDisenoOpen, setGestionDisenoOpen] = useState(false);
  const [configDisenar, setConfigDisenar] =
    useState<AsistenteIaConfigSubmodulo>(configDisenarColores);
  const [colorMuestra, setColorMuestra] = useState<RgbColor | null>(null);
  const [metaMuestra, setMetaMuestra] = useState<MuestraPuntoImagen | null>(
    null,
  );
  const [paso1Completo, setPaso1Completo] = useState(false);
  const [respuestaIa, setRespuestaIa] = useState("");
  const [resetCuentagotas, setResetCuentagotas] = useState(0);
  const [generandoPdf, setGenerandoPdf] = useState(false);

  useEffect(() => {
    setConfigDisenar(configDisenarColores);
  }, [configDisenarColores]);

  const subtituloAsistente =
    vista === "disenar-colores"
      ? "Diseñar"
      : vista === "buscar-codigo"
        ? "Buscar Cód. Imagen"
        : undefined;

  function aplicarPromptGuardado(item: ProdIaDisenoPrompItem) {
    if (moduloVariableDesdeSubmodulo(item.submodulo) !== "disenar_colores") {
      return;
    }
    setConfigDisenar((prev) => ({
      ...prev,
      submodulo: item.submodulo,
      promp: item.promp,
      urlRedireccion: item.urlRedireccion,
      plantillaSuperficies: item.plantillaSuperficies,
    }));
  }

  function aplicarPromptEliminado(submodulo: string) {
    if (moduloVariableDesdeSubmodulo(submodulo) === "disenar_colores") {
      setConfigDisenar(getDefaultConfigDisenarColores());
    }
  }

  async function handleColorPicked(color: RgbColor, meta: MuestraPuntoImagen) {
    setMetaMuestra(meta);

    const configRes = await resolverConfigAsistenteIaAction({
      slot: "buscar_codigo",
    });
    if (!configRes.ok) {
      toast.error(configRes.error ?? "No se pudo cargar el prompt.");
      return;
    }
    const cfg = configRes.data;

    if (!cfg.promp.trim()) {
      toast.error("Falta Prompt", {
        description: "Configuralo en GESTION PROMP & URL.",
      });
      return;
    }
    if (!cfg.urlRedireccion.trim()) {
      toast.error("Falta Url", {
        description: "Configurala en GESTION PROMP & URL.",
      });
      return;
    }

    const prompt = aplicarRgbAlPromptBuscarColor(
      cfg.promp,
      color,
      cfg.variablesAlias ?? [],
    );

    try {
      await navigator.clipboard.writeText(prompt);
      window.open(cfg.urlRedireccion, "_blank", "noopener,noreferrer");
      setPaso1Completo(true);
      toast.success("Prompt Copiado", {
        description: "Pegalo en ChatGPT (Ctrl+V). Luego pegá la respuesta abajo.",
      });
    } catch {
      setPaso1Completo(true);
      toast.error("No Se Pudo Copiar El Prompt", {
        description:
          "Abrí la URL configurada y pegá la respuesta de la IA en el paso 2.",
      });
    }
  }

  function handleColorChange(color: RgbColor | null) {
    setColorMuestra(color);
    if (color == null) {
      setMetaMuestra(null);
      setPaso1Completo(false);
      setRespuestaIa("");
    }
  }

  async function handleGenerarPdf() {
    const texto = respuestaIa.trim();
    if (!texto) {
      toast.error("Falta Respuesta", {
        description: "Pegá la respuesta de la IA en el campo.",
      });
      return;
    }
    if (!colorMuestra || !metaMuestra) {
      toast.error("Falta Muestra", {
        description:
          "Completá el paso 1 (imagen y color) antes de generar el PDF.",
      });
      return;
    }

    const coincidencias = parseRespuestaIaCoincidencias(texto);
    if (coincidencias.length === 0) {
      toast.error("No Se Pudieron Leer Coincidencias", {
        description:
          "La respuesta debe incluir la tabla con Nombre, Código, Similitud, URL y RGB.",
      });
      return;
    }

    setGenerandoPdf(true);
    try {
      await descargarPdfAproximacionCodigoImagen({
        imagenDataUrl: metaMuestra.imagenDataUrl,
        imagenNaturalW: metaMuestra.imagenNaturalW,
        imagenNaturalH: metaMuestra.imagenNaturalH,
        muestra: {
          color: colorMuestra,
          x: metaMuestra.x,
          y: metaMuestra.y,
        },
        coincidencias,
      });
      toast.success("Pdf Generado", {
        description: "Se descargó el informe de aproximación.",
      });
    } catch (err) {
      toast.error("No Se Pudo Generar El Pdf", {
        description: err instanceof Error ? err.message : "Error desconocido.",
      });
    } finally {
      setGenerandoPdf(false);
    }
  }

  function volverAlHub() {
    setVista("hub");
    setColorMuestra(null);
    setMetaMuestra(null);
    setPaso1Completo(false);
    setRespuestaIa("");
    setResetCuentagotas((n) => n + 1);
  }

  return (
    <>
      <ClassicFilteredTableLayout
        title="Asistente IA"
        subtitle={subtituloAsistente}
        contentWidth="default"
        actions={
          <div className={FLEX_WRAP_ITEMS_CENTER_GAP_2_CLASS}>
            {esEditor ? (
              <>
                <Button
                  type="button"
                  className={BTN_H10_PX4_GAP_2_CLASS}
                  onClick={() => setGestionarOpen(true)}
                >
                  <Settings2 className="h-4 w-4 shrink-0" aria-hidden />
                  GESTION PROMP & URL
                </Button>
                <Button
                  type="button"
                  className={BTN_H10_PX4_GAP_2_CLASS}
                  onClick={() => setGestionDisenoOpen(true)}
                >
                  <Palette className="h-4 w-4 shrink-0" aria-hidden />
                  GESTION DISEÑO
                </Button>
              </>
            ) : null}
            {vista !== "hub" ? (
              <Button
                type="button"
                variant="outline"
                className={BTN_H10_PX4_CLASS}
                onClick={volverAlHub}
              >
                <ArrowLeft className="h-4 w-4" aria-hidden />
                Volver
              </Button>
            ) : null}
          </div>
        }
      >
        <div
          className={cn(
            "flex min-h-0 flex-1 flex-col gap-4 pt-2",
            vista === "disenar-colores"
              ? "overflow-hidden pb-2"
              : "overflow-y-auto pb-6",
          )}
        >
          {vista === "hub" ? (
            <div className="flex flex-wrap items-start gap-4">
              <AsistenteIaFuncionTile
                label="Buscar Código Desde Imagen"
                icon={<ScanSearch aria-hidden />}
                onClick={() => setVista("buscar-codigo")}
              />
              <AsistenteIaFuncionTile
                label="Diseñar Colores"
                icon={<Paintbrush aria-hidden />}
                onClick={() => setVista("disenar-colores")}
              />
            </div>
          ) : vista === "disenar-colores" ? (
            <AsistenteIaDisenarColoresVista
              config={configDisenar}
              catalogos={catalogosDiseno}
            />
          ) : (
            <>
              <AsistenteIaProcesoPaso
                numero={1}
                titulo="Cargar La Imagen Y Seleccionar"
                activo
              >
                <CuentagotasImagenMuestra
                  key={resetCuentagotas}
                  color={colorMuestra}
                  onColorChange={handleColorChange}
                  onColorPicked={(c, meta) => void handleColorPicked(c, meta)}
                />
              </AsistenteIaProcesoPaso>

              <AsistenteIaProcesoPaso
                numero={2}
                titulo="Pegar La Respuesta De Ia"
                activo={paso1Completo}
              >
                <textarea
                  value={respuestaIa}
                  onChange={(e) => setRespuestaIa(e.target.value)}
                  rows={5}
                  disabled={!paso1Completo || generandoPdf}
                  placeholder={
                    paso1Completo
                      ? "Pegá aquí la respuesta de ChatGPT..."
                      : "Completá el paso 1 para habilitar este campo."
                  }
                  className={cn(
                    "border-input min-h-[5.5rem] w-full rounded-md border bg-transparent px-3 py-2 text-sm",
                    "text-foreground shadow-xs outline-none",
                    "focus-visible:border-ring focus-visible:ring-ring/50 focus-visible:ring-[3px]",
                    "disabled:cursor-not-allowed disabled:opacity-50",
                  )}
                  aria-label="Respuesta de IA"
                />
                <div className={cn("flex-wrap", FLEX_GAP_2_CLASS)}>
                  <Button
                    type="button"
                    className={BTN_H10_PX4_CLASS}
                    disabled={
                      !paso1Completo ||
                      !respuestaIa.trim() ||
                      !metaMuestra ||
                      generandoPdf
                    }
                    onClick={() => void handleGenerarPdf()}
                  >
                    <FileDown className="h-4 w-4" aria-hidden />
                    {generandoPdf ? "Generando Pdf..." : "Generar Pdf"}
                  </Button>
                </div>
              </AsistenteIaProcesoPaso>
            </>
          )}
        </div>
      </ClassicFilteredTableLayout>

      {esEditor ? (
        <>
          <GestionarProdIaDisenoPrompModal
            open={gestionarOpen}
            onOpenChange={setGestionarOpen}
            itemsIniciales={catalogoInicial}
            esEditor={esEditor}
            onPromptGuardado={aplicarPromptGuardado}
            onPromptEliminado={aplicarPromptEliminado}
            onCatalogoChanged={() => router.refresh()}
          />
          <GestionarProdIaDisenoHubModal
            open={gestionDisenoOpen}
            onOpenChange={setGestionDisenoOpen}
            esEditor={esEditor}
            onCatalogoChanged={() => router.refresh()}
          />
        </>
      ) : null}
    </>
  );
}
