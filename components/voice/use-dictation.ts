"use client";

import { useCallback, useEffect, useRef, useState } from "react";

type Recognition = {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  start(): void;
  stop(): void;
  onresult:
    ((event: { results: ArrayLike<{ [key: number]: { transcript: string } }> }) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
};
type RecognitionClass = (new () => Recognition) & {
  /** Chrome 139+: dice se il riconoscimento può avvenire sul dispositivo, senza inviare l'audio. */
  available?: (o: { langs: string[]; processLocally: boolean }) => Promise<string>;
};
type SpeechWindow = Window & {
  SpeechRecognition?: RecognitionClass;
  webkitSpeechRecognition?: RecognitionClass;
};

/**
 * Interruttore della dettatura (spenta per impostazione predefinita):
 * - non impostato o "0": nessun microfono, resta il campo di testo;
 * - "locale": solo se il browser riconosce l'italiano sul dispositivo (l'audio non lascia il computer);
 * - "1": anche con il servizio vocale del browser (in Chrome l'audio va ai server di Google),
 *   da attivare solo dopo aver aggiornato l'informativa.
 */
export function dictationMode(value = process.env.NEXT_PUBLIC_DETTATURA): "off" | "locale" | "browser" {
  return value === "locale" ? "locale" : value === "1" ? "browser" : "off";
}

/** Audio solo su richiesta. Il testo resta modificabile prima della conferma. */
export function useDictation(onTranscript: (text: string) => void) {
  const [supported, setSupported] = useState(false);
  const [listening, setListening] = useState(false);
  const [local, setLocal] = useState(false);
  const [error, setError] = useState("");
  const recognition = useRef<Recognition | null>(null);
  // Se in pochi secondi non arriva niente (microfono muto o assente) si chiude
  // la dettatura con un messaggio, invece di restare su «microfono attivo».
  const silence = useRef<ReturnType<typeof setTimeout> | null>(null);
  const clearSilence = () => {
    if (silence.current) clearTimeout(silence.current);
    silence.current = null;
  };
  const callback = useRef(onTranscript);
  useEffect(() => {
    callback.current = onTranscript;
  }, [onTranscript]);
  const stop = useCallback(() => {
    clearSilence();
    const r = recognition.current;
    recognition.current = null;
    if (r) {
      r.onresult = null;
      r.onerror = null;
      r.onend = null;
      r.stop();
    }
    setListening(false);
  }, []);
  useEffect(() => {
    const w = window as SpeechWindow;
    const API = w.SpeechRecognition || w.webkitSpeechRecognition;
    const mode = dictationMode();
    if (API && mode === "browser") setSupported(true);
    if (API && mode !== "off" && API.available) {
      API.available({ langs: ["it-IT"], processLocally: true })
        .then((state) => {
          if (state !== "available") return;
          setLocal(true);
          setSupported(true);
        })
        .catch(() => {});
    }
    return () => {
      clearSilence();
      const r = recognition.current;
      if (r) {
        r.onresult = null;
        r.onerror = null;
        r.onend = null;
        r.stop();
      }
    };
  }, []);
  function toggle() {
    if (listening) {
      stop();
      return;
    }
    const w = window as SpeechWindow;
    const API = w.SpeechRecognition || w.webkitSpeechRecognition;
    if (!API) {
      setError("La dettatura non è disponibile in questo browser. Puoi continuare scrivendo.");
      return;
    }
    stop();
    const r = new API();
    r.lang = "it-IT";
    if (local) (r as Recognition & { processLocally?: boolean }).processLocally = true;
    r.continuous = false;
    r.interimResults = false;
    r.onresult = (e) => {
      clearSilence();
      callback.current(
        Array.from(e.results)
          .map((result) => result[0]?.transcript || "")
          .join(" "),
      );
    };
    r.onerror = (e) => {
      setError(
        e.error === "not-allowed"
          ? "Il microfono non è autorizzato. Puoi continuare scrivendo."
          : "Non ho ricevuto una dettatura. Riprova o scrivi il testo.",
      );
      clearSilence();
      setListening(false);
    };
    r.onend = () => {
      clearSilence();
      recognition.current = null;
      setListening(false);
    };
    recognition.current = r;
    setError("");
    try {
      r.start();
      setListening(true);
      silence.current = setTimeout(() => {
        stop();
        setError("Non ho sentito niente. Controlla il microfono o scrivi il testo.");
      }, 12_000);
    } catch {
      stop();
      setError("Il microfono non è disponibile. Puoi continuare scrivendo.");
    }
  }
  return { supported, local, listening, error, toggle, stop, clearError: () => setError("") };
}
