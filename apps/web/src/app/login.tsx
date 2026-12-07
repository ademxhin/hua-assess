"use client";

import Image from "next/image";
import Link from "next/link";
import {useRouter} from "next/navigation";
import {useState, type FormEvent} from "react";
import {API} from "@/lib/api";
import {useI18n} from "@/lib/i18n";

export function Login({googleEnabled, googleError}: {googleEnabled: boolean; googleError: boolean}) {
  const [email, setEmail] = useState("student@demo.hua.gr");
  const [password, setPassword] = useState("Student123!");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const router = useRouter();
  const {locale, setLocale, t} = useI18n();
  const el = locale === "el";
  function selectDemo(instructor: boolean) {
    setEmail(instructor ? "instructor@demo.hua.gr" : "student@demo.hua.gr");
    setPassword(instructor ? "Instructor123!" : "Student123!");
    setError("");
  }
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setBusy(true);
    try {
      const response = await fetch(`${API}/api/auth/token`, {
        method: "POST", headers: {"Content-Type": "application/x-www-form-urlencoded"},
        body: new URLSearchParams({username: email, password}),
      });
      if (!response.ok) {setError(t("badLogin")); return;}
      const data = await response.json();
      localStorage.setItem("token", data.access_token);
      localStorage.setItem("user", JSON.stringify(data.user));
      router.push(data.user.role === "student" ? "/dashboard" : "/instructor");
    } catch {
      setError(el ? "Η υπηρεσία δεν είναι διαθέσιμη. Δοκιμάστε ξανά." : "The service is unavailable. Try again.");
    } finally {setBusy(false);}
  }
  return <main className="relative grid min-h-screen lg:grid-cols-2">
    <button onClick={() => setLocale(el ? "en" : "el")} className="absolute right-5 top-5 z-10 rounded-full border bg-white px-4 py-2 text-sm font-semibold text-navy shadow-sm">{t("language")}</button>
    <section className="hidden bg-navy p-16 text-white lg:flex lg:flex-col lg:justify-between">
      <div><Image src="/hua-logo-white.png" alt={t("university")} width={310} height={100}
        className="h-auto w-[310px] object-contain object-left" priority /><div className="mt-5 text-blue-200">{t("appName")}</div></div>
      <div><h1 className="max-w-xl text-5xl font-semibold leading-tight">{t("tagline")}</h1>
        <p className="mt-5 max-w-lg text-blue-100">{t("taglineBody")}</p></div><small>{t("prototype")}</small>
    </section>
    <section className="flex items-center justify-center px-6 pb-6 pt-20 lg:p-6">
      <div className="w-full max-w-md space-y-4">
        <Image src="/hua-logo-blue.png" alt={t("university")} width={230} height={75}
          className="mb-5 h-auto w-[230px] object-contain object-left lg:hidden" priority />
        <section className="rounded-2xl border bg-white p-6 shadow-sm dark:bg-slate-900">
          <h2 className="text-xl font-bold">{el ? "Κοινόχρηστη τάξη" : "Shared classroom"}</h2>
          <p className="mt-2 text-sm text-slate-500">{el ? "Πρόσβαση με τον δηλωμένο λογαριασμό Google." : "Access with your registered Google account."}</p>
          {googleError && <p role="alert" className="mt-3 text-sm text-red-600">{el
            ? "Η σύνδεση Google δεν ολοκληρώθηκε. Χρησιμοποιήστε Gmail ή τον λογαριασμό Google Workspace που δηλώθηκε."
            : "Google sign-in failed. Use Gmail or the registered Google Workspace account."}</p>}
          <Link href="/classroom" className="mt-4 inline-block rounded-lg border px-4 py-2.5 text-sm font-semibold text-hua">
            {googleEnabled ? (el ? "Σύνδεση με Google" : "Sign in with Google") : (el ? "Κατάσταση κοινόχρηστης τάξης" : "Classroom status")}
          </Link>
          <Link href="/wireshark-labs" className="mt-4 block text-sm font-semibold text-hua underline dark:text-blue-300">
            {el ? "Βιβλιοθήκη ερωτήσεων Wireshark" : "Wireshark question library"}
          </Link>
        </section>
        <form onSubmit={submit} className="rounded-2xl border bg-white p-6 shadow-sm dark:bg-slate-900">
          <h2 className="text-xl font-bold">{el ? "Δοκιμαστική έκδοση" : "Demo workspace"}</h2>
          <p className="mt-2 text-sm text-slate-500">{el ? "Δοκιμαστικοί λογαριασμοί και ενδεικτικά δεδομένα." : "Demo accounts and sample data."}</p>
          <div className="mt-4 grid grid-cols-2 gap-2">
            <button type="button" onClick={() => selectDemo(false)} className="rounded-lg border px-3 py-2 text-sm font-semibold">
              {el ? "Φοιτητής demo" : "Student demo"}</button>
            <button type="button" onClick={() => selectDemo(true)} className="rounded-lg border px-3 py-2 text-sm font-semibold">
              {el ? "Διδάσκουσα demo" : "Instructor demo"}</button>
          </div>
          <label className="mt-4 block text-sm font-medium">Email<input type="email" autoComplete="username"
            className="mt-1.5 w-full rounded-lg border bg-transparent p-2.5" value={email} onChange={event => setEmail(event.target.value)} required /></label>
          <label className="mt-3 block text-sm font-medium">{t("password")}<input type="password" autoComplete="current-password"
            className="mt-1.5 w-full rounded-lg border bg-transparent p-2.5" value={password} onChange={event => setPassword(event.target.value)} required /></label>
          {error && <p role="alert" className="mt-3 text-sm text-red-600">{error}</p>}
          <button disabled={busy} className="mt-5 w-full rounded-lg bg-hua p-3 font-semibold text-white disabled:opacity-60">
            {busy ? (el ? "Σύνδεση…" : "Signing in…") : t("enter")}</button>
        </form>
      </div>
    </section>
  </main>;
}
