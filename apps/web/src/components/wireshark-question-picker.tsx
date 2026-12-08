"use client";

import {useEffect, useRef, useState} from "react";
import type {Question} from "@/lib/classroom-model";
import {maxAssessmentQuestions, wiresharkCredit, wiresharkLabs, wiresharkQuestionCount, wiresharkSource} from "@/lib/wireshark-library";
import {useI18n} from "@/lib/i18n";

type PickerProps = {
  custom?: Question[];
  initial?: string[];
  browsingOnly?: boolean;
};

const official = wiresharkLabs.flatMap(lab => lab.questions.map(question => ({lab, question})));
const input = "mt-2 block w-full rounded-lg border bg-transparent px-3 py-2.5";
const action = "rounded-lg border px-3 py-2 text-sm font-medium hover:border-hua focus-visible:outline focus-visible:outline-2 focus-visible:outline-hua disabled:opacity-50";
const link = "font-medium text-hua underline dark:text-blue-300";

export function QuestionPicker({custom = [], initial = [], browsingOnly = false}: PickerProps) {
  const {locale} = useI18n();
  const el = locale === "el";
  const t = (elText: string, enText: string) => el ? elText : enText;
  const [selected, setSelected] = useState(initial);
  const [category, setCategory] = useState(() => {
    const first = official.find(({question}) => question.id === initial[0]);
    return first?.lab.slug ?? (initial.length && custom.length ? "custom" : wiresharkLabs[0].slug);
  });
  const [previewId, setPreviewId] = useState<string>();
  const previewRegion = useRef<HTMLElement>(null);

  useEffect(() => {
    if (previewId && previewRegion.current) {
      previewRegion.current.focus({preventScroll: true});
      previewRegion.current.scrollIntoView({block: "nearest"});
    }
  }, [previewId]);

  const labTitle = (lab: (typeof wiresharkLabs)[number]) => t(lab.titleEl, lab.title);
  const questionTitle = (number: number) => t(`Ερώτηση ${number}`, `Question ${number}`);
  const activeLab = wiresharkLabs.find(lab => lab.slug === category);
  const preview = previewId ? official.find(({question}) => question.id === previewId) : undefined;
  const officialOptions = category === "selected"
    ? official.filter(({question}) => selected.includes(question.id))
    : official.filter(({lab}) => lab.slug === category);
  const customOptions = category === "custom" ? custom : custom.filter(question => selected.includes(question.id));
  const unknown = selected.filter(id => !official.some(({question}) => question.id === id) &&
    !custom.some(question => question.id === id));

  function toggle(id: string) {
    setSelected(current => current.includes(id) ? current.filter(value => value !== id) :
      current.length < maxAssessmentQuestions ? [...current, id] : current);
  }

  return <section aria-label={t("Κατάλογος ερωτήσεων Wireshark", "Wireshark question catalog")} className="space-y-4 rounded-xl border p-4 sm:p-5">
    <div>
      <h2 className="text-lg font-bold">{browsingOnly ? t("Επίσημες ερωτήσεις Wireshark", "Official Wireshark questions") :
        t("Επιλογή ερωτήσεων", "Select questions")}</h2>
      <p className="mt-1 text-sm text-slate-500">{t(
        `${wiresharkQuestionCount} ερωτήσεις σε ${wiresharkLabs.length} κατηγορίες εργαστηρίων`,
        `${wiresharkQuestionCount} questions across ${wiresharkLabs.length} lab categories`,
      )}</p>
    </div>
    <div className="flex flex-wrap items-end gap-3">
      <label className="min-w-0 flex-1 text-sm font-semibold">
        {t("Κατηγορία εργαστηρίου", "Lab category")}
        <select className={input} value={category} onChange={event => {
          setCategory(event.target.value);
          setPreviewId(undefined);
        }}>
          {!browsingOnly && <option value="selected">{t("Όλες οι επιλεγμένες", "All selected")} ({selected.length})</option>}
          {!browsingOnly && custom.length > 0 && <option value="custom">{t("Ερωτήσεις της τάξης", "Classroom questions")} ({custom.length})</option>}
          <optgroup label="Kurose & Ross">
            {wiresharkLabs.map(lab => <option key={lab.slug} value={lab.slug}>{labTitle(lab)} ({lab.questions.length})</option>)}
          </optgroup>
        </select>
      </label>
      {!browsingOnly && <p className="py-2 text-sm font-semibold tabular-nums" aria-live="polite">
        {selected.length}/{maxAssessmentQuestions} {t("επιλεγμένες", "selected")}
      </p>}
    </div>
    {!browsingOnly && activeLab && <p className="text-sm text-slate-500">
      {t("Επίσημες εκφωνήσεις · χειροκίνητη βαθμολόγηση", "Official prompts · manual grading")}
    </p>}
    {!browsingOnly && selected.map(id => <input key={id} type="hidden" name="question" value={id} />)}
    {!browsingOnly && category === "selected" && selected.length === 0 && <p className="rounded-lg border border-dashed p-4 text-sm">
      {t("Επιλέξτε ερωτήσεις από μία ή περισσότερες κατηγορίες.", "Select questions from one or more categories.")}
    </p>}
    {unknown.map(id => <button key={id} type="button" className={action} onClick={() => toggle(id)}>
      {t("Αφαίρεση μη διαθέσιμης ερώτησης", "Remove unavailable question")}
    </button>)}
    {officialOptions.length > 0 && <ul className="grid gap-2 sm:grid-cols-2">
      {officialOptions.map(({lab, question}) => {
        const label = category === "selected" ? `${labTitle(lab)} · ${questionTitle(question.number)}` : questionTitle(question.number);
        const checked = selected.includes(question.id);
        return <li key={question.id} className={`flex min-w-0 flex-wrap items-center justify-between gap-2 rounded-lg border px-3 py-2 text-sm ${checked ? "border-hua bg-blue-50 dark:bg-slate-800" : ""}`}>
          {browsingOnly ? <span className="font-medium">{label}</span> :
            <label className="flex min-w-0 flex-1 cursor-pointer items-start gap-2 font-medium">
              <input type="checkbox" className="mt-1" checked={checked}
                disabled={!checked && selected.length >= maxAssessmentQuestions} onChange={() => toggle(question.id)} />
              <span>{label}</span>
            </label>}
          <button type="button" className={action} aria-pressed={previewId === question.id}
            aria-label={t(`Προβολή εκφώνησης · ${labTitle(lab)} · ${questionTitle(question.number)}`,
              `Preview prompt · ${labTitle(lab)} · ${questionTitle(question.number)}`)}
            onClick={() => setPreviewId(question.id)}>{t("Εκφώνηση", "Prompt")}</button>
        </li>;
      })}
    </ul>}
    {!browsingOnly && customOptions.map(question => <label key={question.id} className="flex items-start gap-2 rounded-lg border p-3 text-sm">
      <input type="checkbox" className="mt-1" checked={selected.includes(question.id)}
        disabled={!selected.includes(question.id) && selected.length >= maxAssessmentQuestions} onChange={() => toggle(question.id)} />
      <span>{t(question.promptEl, question.promptEn || question.promptEl)}
        <span className="mt-1 block text-slate-500">{question.chapter}</span>
      </span>
    </label>)}
    {preview && <section ref={previewRegion} tabIndex={-1} aria-label={t("Προεπισκόπηση εκφώνησης", "Question preview")}
      className="space-y-3 rounded-lg border p-3">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="font-semibold">{labTitle(preview.lab)} · {questionTitle(preview.question.number)}</h3>
          <a className={link} href={preview.question.href} target="_blank" rel="noreferrer">
            {t("Άνοιγμα επίσημου PDF", "Open official PDF")} · {t("σελίδα", "page")} {preview.question.page}
          </a>
        </div>
        <button type="button" className={action} onClick={() => setPreviewId(undefined)}>{t("Κλείσιμο", "Close")}</button>
      </div>
      <iframe key={preview.question.id} className="h-[56vh] w-full rounded border" referrerPolicy="no-referrer"
        title={`${labTitle(preview.lab)} · ${questionTitle(preview.question.number)}`} src={preview.question.href} />
    </section>}
    <p className="text-xs text-slate-500">
      <a href={wiresharkSource} className={link} target="_blank" rel="noreferrer">{t("Επίσημη πηγή Kurose & Ross", "Official Kurose & Ross source")}</a>
      {" · "}{wiresharkCredit}
    </p>
  </section>;
}
