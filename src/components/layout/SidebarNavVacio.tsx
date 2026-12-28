/** Aviso del slidenav cuando el área no tiene módulos visibles. */
export default function SidebarNavVacio() {
  return (
    <div className="rounded-lg border border-sidebar-border/60 bg-sidebar-accent/20 px-3 py-3 text-xs text-sidebar-foreground/80">
      No Hay Módulos Disponibles En Esta Área.
    </div>
  );
}
