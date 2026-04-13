import { FaFacebookMessenger, FaInstagram, FaWhatsapp } from "react-icons/fa";

type ChatTheme = "whatsapp" | "messenger" | "instagram";

interface ToolbarProps {
  chatTheme: ChatTheme;
  onChangeChatTheme: (theme: ChatTheme) => void;
  embedded?: boolean;
}

export function Toolbar({ chatTheme, onChangeChatTheme, embedded = false }: ToolbarProps) {
  return (
    <div
      className={
        embedded
          ? "flex items-center gap-2"
          : "flex items-center justify-between border-b border-border bg-card px-5 py-2.5"
      }
    >
      {!embedded ? <div className="flex-1" /> : null}

      <div className="flex flex-wrap items-center gap-2">
        {!embedded ? (
          <span className="mr-1 hidden text-xs text-muted-foreground sm:inline">Elegi el canal que quieras ver</span>
        ) : null}

        <div className="flex items-center rounded-lg border border-border bg-background p-1">
          <button
            type="button"
            onClick={() => onChangeChatTheme("whatsapp")}
            className={`inline-flex h-8 w-9 items-center justify-center rounded-md transition-colors ${
              chatTheme === "whatsapp"
                ? "bg-primary/15 text-primary"
                : "text-muted-foreground hover:bg-accent hover:text-foreground"
            }`}
            aria-label="Ver estilo WhatsApp"
            title="WhatsApp"
          >
            <FaWhatsapp size={16} />
          </button>

          <button
            type="button"
            onClick={() => onChangeChatTheme("messenger")}
            className={`inline-flex h-8 w-9 items-center justify-center rounded-md transition-colors ${
              chatTheme === "messenger"
                ? "bg-primary/15 text-primary"
                : "text-muted-foreground hover:bg-accent hover:text-foreground"
            }`}
            aria-label="Ver estilo Messenger"
            title="Messenger"
          >
            <FaFacebookMessenger size={16} />
          </button>

          <button
            type="button"
            onClick={() => onChangeChatTheme("instagram")}
            className={`inline-flex h-8 w-9 items-center justify-center rounded-md transition-colors ${
              chatTheme === "instagram"
                ? "bg-primary/15 text-primary"
                : "text-muted-foreground hover:bg-accent hover:text-foreground"
            }`}
            aria-label="Ver estilo Instagram"
            title="Instagram"
          >
            <FaInstagram size={16} />
          </button>
        </div>
      </div>
    </div>
  );
}
