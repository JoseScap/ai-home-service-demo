import { Conversation, Channel } from "@/types/inbox";
import { ChannelBadge } from "./ChannelBadge";
import { StatusBadge } from "./StatusBadge";
import { Search } from "lucide-react";
import { useState } from "react";

interface ConversationListProps {
  conversations: Conversation[];
  selectedId: string | null;
  onSelect: (id: string) => void;
  channelFilter: Channel | "all";
  onChannelFilter: (ch: Channel | "all") => void;
  statusFilter: Conversation["status"] | "all";
  onStatusFilter: (status: Conversation["status"] | "all") => void;
}

export function ConversationList({
  conversations,
  selectedId,
  onSelect,
  channelFilter,
  onChannelFilter,
  statusFilter,
  onStatusFilter,
}: ConversationListProps) {
  const [search, setSearch] = useState("");

  const filtered = conversations.filter((c) => {
    if (channelFilter !== "all" && c.channel !== channelFilter) return false;
    if (statusFilter !== "all" && c.status !== statusFilter) return false;
    if (search && !c.contactName.toLowerCase().includes(search.toLowerCase())) return false;
    return true;
  });

  const channels: { value: Channel | "all"; label: string }[] = [
    { value: "all", label: "Todos" },
    { value: "whatsapp", label: "WA" },
    { value: "messenger", label: "MSG" },
    { value: "instagram", label: "IG" },
  ];

  const statuses: { value: Conversation["status"] | "all"; label: string }[] = [
    { value: "all", label: "Todos" },
    { value: "nuevo", label: "Nuevo" },
    { value: "contactado", label: "En curso" },
    { value: "intermedio", label: "Seguimiento" },
    { value: "listo_para_comprar", label: "Listo para avanzar" },
    { value: "cerrado", label: "Cerrado" },
  ];

  return (
    <div className="flex h-full flex-col overflow-hidden rounded-[1.75rem] border border-white/60 bg-surface-sidebar shadow-[0_18px_50px_rgba(15,23,42,0.08)] dark:border-white/10">
      <div className="border-b border-border p-4">
        <h2 className="mb-3 text-sm font-bold tracking-tight text-foreground">Conversaciones</h2>
        <div className="relative mb-3">
          <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 text-muted-foreground" size={14} />
          <input
            type="text"
            placeholder="Buscar por nombre o referencia..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full rounded-md border border-border bg-background py-1.5 pl-8 pr-3 text-xs text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-ring"
          />
        </div>
        <div className="flex flex-wrap gap-1">
          {channels.map((ch) => (
            <button
              key={ch.value}
              onClick={() => onChannelFilter(ch.value)}
              className={`rounded-md px-2.5 py-1 text-[11px] font-medium transition-colors ${
                channelFilter === ch.value
                  ? "bg-primary text-primary-foreground"
                  : "bg-background text-muted-foreground hover:text-foreground"
              }`}
            >
              {ch.label}
            </button>
          ))}
        </div>
        <div className="mt-2 flex flex-wrap gap-1">
          {statuses.map((status) => (
            <button
              key={status.value}
              onClick={() => onStatusFilter(status.value)}
              className={`rounded-md px-2.5 py-1 text-[11px] font-medium transition-colors ${
                statusFilter === status.value
                  ? "bg-foreground text-background"
                  : "bg-background text-muted-foreground hover:text-foreground"
              }`}
            >
              {status.label}
            </button>
          ))}
        </div>
      </div>

      <div className="flex-1 overflow-y-auto scrollbar-thin">
        {filtered.length === 0 ? (
          <div className="px-4 py-10 text-center text-xs text-muted-foreground">
            No encontramos conversaciones con esos filtros.
          </div>
        ) : null}

        {filtered.map((conv) => (
          <button
            key={conv.id}
            onClick={() => onSelect(conv.id)}
            className={`w-full border-b border-border/50 p-3 text-left transition-colors hover:bg-accent/50 ${
              selectedId === conv.id ? "bg-accent" : ""
            }`}
          >
            <div className="flex items-start gap-2.5">
              <img src={conv.avatar} alt={conv.contactName} className="h-9 w-9 flex-shrink-0 rounded-full bg-muted" />
              <div className="min-w-0 flex-1">
                <div className="mb-0.5 flex items-center justify-between">
                  <div className="flex items-center gap-1.5">
                    <span className="truncate text-sm font-semibold text-foreground">{conv.contactName}</span>
                    <ChannelBadge channel={conv.channel} size="sm" />
                  </div>
                  <span className="flex-shrink-0 text-[10px] text-muted-foreground">{conv.timestamp}</span>
                </div>
                <p className="mb-1 truncate text-xs text-muted-foreground">{conv.lastMessage}</p>
                <div className="flex items-center justify-between">
                  <StatusBadge status={conv.status} />
                  {conv.unread > 0 ? (
                    <span className="flex h-5 w-5 items-center justify-center rounded-full bg-primary text-[10px] font-bold text-primary-foreground">
                      {conv.unread}
                    </span>
                  ) : null}
                </div>
              </div>
            </div>
          </button>
        ))}
      </div>
    </div>
  );
}
