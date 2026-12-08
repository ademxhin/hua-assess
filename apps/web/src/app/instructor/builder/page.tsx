"use client";

import {useEffect, useState, type FormEvent} from "react";
import {Shell} from "@/components/shell";
import {QuestionPicker} from "@/components/wireshark-question-picker";
import {useI18n} from "@/lib/i18n";
import {wiresharkLabs} from "@/lib/wireshark-library";

type Draft = {
  id: number; title: string; chapter?: string; questions: number; questionIds?: string[];
  minutes: number; attempts: number; status: string;
};
const storageKey = "hua-instructor-assessments";
const initial: Draft[] = [{
  id: 1, title: "Demo Wireshark Assessment", chapter: "Application & Transport",
  questions: 3, minutes: 30, attempts: 2, status: "published",
}];
const panel = "min-w-0 rounded-xl border bg-white p-5 dark:bg-slate-900 sm:p-6";
const field = "mt-2 block w-full rounded-lg border bg-transparent px-3 py-2.5";
const button = "rounded-lg bg-hua px-4 py-2.5 text-sm font-semibold text-white";
const secondary = "rounded-lg border px-3 py-2 text-sm font-medium hover:border-hua";

export default function Builder() {
  const {locale} = useI18n();
  const t = (el: string, en: string) => locale === "el" ? el : en;
  const [items, setItems] = useState(initial);
  const [draft, setDraft] = useState<Draft>();
  const [formKey, setFormKey] = useState(0);
  const [notice, setNotice] = useState<"saved" | "question" | "storage">();

  useEffect(() => {
    try {
      const value = localStorage.getItem(storageKey);
      if (value) {
        const stored = JSON.parse(value);
        if (Array.isArray(stored)) setItems(stored);
      }
    } catch { setNotice("storage"); }
  }, []);

  function persist(next: Draft[]) {
    try {
      localStorage.setItem(storageKey, JSON.stringify(next));
      setItems(next);
      return true;
    } catch {
      setNotice("storage");
      return false;
    }
  }

  function edit(item?: Draft) {
    setDraft(item);
    setFormKey(key => key + 1);
    setNotice(undefined);
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const questionIds = form.getAll("question").map(String);
    if (!questionIds.length) {
      setNotice("question");
      return;
    }
    const item: Draft = {
      id: draft?.id ?? Date.now(),
      title: String(form.get("title")).trim(),
      questions: questionIds.length,
      questionIds,
      minutes: Number(form.get("minutes")),
      attempts: Number(form.get("attempts")),
      status: "draft",
    };
    if (!item.title) return;
    const next = draft ? items.map(row => row.id === item.id ? item : row) : [item, ...items];
    if (persist(next)) {
      edit();
      setNotice("saved");
    }
  }

  return <Shell>
    <h1 className="text-3xl font-bold">{t("Δημιουργία αξιολόγησης", "Create an assessment")}</h1>
    <p className="mt-2 text-slate-500">{t("Επιλέξτε συγκεκριμένες ερωτήσεις από ένα ή περισσότερα εργαστήρια.",
      "Pick individual questions from one or more labs.")}</p>
    <p className="mt-2 text-sm text-slate-500">{t("Τα δοκιμαστικά πρόχειρα αποθηκεύονται σε αυτόν τον browser.",
      "Demo drafts are saved in this browser.")}</p>
    {notice && <p role={notice === "saved" ? "status" : "alert"} className={`mt-4 rounded-lg border p-3 ${notice === "saved" ? "text-emerald-700" : "text-red-700"}`}>
      {notice === "saved" ? t("Το πρόχειρο αποθηκεύτηκε.", "Draft saved.") : notice === "question" ?
        t("Επιλέξτε τουλάχιστον μία ερώτηση.", "Select at least one question.") :
        t("Ο browser δεν επέτρεψε την πρόσβαση στα δοκιμαστικά πρόχειρα.", "Browser storage is unavailable for demo drafts.")}
    </p>}
    <div className="mt-6 grid items-start gap-5 xl:grid-cols-[1.55fr_1fr]">
      <form key={formKey} onSubmit={submit} className={`${panel} space-y-5`}>
        <h2 className="text-lg font-bold">{draft ? t("Επεξεργασία προχείρου", "Edit draft") : t("Νέο πρόχειρο", "New draft")}</h2>
        <label className="block text-sm font-semibold">{t("Τίτλος", "Title")}
          <input className={field} name="title" required maxLength={160} defaultValue={draft?.title} /></label>
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="text-sm font-semibold">{t("Χρόνος (λεπτά)", "Time limit (minutes)")}
            <input className={field} name="minutes" type="number" min={1} max={180} required defaultValue={draft?.minutes ?? 30} /></label>
          <label className="text-sm font-semibold">{t("Όριο προσπαθειών", "Attempt limit")}
            <input className={field} name="attempts" type="number" min={1} max={10} required defaultValue={draft?.attempts ?? 2} /></label>
        </div>
        <QuestionPicker initial={draft?.questionIds} />
        <div className="flex flex-wrap gap-2">
          <button className={button}>{t("Αποθήκευση προχείρου", "Save draft")}</button>
          {draft && <button type="button" className={secondary} onClick={() => edit()}>{t("Ακύρωση", "Cancel")}</button>}
        </div>
      </form>
      <section className={panel}>
        <h2 className="text-lg font-bold">{t("Αξιολογήσεις demo", "Demo assessments")}</h2>
        <div className="mt-3 divide-y">
          {items.map(item => {
            const categories = wiresharkLabs.flatMap(lab => {
              const questions = lab.questions.filter(question => item.questionIds?.includes(question.id));
              return questions.length ? [{lab, questions}] : [];
            });
            return <article key={item.id} className="py-3">
              <h3 className="break-words font-semibold">{item.title}</h3>
              <p className="mt-1 text-sm text-slate-500">
                {item.status === "published" ? t("Δημοσιευμένο demo", "Published demo") : t("Πρόχειρο", "Draft")} · {item.questions} {t("ερωτήσεις", "questions")} · {item.minutes}′
              </p>
              {categories.length > 0 && <ul className="mt-2 space-y-1 text-sm">
                {categories.map(({lab, questions}) => <li key={lab.slug}>
                  <span className="font-medium">{t(lab.titleEl, lab.title)}</span>
                  {" · "}{questions.map(question => question.number).join(", ")}
                </li>)}
              </ul>}
              {categories.length === 0 && item.chapter && <p className="mt-2 text-sm text-slate-500">{item.chapter}</p>}
              {item.id !== 1 && <div className="mt-3 flex flex-wrap gap-2">
                <button type="button" className={secondary} onClick={() => edit(item)}>{t("Επεξεργασία", "Edit")}</button>
                <button type="button" className={secondary} onClick={() => {
                  if (!window.confirm(t("Να αφαιρεθεί η δοκιμαστική αξιολόγηση;", "Remove this demo assessment?"))) return;
                  if (persist(items.filter(row => row.id !== item.id)) && draft?.id === item.id) edit();
                }}>{t("Αφαίρεση", "Remove")}</button>
              </div>}
            </article>;
          })}
        </div>
      </section>
    </div>
  </Shell>;
}
