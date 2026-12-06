"use client";

import Image from "next/image";
import Link from "next/link";
import {Languages} from "lucide-react";
import {useI18n} from "@/lib/i18n";

export const panel = "rounded-xl border bg-white p-5 dark:bg-slate-900 sm:p-6";
export const field = "mt-1.5 block w-full rounded-lg border bg-transparent px-3 py-2.5";
export const button = "rounded-lg bg-hua px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-50";
export const secondary = "rounded-lg border px-4 py-2.5 text-sm font-semibold disabled:opacity-50";

export function useCopy() {
  const {locale} = useI18n();
  return (el: string, en: string) => locale === "el" ? el : en;
}

export async function classroomApi<T>(path: string, data?: unknown, method = "POST"): Promise<T> {
  const response = await fetch(`/api/classroom/${path}`, {
    cache: "no-store",
    method: data === undefined ? "GET" : method,
    ...(data === undefined ? {} : {headers: {"Content-Type": "application/json"}, body: JSON.stringify(data)}),
  });
  const result = await response.json();
  if (!response.ok) throw new Error(result.error ?? "unavailable");
  return result as T;
}

export function Feedback({error, saved}: {error?: string; saved?: boolean}) {
  const t = useCopy();
  if (!error && !saved) return null;
  const copy: Record<string, string> = {
    invalid: t("Ελέγξτε τα πεδία και τις επιλεγμένες ερωτήσεις ή απαντήσεις.", "Check the fields and selected questions or answers."),
    access: t("Η πρόσβαση δεν είναι διαθέσιμη για αυτόν τον λογαριασμό.", "This account does not have access."),
    assessment_locked: t("Η αξιολόγηση έχει αλλάξει κατάσταση. Ανανεώστε τη λίστα.", "The assessment status has changed. Refresh the list."),
    attempt_limit: t("Έχετε εξαντλήσει τις διαθέσιμες προσπάθειες.", "You have reached the attempt limit."),
    attempt_locked: t("Η προσπάθεια έχει ήδη υποβληθεί ή έχει λήξει.", "This attempt was submitted or has expired."),
    already_graded: t("Η υποβολή έχει ήδη βαθμολογηθεί.", "The submission has already been graded."),
    question_missing: t("Μία ερώτηση έχει αρχειοθετηθεί. Επιλέξτε ξανά τις ερωτήσεις.", "One question has been archived. Select the questions again."),
    not_found: t("Η εγγραφή δεν βρέθηκε.", "The record was not found."),
  };
  return error ? <p role="alert" className="rounded-lg bg-red-50 px-4 py-3 text-red-800">
    {copy[error] ?? t("Η υπηρεσία δεν είναι διαθέσιμη. Δοκιμάστε ξανά.", "The service is unavailable. Try again.")}
  </p> : <p role="status" className="rounded-lg bg-emerald-50 px-4 py-3 text-emerald-800">
    {t("Οι αλλαγές αποθηκεύτηκαν.", "Changes saved.")}
  </p>;
}

export function ClassroomFrame({status, email, signInAction, signOutAction, children}: {
  status: "unavailable" | "active" | "denied" | "login"; email?: string;
  signInAction: () => Promise<void>; signOutAction: () => Promise<void>; children: React.ReactNode;
}) {
  const {locale, setLocale, t: message} = useI18n();
  const t = useCopy();
  return (
    <main className="min-h-screen">
      <header className="bg-navy text-white">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-5 py-5">
          <Link href="/" aria-label="HUA Assess"><Image src="/hua-logo-white.png" alt={message("university")}
            width={190} height={62} className="h-auto w-44" priority /></Link>
          <div className="flex flex-wrap items-center gap-3">
            {email && <span className="text-sm text-blue-100">{email}</span>}
            <button type="button" className={secondary} aria-label={message("language")}
              onClick={() => setLocale(locale === "el" ? "en" : "el")}>
              <Languages size={17} className="mr-2 inline" />{locale === "el" ? "EN" : "ΕΛ"}
            </button>
            {(email || status === "denied") && <form action={signOutAction}>
              <button className={secondary}>{message("logout")}</button>
            </form>}
          </div>
        </div>
      </header>
      <div className="mx-auto max-w-7xl px-5 py-8 sm:py-12">
        {status === "active" ? children : <section className={`${panel} mx-auto max-w-lg`}>
          <h1 className="text-2xl font-bold">{t("Τάξη HUA Assess", "HUA Assess classroom")}</h1>
          {status === "login" && <>
            <p className="mb-5 mt-3">{t("Συνδεθείτε με το Google email που έχει δηλωθεί για την τάξη.",
              "Use the Google email registered for your classroom.")}</p>
            <form action={signInAction}><button className={button}>{t("Σύνδεση με Google", "Sign in with Google")}</button></form>
          </>}
          {status === "unavailable" && <p className="mt-3">{t("Η κοινόχρηστη τάξη δεν είναι διαθέσιμη αυτή τη στιγμή. Μπορείτε να εξερευνήσετε τη δοκιμαστική έκδοση.",
            "The shared classroom is currently unavailable. You can explore the demo.")}</p>}
          {status === "denied" && <p className="mt-3">{t("Αυτό το email δεν έχει πρόσβαση στην τάξη. Ζητήστε από τη διδάσκουσα να το προσθέσει ή επιλέξτε άλλον λογαριασμό.",
            "This email has no classroom access. Ask your instructor to add it or choose another account.")}</p>}
          <Link className="mt-6 inline-block font-semibold text-hua underline" href="/">
            {t("Επιστροφή στην αρχική", "Back to the home page")}
          </Link>
        </section>}
      </div>
      <footer className="mx-auto max-w-7xl px-5 pb-8 text-sm text-slate-500">{message("prototype")}</footer>
    </main>
  );
}
