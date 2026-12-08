import {z} from "zod";
import {maxAssessmentQuestions} from "./wireshark-library";

const text = (max: number) => z.string().trim().min(1).max(max);
export const emailSchema = z.email().max(254).transform(value => value.toLowerCase());
export const idSchema = z.uuid();
export const questionSchema = z.object({
  chapter: text(100),
  promptEl: text(4000),
  promptEn: z.string().trim().max(4000),
  kind: z.enum(["choice", "exact", "manual"]),
  options: z.array(text(500)).max(8),
  correct: z.string().trim().max(1000),
  points: z.number().int().min(1).max(100),
}).superRefine((question, ctx) => {
  const {kind, options, correct} = question;
  if (kind === "choice" && (options.length < 2 || new Set(options).size !== options.length ||
    !/^[0-7]$/.test(correct) || Number(correct) >= options.length)) {
    ctx.addIssue({code: "custom", path: ["options"], message: "Invalid choices"});
  }
  if ((kind === "exact" && !correct) || (kind === "manual" && correct) ||
    (kind !== "choice" && options.length)) {
    ctx.addIssue({code: "custom", path: ["correct"], message: "Invalid answer key"});
  }
});

export const assessmentSchema = z.object({
  title: text(160),
  description: z.string().trim().max(3000),
  minutes: z.number().int().min(1).max(180),
  limit: z.number().int().min(1).max(10),
  shuffle: z.boolean(),
  questionIds: z.array(idSchema).min(1).max(maxAssessmentQuestions).refine(ids => new Set(ids).size === ids.length),
});
export const answersSchema = z.record(idSchema, z.string().max(4000))
  .refine(answers => Object.keys(answers).length <= 40);
export const reviewsSchema = z.record(idSchema, z.number().int().min(0).max(100))
  .refine(scores => Object.keys(scores).length <= 40);

export type QuestionInput = z.infer<typeof questionSchema>;
export type QuestionSource = {href: string; version: string};
export type Question = QuestionInput & {id: string; source?: QuestionSource};
export type AssessmentInput = z.infer<typeof assessmentSchema>;
export type Assessment = Omit<AssessmentInput, "questionIds"> & {
  id: string;
  status: "draft" | "published" | "closed";
  questionIds?: string[];
};
export type Identity = {subject: string; email: string; name: string; role: "instructor" | "student"};
export type AttemptSummary = {
  id: string; assessmentId: string; title: string; number: number; deadline: string;
  submittedAt: string | null; score: number | null; maxScore: number;
};
export type StudentAttempt = AttemptSummary & {
  questions: Omit<Question, "correct">[]; answers: Record<string, string>; expired: boolean;
};
export type GradeRow = AttemptSummary & {email: string; name: string};
export type Review = GradeRow & {
  manual: {id: string; promptEl: string; promptEn: string; answer: string; points: number; awarded: number | null; source?: QuestionSource}[];
};

const normalize = (value: string) => value.normalize("NFKC").trim().toLowerCase();

export function calculateGrade(
  questions: Question[], answers: Record<string, string>, review: Record<string, number>,
) {
  let score = 0;
  let incomplete = false;
  for (const question of questions) {
    const answer = answers[question.id] ?? "";
    if (question.kind === "manual") {
      if (review[question.id] === undefined) incomplete = true;
      else score += review[question.id];
    } else if (question.kind === "choice" ? answer === question.correct :
      normalize(answer) === normalize(question.correct)) {
      score += question.points;
    }
  }
  return incomplete ? null : score;
}
