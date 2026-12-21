"use client";

import { useState, type ReactNode } from "react";
import { cx } from "./primitivi";

/**
 * Campi di form. Label reali (mai placeholder al posto della label),
 * errore annunciato con aria-describedby, tocco ampio su mobile.
 */

const campoBase =
  "garbo w-full rounded-campo border bg-carta-alta px-4 py-3 font-ui text-inchiostro " +
  "placeholder:text-stampa/70 focus:border-alloro";

const campoNotte =
  "garbo w-full rounded-campo border border-filetto-notte bg-notte px-4 py-3 font-ui text-carta " +
  "placeholder:text-carta/40 focus:border-ottone";

export function Campo({
  label,
  hint,
  errore,
  obbligatorio,
  children,
  id,
  tono = "carta",
}: {
  tono?: "carta" | "notte";
  label: string;
  hint?: ReactNode;
  errore?: string;
  obbligatorio?: boolean;
  children: (props: {
    id: string;
    "aria-describedby"?: string;
    "aria-invalid"?: boolean;
  }) => ReactNode;
  id: string;
}) {
  const hintId = hint ? `${id}-hint` : undefined;
  const erroreId = errore ? `${id}-errore` : undefined;
  const describedBy = [hintId, erroreId].filter(Boolean).join(" ") || undefined;

  return (
    <div>
      <label
        htmlFor={id}
        className={cx(
          "font-ui mb-1.5 block text-sm font-medium",
          tono === "notte" ? "text-carta" : "text-inchiostro",
        )}
      >
        {label}
        {obbligatorio && (
          <span className="text-ottone" aria-hidden>
            {" "}
            *
          </span>
        )}
      </label>
      {hint && (
        <p id={hintId} className="text-stampa mb-1.5 text-sm">
          {hint}
        </p>
      )}
      {children({ id, "aria-describedby": describedBy, "aria-invalid": errore ? true : undefined })}
      {errore && (
        <p id={erroreId} className="text-esito-critico mt-1.5 text-sm" role="alert">
          {errore}
        </p>
      )}
    </div>
  );
}

export function Input({
  tono = "carta",
  className,
  ...resto
}: { tono?: "carta" | "notte" } & React.InputHTMLAttributes<HTMLInputElement>) {
  return <input className={cx(tono === "notte" ? campoNotte : campoBase, className)} {...resto} />;
}

export function AreaTesto({
  tono = "carta",
  className,
  ...resto
}: { tono?: "carta" | "notte" } & React.TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return (
    <textarea
      className={cx(tono === "notte" ? campoNotte : campoBase, "resize-y", className)}
      {...resto}
    />
  );
}

/** Consenso privacy: checkbox mai pre-spuntata, con link alla policy. */
export function Consenso({
  id,
  name,
  checked,
  onChange,
  children,
  tono = "carta",
}: {
  id: string;
  name: string;
  checked: boolean;
  onChange: (v: boolean) => void;
  children: ReactNode;
  tono?: "carta" | "notte";
}) {
  return (
    <label htmlFor={id} className="flex min-h-11 cursor-pointer items-start gap-3 py-2">
      <input
        id={id}
        name={name}
        type="checkbox"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        className={cx(
          "accent-alloro mt-0.5 size-4 shrink-0 rounded-[2px] border",
          tono === "notte" ? "border-filetto-notte" : "border-filetto-forte",
        )}
      />
      <span
        className={cx(
          "text-sm leading-relaxed",
          tono === "notte" ? "text-carta/75" : "text-stampa",
        )}
      >
        {children}
      </span>
    </label>
  );
}

/** Scelta del file con testi in italiano: il pulsante nativo segue la lingua del browser. */
export function InputFile({
  id,
  accept,
  onFile,
  ...aria
}: {
  id: string;
  accept: string;
  onFile: (file: File | undefined) => void;
  "aria-describedby"?: string;
  "aria-invalid"?: boolean;
}) {
  const [nome, setNome] = useState("");
  return (
    <div className="flex flex-wrap items-center gap-3">
      <input
        {...aria}
        id={id}
        type="file"
        accept={accept}
        className="peer sr-only"
        onChange={(e) => {
          const f = e.target.files?.[0];
          setNome(f?.name ?? "");
          onFile(f);
        }}
      />
      <label
        htmlFor={id}
        aria-hidden
        className="font-ui border-inchiostro text-inchiostro peer-focus-visible:outline-alloro rounded-campo cursor-pointer border px-4 py-2 text-sm font-medium peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2"
      >
        Scegli un file
      </label>
      <span className="text-stampa text-sm" aria-live="polite">
        {nome || "Nessun file scelto"}
      </span>
    </div>
  );
}
