"use client";

import {useEffect,useMemo,useState} from "react";
import {Download,Search,Users} from "lucide-react";
import {Shell} from "@/components/shell";
import {api} from "@/lib/api";
import {useI18n} from "@/lib/i18n";

type Grade={id:string;student:string;email:string;assessment:string;attempt:number;score:number;submitted:string;status:string};

export default function Gradebook(){
  const {locale}=useI18n(),el=locale==="el";
  const [grades,setGrades]=useState<Grade[]>([]),[query,setQuery]=useState(""),[error,setError]=useState("");
  useEffect(()=>{api<Grade[]>("/api/instructor/grades").then(setGrades).catch(e=>setError((e as Error).message))},[]);
  const visible=useMemo(()=>grades.filter(x=>`${x.student} ${x.email} ${x.id}`.toLowerCase().includes(query.toLowerCase())),[grades,query]);
  const average=grades.length?Math.round(grades.reduce((sum,x)=>sum+x.score,0)/grades.length):0;
  function exportCsv(){
    const rows=[["Student ID","Student","Email","Assessment","Attempt","Score","Submitted"],...visible.map(x=>[x.id,x.student,x.email,x.assessment,String(x.attempt),String(x.score),x.submitted])];
    const csv="\uFEFF"+rows.map(row=>row.map(v=>`"${v.replaceAll('"','""')}"`).join(",")).join("\r\n");
    const url=URL.createObjectURL(new Blob([csv],{type:"text/csv;charset=utf-8"}));const a=document.createElement("a");a.href=url;a.download="hua-assess-grades.csv";a.click();URL.revokeObjectURL(url);
  }
  return <Shell><div className="flex flex-wrap items-end justify-between gap-4"><div><div className="text-xs font-bold uppercase tracking-widest text-hua">{el?"Αποτελέσματα μαθημάτων":"Course results"}</div><h1 className="mt-2 text-3xl font-bold">{el?"Βαθμολόγιο φοιτητών":"Student gradebook"}</h1><p className="mt-2 text-slate-500">{el?"Συγκεντρωτική εικόνα όλων των υποβολών και βαθμών.":"A consolidated view of every submission and grade."}</p></div><button onClick={exportCsv} disabled={!visible.length} className="flex items-center gap-2 rounded-lg bg-hua px-4 py-2.5 text-sm font-bold text-white disabled:opacity-50"><Download size={17}/>{el?"Εξαγωγή CSV":"Export CSV"}</button></div>
  {error&&<div className="mt-5 rounded-lg bg-red-50 p-4 text-red-700">{error}</div>}
  <div className="mt-6 grid gap-4 sm:grid-cols-3"><Stat label={el?"Φοιτητές":"Students"} value={String(grades.length)}/><Stat label={el?"Μέσος βαθμός":"Average grade"} value={`${average}%`}/><Stat label={el?"Ολοκληρωμένες υποβολές":"Completed submissions"} value={String(grades.length)}/></div>
  <section className="mt-6 overflow-hidden rounded-xl border bg-white dark:bg-slate-900"><div className="flex flex-wrap items-center justify-between gap-3 border-b p-4"><h2 className="flex items-center gap-2 font-bold"><Users size={19} className="text-hua"/>{el?"Όλοι οι φοιτητές":"All students"}</h2><label className="flex items-center gap-2 rounded-lg border px-3 py-2"><Search size={17} className="text-slate-400"/><input value={query} onChange={e=>setQuery(e.target.value)} className="w-52 bg-transparent text-sm outline-none" placeholder={el?"Αναζήτηση...":"Search..."}/></label></div><div className="overflow-x-auto"><table className="w-full min-w-[850px] text-left text-sm"><thead className="bg-slate-50 text-xs uppercase text-slate-500 dark:bg-slate-800"><tr><th className="p-4">{el?"Φοιτητής":"Student"}</th><th className="p-4">ID</th><th className="p-4">{el?"Αξιολόγηση":"Assessment"}</th><th className="p-4">{el?"Προσπάθεια":"Attempt"}</th><th className="p-4">{el?"Υποβολή":"Submitted"}</th><th className="p-4">{el?"Βαθμός":"Grade"}</th></tr></thead><tbody>{visible.map(x=><tr key={`${x.id}-${x.attempt}`} className="border-t"><td className="p-4"><div className="font-semibold">{x.student}</div><div className="text-xs text-slate-500">{x.email}</div></td><td className="p-4 text-slate-500">{x.id}</td><td className="p-4">{x.assessment}</td><td className="p-4">#{x.attempt}</td><td className="p-4">{new Date(x.submitted).toLocaleString(locale==="el"?"el-GR":"en-GB")}</td><td className="p-4"><span className={`rounded-full px-3 py-1 font-bold ${x.score>=85?"bg-emerald-50 text-emerald-700":x.score>=70?"bg-blue-50 text-blue-700":"bg-amber-50 text-amber-800"}`}>{x.score}%</span></td></tr>)}</tbody></table></div></section></Shell>
}
function Stat({label,value}:{label:string;value:string}){return <article className="rounded-xl border bg-white p-5 dark:bg-slate-900"><div className="text-3xl font-bold">{value}</div><div className="mt-1 text-sm text-slate-500">{label}</div></article>}
