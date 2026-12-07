"use client";

import Image from "next/image";
import Link from "next/link";
import {useState} from "react";
import {useI18n} from "@/lib/i18n";
import {
  traceArchive, wiresharkCredit, wiresharkLabs, wiresharkQuestionCount, wiresharkSource, type SourceQuestion,
} from "@/lib/wireshark-library";

export default function WiresharkLibrary() {
  const {locale, setLocale, t} = useI18n();
  const el = locale === "el";
  const [query, setQuery] = useState("");
  const [preview, setPreview] = useState<{lab: string; question: SourceQuestion}>();
  const search = query.trim().toLowerCase();
  const labs = wiresharkLabs.filter(lab => `${lab.title} ${lab.titleEl}`.toLowerCase().includes(search));

  return (
    <main className="min-h-screen">
      <header className="bg-navy text-white">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-4 px-5 py-5">
          <Link href="/" aria-label="HUA Assess">
            <Image src="/hua-logo-white.png" alt={t("university")} width={190} height={62} className="h-auto w-44" priority />
          </Link>
          <button type="button" className="rounded-lg border border-white/40 px-4 py-2 text-sm font-medium"
            onClick={() => setLocale(el ? "en" : "el")}>{t("language")}</button>
        </div>
      </header>
      <div className="mx-auto max-w-5xl px-5 py-8 sm:py-12">
        <h1 className="text-3xl font-bold">{el ? "Βιβλιοθήκη εργαστηρίων Wireshark" : "Wireshark lab library"}</h1>
        <p className="mt-3 text-slate-600 dark:text-slate-300">{el
          ? `${wiresharkQuestionCount} αριθμημένες ερωτήσεις από ${wiresharkLabs.length} εργαστήρια των Kurose & Ross. Κάθε σύνδεσμος ανοίγει τη σελίδα της πρωτότυπης εκφώνησης.`
          : `${wiresharkQuestionCount} numbered questions across ${wiresharkLabs.length} Kurose & Ross labs. Each question link opens the original PDF at its page.`}</p>
        <div className="mt-4 flex flex-wrap gap-x-5 gap-y-2 text-sm">
          <a className="font-semibold text-hua underline dark:text-blue-300" href={wiresharkSource}>
            {el ? "Επίσημη πηγή και εκδόσεις" : "Official source and editions"}
          </a>
          <a className="font-semibold text-hua underline dark:text-blue-300" href={traceArchive}>
            {el ? "Αρχεία καταγραφής 9ης έκδοσης (ZIP)" : "9th edition packet traces (ZIP)"}
          </a>
        </div>
        <label className="mb-5 mt-7 block max-w-sm text-sm font-semibold">
          {el ? "Αναζήτηση εργαστηρίου" : "Find a lab"}
          <input type="search" value={query} onChange={event => setQuery(event.target.value)}
            placeholder={el ? "π.χ. DNS ή Wi-Fi" : "e.g. DNS or Wi-Fi"}
            className="mt-2 w-full rounded-lg border bg-white px-3 py-2.5 dark:bg-slate-900" />
        </label>
        {labs.length === 0 && <p role="status">{el ? "Δεν βρέθηκε εργαστήριο." : "No matching labs."}</p>}
        <div className="space-y-3">
          {labs.map(lab => (
            <details key={lab.slug} className="rounded-xl border bg-white dark:bg-slate-900">
              <summary className="cursor-pointer rounded-xl px-5 py-4 font-semibold">
                <span className="ml-1">{el ? lab.titleEl : lab.title}</span>
                <span className="ml-3 text-sm font-normal text-slate-500">
                  v{lab.version} · {lab.questions.length} {el ? "ερωτήσεις" : "questions"}
                </span>
              </summary>
              <div className="border-t px-5 pb-5 pt-4">
                <a className="text-sm font-semibold text-hua underline dark:text-blue-300" href={lab.pdf} target="_blank" rel="noreferrer">
                  {el ? "Ολόκληρο το εργαστήριο (PDF)" : "Full lab (PDF)"}
                </a>
                <ul className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-5">
                  {lab.questions.map(question => (
                    <li key={question.id}>
                      <button type="button" aria-pressed={preview?.question.id === question.id}
                        onClick={() => setPreview({lab: lab.slug, question})}
                        className="block w-full rounded-lg border px-3 py-2 text-left text-sm hover:border-hua aria-pressed:border-hua aria-pressed:bg-blue-50 dark:aria-pressed:bg-slate-800">
                        <span className="block font-semibold">{el ? "Ερώτηση" : "Question"} {question.number}</span>
                        <span className="text-slate-500">{el ? "σελ." : "p."} {question.page}</span>
                      </button>
                    </li>
                  ))}
                </ul>
                {preview?.lab === lab.slug && <section className="mt-4 rounded-lg border p-3" aria-live="polite">
                  <div className="mb-3 flex flex-wrap items-center justify-between gap-3 text-sm">
                    <a href={preview.question.href} target="_blank" rel="noreferrer"
                      className="font-semibold text-hua underline dark:text-blue-300">
                      {el ? "Άνοιγμα πρωτότυπης εκφώνησης σε νέα καρτέλα" : "Open original question in a new tab"}
                    </a>
                    <button type="button" onClick={() => setPreview(undefined)} className="rounded border px-3 py-1.5">
                      {el ? "Κλείσιμο προεπισκόπησης" : "Close preview"}
                    </button>
                  </div>
                  <iframe key={preview.question.id} src={preview.question.href}
                    title={`${el ? lab.titleEl : lab.title} · ${el ? "Ερώτηση" : "Question"} ${preview.question.number}`}
                    loading="lazy" referrerPolicy="no-referrer" className="h-[65vh] w-full rounded border" />
                </section>}
              </div>
            </details>
          ))}
        </div>
        <footer className="mt-8 border-t pt-4 text-sm text-slate-500">
          {wiresharkCredit} {el ? "Πηγή: Computer Networking: A Top-Down Approach, Wireshark Labs." : "Source: Computer Networking: A Top-Down Approach, Wireshark Labs."}
        </footer>
      </div>
    </main>
  );
}
