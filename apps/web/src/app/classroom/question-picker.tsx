"use client";

import {useState} from "react";
import type {Question} from "@/lib/classroom-model";
import {wiresharkLabs} from "@/lib/wireshark-library";
import {field, useCopy} from "./ui";

export function QuestionPicker({custom, initial}: {custom: Question[]; initial?: string[]}) {
  const t = useCopy();
  const [bank, setBank] = useState(custom.length ? "custom" : wiresharkLabs[0].slug);
  const [selected, setSelected] = useState(initial ?? []);
  const lab = wiresharkLabs.find(lab => lab.slug === bank);
  const options = lab
    ? lab.questions.map(question => ({
      id: question.id, label: `${t("Ερώτηση", "Question")} ${question.number}`, href: question.href,
    }))
    : custom.map(question => ({id: question.id, label: t(question.promptEl, question.promptEn || question.promptEl), href: undefined}));

  function toggle(id: string) {
    setSelected(current => current.includes(id) ? current.filter(value => value !== id) :
      current.length < 40 ? [...current, id] : current);
  }

  return <fieldset className="space-y-3 rounded-lg border p-3">
    <legend className="px-1 text-sm font-medium">{t("Επιλέξτε ερωτήσεις", "Select questions")}</legend>
    <label className="block text-sm">{t("Βιβλιοθήκη / εργαστήριο", "Library / lab")}
      <select className={field} value={bank} onChange={event => setBank(event.target.value)}>
        <option value="custom">{t("Ερωτήσεις της τάξης", "Classroom questions")}</option>
        <optgroup label="Kurose & Ross">
          {wiresharkLabs.map(lab => <option key={lab.slug} value={lab.slug}>{t(lab.titleEl, lab.title)} ({lab.questions.length})</option>)}
        </optgroup>
      </select>
    </label>
    <p className="text-sm text-slate-500">
      {selected.length}/40 {t("επιλεγμένες", "selected")}
      {lab && <> · {t("Χειροκίνητη βαθμολόγηση, 10 μονάδες ανά ερώτηση", "Manual grading, 10 points per question")}</>}
    </p>
    {selected.map(id => <input key={id} type="hidden" name="question" value={id} />)}
    {selected.filter(id => !custom.some(question => question.id === id) &&
      !wiresharkLabs.some(lab => lab.questions.some(question => question.id === id))).map(id =>
      <button key={id} type="button" className="block text-sm text-red-600 underline" onClick={() => toggle(id)}>
        {t("Αφαίρεση μη διαθέσιμης ερώτησης", "Remove unavailable question")}
      </button>)}
    <div className="max-h-60 space-y-2 overflow-auto">
      {options.map(question => (
        <div key={question.id} className="flex items-start justify-between gap-2 text-sm">
          <label className="flex items-start gap-2">
            <input type="checkbox" className="mt-1" checked={selected.includes(question.id)}
              disabled={selected.length >= 40 && !selected.includes(question.id)} onChange={() => toggle(question.id)} />
            {question.label}
          </label>
          {question.href && <a className="shrink-0 text-hua underline dark:text-blue-300" href={question.href}
            target="_blank" rel="noreferrer" aria-label={`PDF · ${question.label}`}>PDF</a>}
        </div>
      ))}
    </div>
  </fieldset>;
}
