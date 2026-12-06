"use client";

import {useEffect, useState, type FormEvent} from "react";
import type {Assessment, AssessmentInput, GradeRow, Question, QuestionInput, Review} from "@/lib/classroom-model";
import {button, classroomApi, Feedback, field, panel, secondary, useCopy} from "./ui";

type Enrollment = {email: string; active: boolean; joined: boolean};
type Data = {questions: Question[]; assessments: Assessment[]; grades: GradeRow[]; roster: Enrollment[]};
type Section = keyof Data;
type Save = (path: string, value: unknown, method?: string) => Promise<boolean>;

async function load(): Promise<Data> {
  const [questions, assessments, grades, roster] = await Promise.all([
    classroomApi<Question[]>("questions"), classroomApi<Assessment[]>("assessments"),
    classroomApi<GradeRow[]>("grades"), classroomApi<Enrollment[]>("roster"),
  ]);
  return {questions, assessments, grades, roster};
}

export function Instructor() {
  const t = useCopy();
  const [data, setData] = useState<Data>();
  const [section, setSection] = useState<Section>("assessments");
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    let active = true;
    load().then(result => {if (active) setData(result);})
      .catch(error => {if (active) setError(error.message);});
    return () => {active = false;};
  }, []);

  async function refresh() {
    setError("");
    setBusy(true);
    try { setData(await load()); }
    catch (error) { setError((error as Error).message); }
    finally { setBusy(false); }
  }

  const save: Save = async (path, value, method) => {
    setSaved(false);
    setError("");
    setBusy(true);
    try {
      await classroomApi(path, value, method);
      setSaved(true);
    } catch (error) {
      setError((error as Error).message);
      setBusy(false);
      return false;
    }
    await refresh();
    return true;
  };

  const sections: Record<Section, string> = {
    assessments: t("Αξιολογήσεις", "Assessments"), questions: t("Τράπεζα ερωτήσεων", "Question bank"),
    grades: t("Βαθμολόγιο", "Gradebook"), roster: t("Φοιτητές", "Students"),
  };
  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div><h1 className="text-3xl font-bold">{t("Χώρος διδάσκουσας", "Instructor workspace")}</h1>
          <p className="mt-2 text-slate-500">{t("Οργανώστε τα εργαστήρια Wireshark και δείτε τις υποβολές της τάξης.",
            "Organize Wireshark labs and review classroom submissions.")}</p></div>
        <button className={secondary} disabled={busy} onClick={refresh}>{t("Ανανέωση", "Refresh")}</button>
      </header>
      {data && <div className="grid gap-3 sm:grid-cols-3">
        {[[t("Ενεργοί φοιτητές", "Active students"), data.roster.filter(row => row.active).length],
          [t("Δημοσιευμένες αξιολογήσεις", "Published assessments"), data.assessments.filter(row => row.status === "published").length],
          [t("Προς βαθμολόγηση", "Awaiting review"), data.grades.filter(row => row.score === null).length]]
          .map(([label, count]) => <div key={label} className={panel}><div className="text-2xl font-bold">{count}</div>
            <div className="mt-1 text-slate-500">{label}</div></div>)}
      </div>}
      <nav className="flex flex-wrap gap-2" aria-label={t("Περιβάλλον διδάσκουσας", "Instructor workspace")}>
        {(Object.keys(sections) as Section[]).map(key => (
          <button key={key} type="button" aria-pressed={section === key}
            className={section === key ? button : secondary}
            onClick={() => {setSection(key); setError(""); setSaved(false);}}>{sections[key]}</button>
        ))}
      </nav>
      <Feedback error={error} saved={saved} />
      {!data && !error && <p role="status">{t("Φόρτωση…", "Loading…")}</p>}
      <fieldset disabled={busy} className="min-w-0">
        {data && section === "questions" && <QuestionBank questions={data.questions} save={save} />}
        {data && section === "assessments" && <Assessments data={data} save={save} openBank={() => setSection("questions")} />}
        {data && section === "roster" && <Roster rows={data.roster} save={save} />}
        {data && section === "grades" && <Gradebook rows={data.grades} save={save} />}
      </fieldset>
    </div>
  );
}

const str = (form: FormData, key: string) => String(form.get(key) ?? "").trim();

function QuestionBank({questions, save}: {questions: Question[]; save: Save}) {
  const t = useCopy();
  const [selected, setSelected] = useState<Question | "new">("new");
  const [query, setQuery] = useState("");
  const visible = questions.filter(question =>
    `${question.chapter} ${question.promptEl} ${question.promptEn}`.toLowerCase().includes(query.trim().toLowerCase()));
  return <div className="grid gap-5 lg:grid-cols-2">
    <QuestionForm key={selected === "new" ? "new" : selected.id} question={selected === "new" ? undefined : selected}
      save={save} cancel={() => setSelected("new")} />
    <section className={panel}>
      <h2 className="text-lg font-bold">{t("Αποθηκευμένες ερωτήσεις", "Saved questions")}</h2>
      <label className="mt-4 block text-sm">{t("Αναζήτηση", "Search")}<input className={field}
        value={query} onChange={event => setQuery(event.target.value)} /></label>
      <div className="mt-4 divide-y">
        {visible.length === 0 && <p className="py-2 text-slate-500">{t("Δεν βρέθηκαν ερωτήσεις.", "No questions found.")}</p>}
        {visible.map(question => <article key={question.id} className="py-3">
          <p className="font-medium">{t(question.promptEl, question.promptEn || question.promptEl)}</p>
          <p className="mt-1 text-sm text-slate-500">{question.chapter} · {question.points} {t("μονάδες", "points")}</p>
          <div className="mt-3 flex flex-wrap gap-2">
            <button type="button" className={secondary} onClick={() => setSelected(question)}>{t("Επεξεργασία", "Edit")}</button>
            <button type="button" className={secondary} onClick={async () => {
              if (!window.confirm(t("Να αρχειοθετηθεί η ερώτηση;", "Archive this question?"))) return;
              if (await save(`questions/${question.id}`, {}, "DELETE")) setSelected("new");
            }}>{t("Αρχειοθέτηση", "Archive")}</button>
          </div>
        </article>)}
      </div>
    </section>
  </div>;
}

function QuestionForm({question, save, cancel}: {question?: Question; save: Save; cancel: () => void}) {
  const t = useCopy();
  const [kind, setKind] = useState<QuestionInput["kind"]>(question?.kind ?? "choice");
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const values = new FormData(form);
    const input: QuestionInput = {
      chapter: str(values, "chapter"), promptEl: str(values, "el"), promptEn: str(values, "en"),
      kind, points: Number(values.get("points")),
      options: kind === "choice" ? str(values, "options").split(/\r?\n/).map(x => x.trim()).filter(Boolean) : [],
      correct: kind === "choice" ? String(Number(values.get("option")) - 1) : str(values, "correct"),
    };
    if (await save(question ? `questions/${question.id}` : "questions", input)) {
      form.reset();
      setKind("choice");
      cancel();
    }
  }
  return <form className={`${panel} space-y-4`} onSubmit={submit}>
    <h2 className="text-lg font-bold">{question ? t("Επεξεργασία ερώτησης", "Edit question") : t("Νέα ερώτηση", "New question")}</h2>
    <label className="block text-sm">{t("Ενότητα", "Topic")}<input name="chapter" className={field} required maxLength={100} defaultValue={question?.chapter} /></label>
    <label className="block text-sm">{t("Εκφώνηση στα ελληνικά", "Prompt in Greek")}<textarea name="el" className={field}
      required rows={3} maxLength={4000} defaultValue={question?.promptEl} /></label>
    <label className="block text-sm">{t("Εκφώνηση στα αγγλικά (προαιρετική)", "Prompt in English (optional)")}<textarea name="en" className={field}
      rows={2} maxLength={4000} defaultValue={question?.promptEn} /></label>
    <div className="grid gap-3 sm:grid-cols-2">
      <label className="text-sm">{t("Τύπος", "Type")}<select className={field} value={kind}
        onChange={event => setKind(event.target.value as QuestionInput["kind"])}>
        <option value="choice">{t("Μία σωστή επιλογή", "Single choice")}</option>
        <option value="exact">{t("Σύντομη αυτόματη απάντηση", "Exact-match answer")}</option>
        <option value="manual">{t("Χειροκίνητη βαθμολόγηση", "Manual grading")}</option>
      </select></label>
      <label className="text-sm">{t("Μονάδες", "Points")}<input name="points" className={field} type="number" min={1} max={100}
        required defaultValue={question?.points ?? 10} /></label>
    </div>
    {kind === "choice" && <>
      <label className="block text-sm">{t("2–8 επιλογές, μία ανά γραμμή", "2–8 choices, one per line")}
        <textarea name="options" className={field} rows={4} required maxLength={4008} defaultValue={question?.options.join("\n")} /></label>
      <label className="block text-sm">{t("Αριθμός σωστής επιλογής", "Correct option number")}<input name="option" className={field}
        required type="number" min={1} max={8} defaultValue={question?.kind === "choice" ? Number(question.correct) + 1 : 1} /></label>
    </>}
    {kind === "exact" && <label className="block text-sm">{t("Αποδεκτή απάντηση", "Accepted answer")}
      <input name="correct" className={field} maxLength={1000} required defaultValue={question?.kind === "exact" ? question.correct : ""} /></label>}
    <div className="flex flex-wrap gap-2"><button className={button}>{t("Αποθήκευση ερώτησης", "Save question")}</button>
      {question && <button type="button" className={secondary} onClick={cancel}>{t("Ακύρωση", "Cancel")}</button>}</div>
  </form>;
}

function Assessments({data, save, openBank}: {data: Data; save: Save; openBank: () => void}) {
  const t = useCopy();
  const [draft, setDraft] = useState<Assessment>();
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const values = new FormData(form);
    const input: AssessmentInput = {
      title: str(values, "title"), description: str(values, "description"), minutes: Number(values.get("minutes")),
      limit: Number(values.get("limit")), shuffle: values.has("shuffle"), questionIds: values.getAll("question").map(String),
    };
    if (await save(draft ? `assessments/${draft.id}` : "assessments", input)) {
      form.reset();
      setDraft(undefined);
    }
  }
  return <div className="grid gap-5 lg:grid-cols-2">
    <form className={`${panel} space-y-4`} key={draft?.id ?? "new"} onSubmit={submit}>
      <h2 className="text-lg font-bold">{draft ? t("Επεξεργασία προχείρου", "Edit draft") : t("Νέα αξιολόγηση", "New assessment")}</h2>
      <label className="block text-sm">{t("Τίτλος", "Title")}<input name="title" className={field} required maxLength={160} defaultValue={draft?.title} /></label>
      <label className="block text-sm">{t("Οδηγίες προς τους φοιτητές", "Instructions for students")}
        <textarea name="description" rows={3} className={field} maxLength={3000} defaultValue={draft?.description} /></label>
      <div className="grid grid-cols-2 gap-3">
        <label className="text-sm">{t("Λεπτά", "Minutes")}<input name="minutes" className={field} type="number" min={1} max={180}
          required defaultValue={draft?.minutes ?? 30} /></label>
        <label className="text-sm">{t("Όριο προσπαθειών", "Attempt limit")}<input name="limit" className={field} type="number" min={1} max={10}
          required defaultValue={draft?.limit ?? 2} /></label>
      </div>
      <label className="flex items-center gap-2 text-sm"><input name="shuffle" type="checkbox" defaultChecked={draft?.shuffle ?? true} />
        {t("Τυχαία σειρά ερωτήσεων", "Shuffle question order")}</label>
      <fieldset className="rounded-lg border p-3">
        <legend className="px-1 text-sm font-medium">{t("Επιλέξτε ερωτήσεις", "Select questions")}</legend>
        {!data.questions.length && <button type="button" onClick={openBank} className="text-hua underline">
          {t("Δημιουργία πρώτης ερώτησης", "Create the first question")}</button>}
        <div className="max-h-60 space-y-2 overflow-auto">
          {data.questions.map(question => <label key={question.id} className="flex items-start gap-2 text-sm">
            <input name="question" type="checkbox" value={question.id} className="mt-1"
              defaultChecked={draft?.questionIds?.includes(question.id)} />
            {t(question.promptEl, question.promptEn || question.promptEl)}
          </label>)}
        </div>
      </fieldset>
      <div className="flex flex-wrap gap-2">
        <button className={button} disabled={!data.questions.length}>{t("Αποθήκευση προχείρου", "Save draft")}</button>
        {draft && <button type="button" className={secondary} onClick={() => setDraft(undefined)}>{t("Ακύρωση", "Cancel")}</button>}
      </div>
    </form>
    <section className={panel}>
      <h2 className="text-lg font-bold">{t("Αξιολογήσεις τάξης", "Classroom assessments")}</h2>
      {!data.assessments.length && <p className="mt-4 text-slate-500">{t("Δεν έχουν δημιουργηθεί αξιολογήσεις.", "No assessments yet.")}</p>}
      <div className="mt-3 divide-y">
        {data.assessments.map(row => <article className="py-3" key={row.id}>
          <h3 className="font-semibold">{row.title}</h3>
          <p className="mt-1 text-sm text-slate-500">{row.status === "draft" ? t("Πρόχειρο", "Draft") :
            row.status === "published" ? t("Δημοσιευμένη", "Published") : t("Κλειστή", "Closed")} · {row.minutes}′</p>
          <div className="mt-3 flex flex-wrap gap-2">
            {row.status === "draft" && <button type="button" className={secondary} onClick={() => setDraft(row)}>{t("Επεξεργασία", "Edit")}</button>}
            {row.status !== "closed" && <button type="button" className={secondary} onClick={async () => {
              const publish = row.status === "draft";
              if (!window.confirm(publish ? t("Να δημοσιευτεί για την τάξη;", "Publish for the classroom?") :
                t("Να κλείσει για νέες προσπάθειες;", "Close for new attempts?"))) return;
              if (await save(`publication/${row.id}`, {action: publish ? "publish" : "close"}) && draft?.id === row.id) setDraft(undefined);
            }}>{row.status === "draft" ? t("Δημοσίευση", "Publish") : t("Κλείσιμο", "Close")}</button>}
          </div>
        </article>)}
      </div>
    </section>
  </div>;
}

function Roster({rows, save}: {rows: Enrollment[]; save: Save}) {
  const t = useCopy();
  return <section className={panel}>
    <h2 className="text-lg font-bold">{t("Πρόσβαση φοιτητών", "Student access")}</h2>
    <p className="mt-2 text-slate-500">{t("Προσθέστε το email του Google λογαριασμού που θα χρησιμοποιήσει ο φοιτητής.",
      "Add the email of the Google account the student will use.")}</p>
    <form className="my-5 flex flex-wrap items-end gap-3" onSubmit={async event => {
      event.preventDefault();
      const form = event.currentTarget;
      if (await save("roster", {email: str(new FormData(form), "email"), active: true})) form.reset();
    }}>
      <label className="w-full max-w-sm text-sm">Email<input name="email" type="email" className={field} required maxLength={254} /></label>
      <button className={button}>{t("Προσθήκη", "Add student")}</button>
    </form>
    <ul className="divide-y">
      {rows.map(row => <li key={row.email} className="flex flex-wrap items-center justify-between gap-3 py-3">
        <div className="min-w-0"><span className="break-all font-medium">{row.email}</span>
          <div className="text-sm text-slate-500">{!row.active ? t("Ανενεργός", "Inactive") :
            row.joined ? t("Συνδεδεμένος λογαριασμός", "Account linked") : t("Αναμονή πρώτης σύνδεσης", "Awaiting first sign-in")}</div></div>
        <button type="button" className={secondary} onClick={() => save("roster", {email: row.email, active: !row.active})}>
          {row.active ? t("Ανάκληση πρόσβασης", "Revoke access") : t("Ενεργοποίηση", "Restore access")}</button>
      </li>)}
    </ul>
  </section>;
}

function exportGrades(rows: GradeRow[], headings: string[]) {
  const cells = [headings, ...rows.map(row => [
    row.name, row.email, row.title, row.number, row.submittedAt, row.score, row.maxScore,
  ])];
  const csv = cells.map(row => row.map(value => {
    const text = String(value ?? "");
    const safe = /^[\s\u0000-\u0020]*[=+@-]|^[\t\r\n]/.test(text) ? "'" + text : text;
    return '"' + safe.replaceAll('"', '""') + '"';
  }).join(",")).join("\r\n");
  const url = URL.createObjectURL(new Blob(["\uFEFF", csv], {type: "text/csv;charset=utf-8"}));
  const link = document.createElement("a");
  link.href = url;
  link.download = "hua-classroom-grades.csv";
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function Gradebook({rows, save}: {rows: GradeRow[]; save: Save}) {
  const t = useCopy();
  const [query, setQuery] = useState("");
  const [pending, setPending] = useState(false);
  const [review, setReview] = useState<Review>();
  const [error, setError] = useState("");
  const [opening, setOpening] = useState(false);
  const visible = rows.filter(row => (!pending || row.score === null) &&
    `${row.name} ${row.email} ${row.title}`.toLowerCase().includes(query.trim().toLowerCase()));
  const headings = [t("Φοιτητής", "Student"), "Email", t("Αξιολόγηση", "Assessment"), t("Προσπάθεια", "Attempt"),
    t("Ημερομηνία υποβολής", "Submitted at"), t("Βαθμός", "Grade"), t("Μέγιστο", "Maximum")];
  return <section className={panel}>
    <div className="flex flex-wrap items-center justify-between gap-3">
      <h2 className="text-lg font-bold">{t("Υποβολές και βαθμοί", "Submissions and grades")}</h2>
      <button type="button" className={secondary} disabled={!visible.length}
        onClick={() => exportGrades(visible, headings)}>{t("Εξαγωγή CSV", "Export CSV")}</button>
    </div>
    <div className="mb-5 mt-4 flex flex-wrap items-end gap-4">
      <label className="w-full max-w-sm text-sm">{t("Αναζήτηση φοιτητή ή αξιολόγησης", "Search students or assessments")}
        <input className={field} value={query} onChange={event => setQuery(event.target.value)} /></label>
      <label className="flex items-center gap-2 py-2 text-sm"><input type="checkbox" checked={pending}
        onChange={event => setPending(event.target.checked)} />{t("Μόνο εκκρεμείς", "Pending only")}</label>
    </div>
    <Feedback error={error} />
    {review && <form className="my-4 space-y-4 rounded-lg border p-4" onSubmit={async event => {
      event.preventDefault();
      const marks = Object.fromEntries([...new FormData(event.currentTarget)].map(([key, value]) => [key, Number(value)]));
      if (await save(`grades/${review.id}`, marks)) setReview(undefined);
    }}>
      <h3 className="font-bold">{review.name} · {review.title}</h3>
      {review.manual.map(question => <div className="rounded-lg border p-4" key={question.id}>
        <p className="font-medium">{t(question.promptEl, question.promptEn || question.promptEl)}</p>
        <p className="my-3 whitespace-pre-wrap break-words text-slate-600 dark:text-slate-300">{question.answer || t("Κενή απάντηση", "Blank answer")}</p>
        <label className="block max-w-36 text-sm">{t("Μονάδες", "Points")} / {question.points}
          <input name={question.id} className={field} type="number" min={0} max={question.points}
            defaultValue={question.awarded ?? undefined} readOnly={review.score !== null} required /></label>
      </div>)}
      {review.score !== null && <p className="font-semibold">{t("Τελικός βαθμός", "Final grade")} {review.score}/{review.maxScore}</p>}
      <div className="flex flex-wrap gap-2">{review.score === null && <button className={button}>{t("Οριστική καταχώριση βαθμού", "Finalize grade")}</button>}
        <button type="button" className={secondary} onClick={() => setReview(undefined)}>{t("Κλείσιμο", "Close")}</button></div>
    </form>}
    {!visible.length ? <p className="text-slate-500">{t("Δεν βρέθηκαν υποβολές.", "No submissions found.")}</p> :
      <div className="overflow-auto"><table className="w-full min-w-[36rem] text-left text-sm">
        <thead><tr className="border-b">{[headings[0], headings[2], headings[3], headings[5]].map(label =>
          <th key={label} scope="col" className="px-2 py-3">{label}</th>)}</tr></thead>
        <tbody>{visible.map(row => <tr className="border-b" key={row.id}>
          <td className="px-2 py-3"><strong>{row.name}</strong><div className="break-all text-slate-500">{row.email}</div></td>
          <td className="px-2 py-3">{row.title}</td><td className="px-2 py-3">{row.number}</td>
          <td className="px-2 py-3"><button className={secondary} disabled={opening}
            onClick={async () => {
              setOpening(true); setError(""); setReview(undefined);
              try {setReview(await classroomApi<Review>(`grades/${row.id}`));}
              catch (error) {setError((error as Error).message);}
              finally {setOpening(false);}
            }}>{row.score === null ? t("Βαθμολόγηση", "Grade") : `${row.score}/${row.maxScore}`}</button></td>
        </tr>)}</tbody>
      </table></div>}
  </section>;
}
