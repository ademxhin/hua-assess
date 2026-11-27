"use client";

import {createContext, useContext, useEffect, useState} from "react";

export type Locale = "el" | "en";

const messages = {
  el: {
    university: "Χαροκόπειο Πανεπιστήμιο",
    appName: "HUA Assess",
    tagline: "Αξιολόγηση εργαστηρίων Wireshark με ακρίβεια.",
    taglineBody: "Τυχαίες, ελεγχόμενες και αναπαραγώγιμες προσπάθειες με deterministic grading.",
    prototype: "Ακαδημαϊκό πρωτότυπο πτυχιακής εργασίας — όχι επίσημη υπηρεσία",
    login: "Σύνδεση", loginHelp: "Χρησιμοποιήστε τον demo λογαριασμό για εξερεύνηση.",
    password: "Κωδικός", enter: "Είσοδος", badLogin: "Λάθος email ή κωδικός",
    dashboard: "Επισκόπηση", assessments: "Αξιολογήσεις", questions: "Τράπεζα ερωτήσεων",
    analytics: "Αναλυτικά", courses: "Μαθήματα", announcements: "Ανακοινώσεις", settings: "Ρυθμίσεις",
    welcome: "Καλώς ήρθατε", dashboardTitle: "Πίνακας ελέγχου", dashboardBody: "Η εικόνα της προόδου σας σε πραγματικό χρόνο.",
    available: "Διαθέσιμες αξιολογήσεις", attempts: "Προσπάθειες", average: "Μέσος όρος",
    nextSteps: "Επόμενα βήματα", nextStepsBody: "Επιλέξτε «Αξιολογήσεις» για να ξεκινήσετε ή να συνεχίσετε μια προσπάθεια. Οι απαντήσεις και ο χρόνος ελέγχονται από τον server.",
    logout: "Αποσύνδεση", theme: "Αλλαγή θέματος", language: "English",
  },
  en: {
    university: "Harokopio University of Athens",
    appName: "HUA Assess",
    tagline: "Precise Wireshark laboratory assessment.",
    taglineBody: "Randomized, controlled and reproducible attempts with deterministic grading.",
    prototype: "Undergraduate thesis prototype — not an official university service",
    login: "Sign in", loginHelp: "Use a fictional demo account to explore the platform.",
    password: "Password", enter: "Sign in", badLogin: "Incorrect email or password",
    dashboard: "Overview", assessments: "Assessments", questions: "Question bank",
    analytics: "Analytics", courses: "Courses", announcements: "Announcements", settings: "Settings",
    welcome: "Welcome", dashboardTitle: "Dashboard", dashboardBody: "Your progress at a glance, updated in real time.",
    available: "Available assessments", attempts: "Attempts", average: "Average grade",
    nextSteps: "Next steps", nextStepsBody: "Choose “Assessments” to start or resume an attempt. Answers and timing are controlled by the server.",
    logout: "Sign out", theme: "Change theme", language: "Ελληνικά",
  },
} as const;

type Key = keyof typeof messages.el;
type I18nContextValue = {locale: Locale; setLocale: (value: Locale) => void; t: (key: Key) => string};
const I18nContext = createContext<I18nContextValue | null>(null);

export function I18nProvider({children}:{children:React.ReactNode}) {
  const [locale, setLocaleState] = useState<Locale>("el");
  useEffect(() => {
    const saved = localStorage.getItem("hua-locale");
    if (saved === "el" || saved === "en") setLocaleState(saved);
  }, []);
  function setLocale(value: Locale) {
    setLocaleState(value);
    localStorage.setItem("hua-locale", value);
    document.documentElement.lang = value;
  }
  return <I18nContext.Provider value={{locale, setLocale, t:(key) => messages[locale][key]}}>{children}</I18nContext.Provider>;
}

export function useI18n() {
  const value = useContext(I18nContext);
  if (!value) throw new Error("useI18n must be used inside I18nProvider");
  return value;
}

