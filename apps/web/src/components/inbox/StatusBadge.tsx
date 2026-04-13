import { ConversationStatus } from "@/types/inbox";

const statusConfig: Record<ConversationStatus, { label: string; className: string }> = {
  nuevo: { label: "Nuevo", className: "bg-badge-nuevo/15 text-badge-nuevo" },
  contactado: { label: "En curso", className: "bg-sky-500/15 text-sky-600 dark:text-sky-300" },
  intermedio: { label: "Seguimiento", className: "bg-amber-500/15 text-amber-600 dark:text-amber-300" },
  listo_para_comprar: {
    label: "Listo para avanzar",
    className: "bg-emerald-500/15 text-emerald-600 dark:text-emerald-300",
  },
  cerrado: { label: "Cerrado", className: "bg-slate-500/15 text-slate-600 dark:text-slate-300" },
};

export function StatusBadge({ status }: { status: ConversationStatus }) {
  const config = statusConfig[status];
  return (
    <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-semibold tracking-wide ${config.className}`}>
      {config.label}
    </span>
  );
}
