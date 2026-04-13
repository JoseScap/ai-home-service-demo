import { Channel, Conversation, Message } from "@/types/inbox";
import { ChannelBadge } from "./ChannelBadge";
import { Send, Paperclip, Mic } from "lucide-react";
import { useState, useRef, useEffect } from "react";

interface ChatPanelProps {
  conversation: Conversation | null;
  channelOverride?: Channel;
  onSendMessage: (text: string) => void;
  isTyping?: boolean;
  prefillText?: string;
  className?: string;
}

function TypingIndicator() {
  return (
    <div className="mb-2 ml-3 flex w-fit items-center gap-1 rounded-xl bg-bubble-incoming px-3 py-2">
      <span className="h-1.5 w-1.5 rounded-full bg-muted-foreground animate-pulse-dot" style={{ animationDelay: "0ms" }} />
      <span className="h-1.5 w-1.5 rounded-full bg-muted-foreground animate-pulse-dot" style={{ animationDelay: "200ms" }} />
      <span className="h-1.5 w-1.5 rounded-full bg-muted-foreground animate-pulse-dot" style={{ animationDelay: "400ms" }} />
    </div>
  );
}

function ChatBubble({ message }: { message: Message }) {
  const isAgent = message.sender === "agent";
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [rate, setRate] = useState(1);

  useEffect(() => {
    if (!audioRef.current) return;
    audioRef.current.playbackRate = rate;
  }, [rate]);

  const audioSrc = message.audio?.base64 ? `data:${message.audio.mime};base64,${message.audio.base64}` : null;

  const togglePlay = async () => {
    const el = audioRef.current;
    if (!el) return;
    if (el.paused) {
      await el.play();
      setIsPlaying(true);
    } else {
      el.pause();
      setIsPlaying(false);
    }
  };

  const handleEnded = () => setIsPlaying(false);

  return (
    <div className={`mb-2 flex animate-slide-up ${isAgent ? "justify-end" : "justify-start"}`}>
      <div
        className={`max-w-[75%] rounded-2xl px-3.5 py-2 text-sm leading-relaxed ${
          isAgent
            ? "rounded-br-md bg-bubble-outgoing text-bubble-outgoing-foreground"
            : "rounded-bl-md bg-bubble-incoming text-bubble-incoming-foreground"
        }`}
      >
        <p className="whitespace-pre-line">{message.text}</p>

        {isAgent && audioSrc ? (
          <div className="mt-2 flex items-center gap-2">
            <button
              onClick={togglePlay}
              className="flex h-8 w-8 items-center justify-center rounded-full bg-black/10 hover:bg-black/15"
              aria-label={isPlaying ? "Pausar audio" : "Reproducir audio"}
            >
              <span className="text-xs font-semibold">{isPlaying ? "II" : ">"}</span>
            </button>

            <div className="flex items-center gap-1">
              {[1, 1.5, 2].map((v) => (
                <button
                  key={v}
                  onClick={() => setRate(v)}
                  className={`h-7 rounded-md px-2 text-[11px] font-medium ${
                    rate === v ? "bg-black/15" : "bg-black/5 hover:bg-black/10"
                  }`}
                >
                  {v}x
                </button>
              ))}
            </div>

            <audio ref={audioRef} src={audioSrc} onEnded={handleEnded} />
          </div>
        ) : null}

        <span
          className={`mt-1 block text-[10px] ${
            isAgent ? "text-bubble-outgoing-foreground/60" : "text-muted-foreground"
          }`}
        >
          {message.timestamp}
        </span>
      </div>
    </div>
  );
}

export function ChatPanel({
  conversation,
  channelOverride,
  onSendMessage,
  isTyping,
  prefillText,
  className = "",
}: ChatPanelProps) {
  const [input, setInput] = useState("");
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [conversation?.messages.length]);

  useEffect(() => {
    if (!conversation) return;
    if (!prefillText) return;
    setInput(prefillText);
  }, [conversation?.id, prefillText]);

  const handleSend = () => {
    if (!input.trim()) return;
    onSendMessage(input.trim());
    setInput("");
  };

  if (!conversation) {
    return (
      <div className={`flex flex-1 items-center justify-center bg-surface-chat ${className}`}>
        <div className="text-center">
          <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-primary/10">
            <Send className="text-primary" size={24} />
          </div>
          <p className="text-sm text-muted-foreground">Elegi una conversacion para ver el detalle.</p>
        </div>
      </div>
    );
  }

  return (
    <div className={`flex flex-1 flex-col bg-surface-chat ${className}`}>
      <div className="flex items-center gap-3 border-b border-border bg-card px-5 py-3">
        <img src={conversation.avatar} alt="" className="h-8 w-8 rounded-full bg-muted" />
        <div className="flex-1">
          <div className="flex items-center gap-2">
            <span className="text-sm font-semibold text-foreground">{conversation.contactName}</span>
            <ChannelBadge channel={channelOverride ?? conversation.channel} showLabel size="md" />
          </div>
          <span className="text-[11px] text-muted-foreground">Activo ahora</span>
        </div>
      </div>

      <div ref={scrollRef} className="flex-1 overflow-y-auto scrollbar-thin p-4">
        {conversation.messages.map((msg) => (
          <ChatBubble key={msg.id} message={msg} />
        ))}
        {isTyping ? <TypingIndicator /> : null}
      </div>

      <div className="border-t border-border bg-card px-4 py-3">
        <div className="flex flex-wrap items-center gap-2">
          <button
            className="rounded-lg p-2 text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
            aria-label="Adjuntar archivo"
            title="Adjuntar archivo"
          >
            <Paperclip size={18} />
          </button>
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && handleSend()}
            placeholder="Escribi un mensaje..."
            disabled={!!isTyping}
            className="min-w-0 flex-1 rounded-lg border border-border bg-background px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-ring"
          />
          <button
            className="rounded-lg p-2 text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
            aria-label="Grabar audio"
            title="Grabar audio"
          >
            <Mic size={18} />
          </button>
          <button
            onClick={handleSend}
            disabled={!!isTyping}
            className="rounded-lg bg-primary p-2 text-primary-foreground transition-colors hover:bg-primary/90"
            aria-label="Enviar mensaje"
            title="Enviar mensaje"
          >
            <Send size={18} />
          </button>
        </div>
      </div>
    </div>
  );
}
