import {
  TEXT_SM_MUTED_CLASS,
} from "@/lib/ui-classes";

export function LinkPublicoInvalido() {
  return (
    <div className="area-page-shell flex items-center justify-center">
      <p className={TEXT_SM_MUTED_CLASS}>El link no es válido.</p>
    </div>
  );
}
