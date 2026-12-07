"use client";

import {useEffect, useState} from "react";
import type {Assessment, AttemptSummary, StudentAttempt} from "@/lib/classroom-model";
import {button, classroomApi, Feedback, field, panel, secondary, useCopy} from "./ui";
import {QuestionSourceLink} from "./source-link";

async function load() {
  const [assessments, attempts] = await Promise.all([
    classroomApi<Assessment[]>("assessments"), classroomApi<AttemptSummary[]>("attempts"),
  ]);
  return {assessments, attempts};
}

export function Student({name}: {name: string}) {
  const t = useCopy();
  const [data, setData] = useState<Awaited<ReturnType<typeof load>>>();
  const [attempt, setAttempt] = useState<StudentAttempt>();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    let active = true;
    load().then(result => {if (active) setData(result);})
      .catch(error => {if (active) setError(error.message);});
    return () => {active = false;};
  }, []);

  async function open(path: string, start = false) {
    setBusy(true);
    setError("");
    try {
      const {id} = start ? await classroomApi<{id: string}>(path, {}) : {id: path};
      setAttempt(await classroomApi<StudentAttempt>(`attempts/${id}`));
    } catch (error) { setError((error as Error).message); }
    finally { setBusy(false); }
  }

  async function back() {
    setAttempt(undefined);
    setError("");
    try { setData(await load()); }
    catch (error) { setError((error as Error).message); }
  }

  if (attempt) return <Attempt key={attempt.id} attempt={attempt} back={back} />;
  return <div className="space-y-6">
    <header>
      <h1 className="text-3xl font-bold">{t("Οι αξιολογήσεις μου", "My assessments")}</h1>
      <p className="mt-2 text-slate-500">{t("Λογαριασμός φοιτητή", "Student account")} · {name}</p>
    </header>
    <Feedback error={error} />
    {!data && !error && <p role="status">{t("Φόρτωση…", "Loading…")}</p>}
    {data && <div className="grid gap-5 lg:grid-cols-2">
      <section className={panel}>
        <h2 className="text-lg font-bold">{t("Διαθέσιμες αξιολογήσεις", "Available assessments")}</h2>
        {!data.assessments.length && <p className="mt-4 text-slate-500">{t("Δεν υπάρχουν δημοσιευμένες αξιολογήσεις.", "There are no published assessments.")}</p>}
        <div className="mt-3 divide-y">
          {data.assessments.map(row => {
            const previous = data.attempts.filter(attempt => attempt.assessmentId === row.id);
            const resume = previous.find(attempt => !attempt.submittedAt && Date.parse(attempt.deadline) > Date.now());
            const used = previous.length >= row.limit;
            return <article className="py-4" key={row.id}>
              <h3 className="font-semibold">{row.title}</h3>
              <p className="mt-2 whitespace-pre-wrap break-words text-slate-500">{row.description}</p>
              <p className="my-3 text-sm text-slate-500">{row.minutes}′ · {previous.length}/{row.limit} {t("προσπάθειες", "attempts")}</p>
              <button type="button" className={button} disabled={busy || (used && !resume)}
                onClick={() => resume ? open(resume.id) : open(`start/${row.id}`, true)}>
                {resume ? t("Συνέχεια", "Resume") : t("Έναρξη", "Start")}</button>
            </article>;
          })}
        </div>
      </section>
      <section className={panel}>
        <h2 className="text-lg font-bold">{t("Ιστορικό και βαθμοί", "History and grades")}</h2>
        {!data.attempts.length && <p className="mt-4 text-slate-500">{t("Δεν έχετε ξεκινήσει κάποια προσπάθεια.", "You have not started an attempt yet.")}</p>}
        <div className="mt-3 divide-y">
          {data.attempts.map(row => <article key={row.id} className="flex items-center justify-between gap-3 py-4">
            <div className="min-w-0">
              <h3 className="break-words font-semibold">{row.title} · #{row.number}</h3>
              <p className="mt-1 text-sm text-slate-500">{row.score !== null ? `${row.score}/${row.maxScore}` :
                row.submittedAt ? t("Αναμονή βαθμολόγησης", "Awaiting review") :
                  Date.parse(row.deadline) > Date.now() ? t("Σε εξέλιξη", "In progress") : t("Έληξε", "Expired")}</p>
            </div>
            <button type="button" className={secondary} disabled={busy} onClick={() => open(row.id)}>
              {t("Προβολή", "View")}</button>
          </article>)}
        </div>
      </section>
    </div>}
  </div>;
}

function Attempt({attempt, back}: {attempt: StudentAttempt; back: () => void}) {
  const t = useCopy();
  const [row, setRow] = useState(attempt);
  const [answers, setAnswers] = useState(row.answers);
  const [seconds, setSeconds] = useState(() => remaining(row.deadline));
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);
  const [busy, setBusy] = useState(false);
  const locked = Boolean(row.submittedAt || row.expired || seconds <= 0);
  const dirty = Object.entries(answers).some(([id, value]) => value !== row.answers[id]);
  useEffect(() => {
    if (locked) return;
    const timer = setInterval(() => setSeconds(remaining(row.deadline)), 1000);
    return () => clearInterval(timer);
  }, [locked, row.deadline]);

  async function save(submit: boolean) {
    if (submit && !window.confirm(t("Να υποβληθούν οριστικά οι απαντήσεις σας;", "Submit your answers now?"))) return;
    setBusy(true); setError(""); setSaved(false);
    try {
      setRow(await classroomApi<StudentAttempt>(`attempts/${row.id}`, {answers, submit}));
      setSaved(!submit);
    } catch (error) { setError((error as Error).message); }
    finally {setBusy(false);}
  }

  return <div className="mx-auto max-w-3xl space-y-5">
    <button className={secondary} type="button" onClick={() => {
      if (locked || !dirty || window.confirm(t("Να φύγετε χωρίς αποθήκευση των τελευταίων αλλαγών;",
        "Leave without saving your latest changes?"))) back();
    }}>{t("Πίσω στις αξιολογήσεις", "Back to assessments")}</button>
    <div className="flex flex-wrap items-end justify-between gap-3">
      <h1 className="text-3xl font-bold">{row.title}</h1>
      {!locked && <span className="rounded-lg border px-3 py-2 font-semibold tabular-nums">
        {t("Χρόνος", "Time left")} · {Math.floor(seconds / 60)}:{String(seconds % 60).padStart(2, "0")}
      </span>}
    </div>
    {locked && <p role="status" className="rounded-lg border p-4 font-medium">
      {row.score !== null ? `${t("Βαθμός", "Grade")} ${row.score}/${row.maxScore}` : row.submittedAt ?
        t("Η υποβολή καταχωρίστηκε και περιμένει βαθμολόγηση.", "Your submission is awaiting review.") :
        t("Ο χρόνος της προσπάθειας έληξε.", "The attempt has expired.")}
    </p>}
    <Feedback error={error} saved={saved} />
    <fieldset disabled={locked || busy} className="space-y-4">
      {row.questions.map((question, index) => <section key={question.id} className={panel}>
        <p className="text-sm text-slate-500">{index + 1} · {question.chapter} · {question.points} {t("μονάδες", "points")}</p>
        <h2 id={`prompt-${question.id}`} className="mt-2 whitespace-pre-wrap break-words text-lg font-semibold">
          {t(question.promptEl, question.promptEn || question.promptEl)}
        </h2>
        {question.source && <QuestionSourceLink source={question.source} />}
        <div className="mt-4">
          {question.kind === "choice" ? <div role="radiogroup" aria-labelledby={`prompt-${question.id}`} className="space-y-2">
            {question.options.map((option, i) => <label key={option} className="flex items-center gap-3 rounded-lg border p-3">
              <input type="radio" name={question.id} checked={answers[question.id] === String(i)}
                onChange={() => {setAnswers(current => ({...current, [question.id]: String(i)})); setSaved(false);}} />
              {option}
            </label>)}
          </div> : <textarea aria-labelledby={`prompt-${question.id}`} className={field}
            rows={question.kind === "manual" ? 4 : 2} maxLength={4000} value={answers[question.id] ?? ""}
            onChange={event => {
              const value = event.target.value;
              setAnswers(current => ({...current, [question.id]: value}));
              setSaved(false);
            }} />}
        </div>
      </section>)}
      {!locked && <div className="flex flex-wrap gap-3">
        <button type="button" className={secondary} onClick={() => save(false)}>{t("Αποθήκευση προόδου", "Save progress")}</button>
        <button type="button" className={button} onClick={() => save(true)}>{t("Οριστική υποβολή", "Final submission")}</button>
      </div>}
    </fieldset>
  </div>;
}

function remaining(deadline: string) {
  return Math.max(0, Math.ceil((Date.parse(deadline) - Date.now()) / 1000));
}
