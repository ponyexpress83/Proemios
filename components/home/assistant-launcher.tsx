"use client";
import { useRef, useState } from "react";
import dynamic from "next/dynamic";
import { MessageSquareText } from "lucide-react";

const QuoteAssistant = dynamic(() => import("@/components/editorial/quote-assistant"), { ssr: false });

/** L’assistente conversazionale del preventivo: chi preferisce descrivere il libro a parole. Nessun dato inviato. */
export function AssistantLauncher() {
  const [open, setOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const opener = useRef<HTMLButtonElement | null>(null);
  return (
    <>
      <button
        ref={opener}
        type="button"
        className="hp-btn hp-btn--outline"
        onClick={() => {
          setMounted(true);
          setOpen(true);
        }}
      >
        <MessageSquareText size={18} aria-hidden /> Descrivilo a parole
      </button>
      {mounted && <QuoteAssistant open={open} onOpenChange={setOpen} returnFocusRef={opener} />}
    </>
  );
}
