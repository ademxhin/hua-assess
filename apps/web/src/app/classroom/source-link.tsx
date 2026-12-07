"use client";

import type {QuestionSource} from "@/lib/classroom-model";
import {wiresharkCredit} from "@/lib/wireshark-library";
import {useCopy} from "./ui";

export function QuestionSourceLink({source}: {source: QuestionSource}) {
  const t = useCopy();
  return <div className="mt-2 text-sm">
    <a href={source.href} target="_blank" rel="noreferrer" className="font-semibold text-hua underline dark:text-blue-300">
      {t("Πρωτότυπη εκφώνηση (PDF)", "Original question (PDF)")} · v{source.version}
    </a>
    <p className="mt-1 text-slate-500">{wiresharkCredit}</p>
  </div>;
}
