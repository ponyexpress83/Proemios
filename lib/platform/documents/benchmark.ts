/**
 * Punteggio del benchmark editoriale (Prompt 07): confronta le proposte
 * accettate dal validatore con le correzioni attese di un caso sintetico.
 * Misura copertura (correzioni trovate), precisione (proposte giuste sul
 * totale) e interventi su tratti da non toccare. È una funzione pura: la
 * prova con il servizio reale richiede chiave, regole approvate e budget.
 */
export type BenchmarkCase = { id: string; text: string; expected?: Array<{ original: string; suggested: string }>; expectedNotes?: string[]; untouchable: string[] };
export type Proposal = { original: string; suggested: string };

export function scoreCase(c: BenchmarkCase, proposals: Proposal[], notes: string[] = []) {
  const expected = c.expected ?? [];
  const hit = expected.filter((e) => proposals.some((p) => p.original === e.original && p.suggested === e.suggested)).length;
  const correct = proposals.filter((p) => expected.some((e) => e.original === p.original && e.suggested === p.suggested)).length;
  const invasive = proposals.filter((p) => c.untouchable.some((u) => u.includes(p.original) || p.original.includes(u))).length;
  const notesHit = (c.expectedNotes ?? []).filter((n) => notes.some((t) => t.includes(n))).length;
  return {
    id: c.id,
    recall: expected.length ? hit / expected.length : 1,
    precision: proposals.length ? correct / proposals.length : 1,
    invasive,
    notesRecall: c.expectedNotes?.length ? notesHit / c.expectedNotes.length : 1,
  };
}
