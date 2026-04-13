import { AgentEvent } from "@/types/inbox";
import { Loader2, Zap, Eye, Lightbulb, ArrowRightLeft } from "lucide-react";

const eventIcons: Record<AgentEvent["type"], typeof Loader2> = {
  analysis: Loader2,
  action: Zap,
  detection: Eye,
  suggestion: Lightbulb,
  handoff: ArrowRightLeft,
};

const eventColors: Record<AgentEvent["type"], string> = {
  analysis: "text-muted-foreground",
  action: "text-primary",
  detection: "text-warning",
  suggestion: "text-success",
  handoff: "text-badge-derivado",
};

export function AgentEventLog({ events }: { events: AgentEvent[] }) {
  return (
    <div>
      <h3 className="mb-2 text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
        Actividad reciente
      </h3>
      <div className="space-y-1.5">
        {events.map((event) => {
          const Icon = eventIcons[event.type];
          const color = eventColors[event.type];
          return (
            <div key={event.id} className="flex items-start gap-2 animate-slide-up">
              <Icon size={12} className={`mt-0.5 flex-shrink-0 ${color}`} />
              <div className="min-w-0 flex-1">
                <p className="text-[11px] leading-tight text-foreground/80">{event.text}</p>
              </div>
              <span className="flex-shrink-0 text-[9px] text-muted-foreground">{event.timestamp}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
