"use client";
import {useEffect,useState,useCallback} from "react";
import {platformApi} from "@/components/platform/workspace";

type Status={material:{size:number;expiresAt:string;reviewedAt:string|null;wordCount:number|null;expired:boolean;reviewerId?:string|null}|null;uploadReady:boolean;canAssign:boolean;canReview:boolean;canDelete:boolean;editors:{id:string;name:string}[]};
export function QuoteMaterials({quoteId,staff=false,onChange}:{quoteId:string;staff?:boolean;onChange?:()=>void}){
  const [data,setData]=useState<Status|null>(null),[error,setError]=useState(""),[busy,setBusy]=useState(false),[rights,setRights]=useState(false),[file,setFile]=useState<File|null>(null),[reviewer,setReviewer]=useState(""),[words,setWords]=useState("");
  const endpoint=`quotes/${quoteId}/materials`;
  const refresh=useCallback(async()=>{setData(await platformApi<Status>(endpoint));},[endpoint]);
  useEffect(()=>{void refresh().catch((e:Error)=>setError(e.message));},[refresh]);
  async function run(action:()=>Promise<unknown>){setBusy(true);setError("");try{await action();await refresh();onChange?.();}catch(e){setError((e as Error).message);}finally{setBusy(false);}}
  return <section className="workspace-card">
    <h2>{staff?"Valutazione editoriale riservata":"Condividi il manoscritto in area riservata"}</h2>
    {!staff&&<p>Il documento serve esclusivamente a verificare il lavoro editoriale e il preventivo. Non viene inserito nel CRM né inviato all’AI. Puoi chiedere una valutazione senza caricarlo subito, oppure rimuoverlo. La copia di valutazione è separata dai materiali del futuro lavoro.</p>}
    {error&&<p role="alert" className="platform-error">{error}</p>}
    {!data&&!error&&<p role="status">Verifica disponibilità…</p>}
    {data?.material&&<><p>{data.material.expired?"Documento scaduto, non più accessibile":data.material.reviewedAt?"Documento valutato":"Documento ricevuto, in attesa di valutazione"} · {Math.ceil(data.material.size/1024)} KB{data.material.wordCount? ` · ${data.material.wordCount.toLocaleString("it-IT")} parole verificate`:""}</p><p>Scadenza della copia: {new Date(data.material.expiresAt).toLocaleDateString("it-IT")}</p><div className="author-approval">{!data.material.expired&&<a className="author-text-link" href={`/api/platform/${endpoint}?download=1`}>Scarica il documento</a>}{data.canDelete&&<button type="button" className="author-text-link" disabled={busy} onClick={()=>{if(window.confirm("Eliminare la copia del manoscritto?"))void run(()=>platformApi(endpoint,"DELETE"));}}>Rimuovi documento</button>}</div></>}
    {!staff&&data?.uploadReady&&!data.material&&<form className="author-upload" onSubmit={e=>{e.preventDefault();if(!file||!rights)return;void run(async()=>{const form=new FormData();form.append("file",file);form.append("rights","true");const r=await fetch(`/api/platform/${endpoint}`,{method:"POST",body:form,credentials:"same-origin",referrerPolicy:"same-origin"});if(!r.ok){const result=await r.json().catch(()=>({}));throw new Error(result.errore??result.message??result.error??"Caricamento non riuscito.");}setFile(null);setRights(false);});}}>
      <label>Documento (TXT, DOCX o PDF, massimo 4 MB)<input type="file" accept=".txt,.docx,.pdf" required onChange={e=>setFile(e.currentTarget.files?.[0]??null)}/></label>
      <label><input type="checkbox" checked={rights} onChange={e=>setRights(e.currentTarget.checked)} required/> Sono autorizzato a condividere il documento per la valutazione richiesta. Ho letto l’<a href="/privacy" target="_blank" rel="noopener">informativa sul trattamento</a>.</label>
      <button className="author-cta" type="submit" disabled={busy||!rights||!file}>Invia per il preventivo definitivo</button>
    </form>}
    {!staff&&data&&!data.uploadReady&&!data.material&&<p>Il caricamento non è disponibile per questa proposta. Puoi richiedere la valutazione direttamente al team.</p>}
    {staff&&data?.material&&!data.material.expired&&data.canReview&&<div className="author-upload">
       {data.canAssign&&<form onSubmit={e=>{e.preventDefault();void run(()=>platformApi(endpoint,"PATCH",{action:"assign",reviewerId:reviewer}));}}><label>Assegna a un editor<select required value={reviewer} onChange={e=>setReviewer(e.target.value)}><option value="">Seleziona</option>{data.editors.map(x=><option key={x.id} value={x.id}>{x.name}</option>)}</select></label><button className="author-cta" disabled={busy||!reviewer}>Assegna</button></form>}
       <form onSubmit={e=>{e.preventDefault();void run(()=>platformApi(endpoint,"PATCH",{action:"review",wordCount:Number(words)}));}}><label>Parole effettivamente verificate<input type="number" min={1} max={10000000} required value={words} onChange={e=>setWords(e.target.value)}/></label><button className="author-cta" disabled={busy||!words}>Conferma valutazione</button></form>
       <p>Il prezzo definitivo va aggiornato nella proposta commerciale in base alle quantità verificate.</p>
    </div>}
  </section>;
}
