import { Conversation } from "@/types/inbox";
import { ChannelBadge } from "./ChannelBadge";
import { StatusBadge } from "./StatusBadge";
import { AgentEventLog } from "./AgentEventLog";
import { Target, Package, TrendingUp, Tag, Brain, ArrowRight, UserCheck, ShoppingCart, XCircle } from "lucide-react";
import { toast } from "sonner";

interface ContextPanelProps {
  conversation: Conversation | null;
}

function ScoreBar({ score }: { score: number }) {
  const color = score >= 80 ? "bg-success" : score >= 50 ? "bg-warning" : "bg-destructive";
  return (
    <div className="flex items-center gap-2">
      <div className="h-1.5 flex-1 rounded-full bg-muted">
        <div className={`h-full rounded-full transition-all ${color}`} style={{ width: `${score}%` }} />
      </div>
      <span className="text-xs font-bold text-foreground">{score}</span>
    </div>
  );
}

export function ContextPanel({ conversation }: ContextPanelProps) {
  if (!conversation) {
    return (
      <div className="flex w-80 items-center justify-center border-l border-border bg-surface-panel">
        <p className="text-xs text-muted-foreground">Todavia no elegiste una conversacion.</p>
      </div>
    );
  }

  const ctx = conversation.context;

  const handleAction = (action: string) => {
    toast.success(`${action} listo`, { description: "Es una accion de ejemplo dentro de esta demo." });
  };

  return (
    <div className="flex w-80 flex-col overflow-y-auto border-l border-border bg-surface-panel scrollbar-thin">
      <div className="border-b border-border p-4">
        <div className="mb-3 flex items-center gap-3">
          <img src={conversation.avatar} alt="" className="h-10 w-10 rounded-full bg-muted" />
          <div>
            <p className="text-sm font-semibold text-foreground">{conversation.contactName}</p>
            <ChannelBadge channel={conversation.channel} showLabel size="md" />
          </div>
        </div>
        <StatusBadge status={conversation.status} />
      </div>

      <div className="space-y-3 border-b border-border p-4">
        <h3 className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">Lectura de contexto</h3>

        <div className="space-y-2.5">
          <ContextRow icon={Target} label="Motivo principal" value={ctx.intention} />
          <ContextRow icon={Package} label="Producto" value={ctx.product} />
          <div>
            <div className="mb-1 flex items-center gap-1.5">
              <TrendingUp size={13} className="text-muted-foreground" />
              <span className="text-[11px] text-muted-foreground">Prioridad comercial</span>
            </div>
            <ScoreBar score={ctx.leadScore} />
          </div>
        </div>
      </div>

      <div className="border-b border-border p-4">
        <div className="mb-2 flex items-center gap-1.5">
          <Tag size={13} className="text-muted-foreground" />
          <span className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">Etiquetas</span>
        </div>
        <div className="flex flex-wrap gap-1">
          {ctx.tags.map((tag) => (
            <span key={tag} className="rounded-full bg-accent px-2 py-0.5 text-[10px] font-medium text-accent-foreground">
              {tag}
            </span>
          ))}
        </div>
      </div>

      <div className="border-b border-border p-4">
        <div className="mb-2 flex items-center gap-1.5">
          <Brain size={13} className="text-primary" />
          <span className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">Resumen sugerido</span>
        </div>
        <p className="text-xs leading-relaxed text-foreground/80">{ctx.aiSummary}</p>
      </div>

      <div className="border-b border-border p-4">
        <div className="mb-2 flex items-center gap-1.5">
          <ArrowRight size={13} className="text-primary" />
          <span className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">Proximo paso</span>
        </div>
        <p className="rounded-lg bg-primary/5 p-2.5 text-xs font-medium text-primary">{ctx.suggestedAction}</p>
      </div>

      <div className="border-b border-border p-4">
        <AgentEventLog events={conversation.agentEvents} />
      </div>

      <div className="space-y-2 p-4">
        <button
          onClick={() => handleAction("Derivacion solicitada")}
          className="flex w-full items-center justify-center gap-2 rounded-lg border border-border bg-background px-3 py-2 text-xs font-medium text-foreground transition-colors hover:bg-accent"
        >
          <UserCheck size={14} /> Pedir apoyo del equipo
        </button>
        <button
          onClick={() => handleAction("Venta marcada")}
          className="flex w-full items-center justify-center gap-2 rounded-lg bg-success px-3 py-2 text-xs font-medium text-primary-foreground transition-colors hover:bg-success/90"
        >
          <ShoppingCart size={14} /> Marcar oportunidad
        </button>
        <button
          onClick={() => handleAction("Conversacion cerrada")}
          className="flex w-full items-center justify-center gap-2 rounded-lg px-3 py-2 text-xs font-medium text-muted-foreground transition-colors hover:bg-destructive/10 hover:text-destructive"
        >
          <XCircle size={14} /> Cerrar conversacion
        </button>
      </div>
    </div>
  );
}

function ContextRow({ icon: Icon, label, value }: { icon: any; label: string; value: string }) {
  return (
    <div className="flex items-start gap-1.5">
      <Icon size={13} className="mt-0.5 text-muted-foreground" />
      <div>
        <span className="text-[11px] text-muted-foreground">{label}</span>
        <p className="text-xs font-medium text-foreground">{value}</p>
      </div>
    </div>
  );
}
