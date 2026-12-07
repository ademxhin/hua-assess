import {randomInt, randomUUID} from "node:crypto";
import type {PoolClient} from "pg";
import {database} from "./classroom-db";
import {wiresharkLabs} from "./wireshark-library";
import {
  calculateGrade, type Assessment, type AssessmentInput, type AttemptSummary,
  type Identity, type Question, type QuestionInput,
} from "./classroom-model";

export class ClassroomError extends Error {
  constructor(public code: string, public status = 400) { super(code); }
}

const attempts = `
  SELECT t.id, t.assessment_id AS "assessmentId", a.config->>'title' AS title, t.number,
    t.deadline, t.submitted_at AS "submittedAt", t.score, t.max_score AS "maxScore",
    t.student_email AS email, t.student_name AS name, t.questions, t.answers, t.review,
    t.deadline <= clock_timestamp() AS expired
  FROM hua_classroom.attempts t JOIN hua_classroom.assessments a ON a.id = t.assessment_id`;

type AttemptRow = AttemptSummary & {
  email: string; name: string; questions: Question[]; answers: Record<string, string>;
  review: Record<string, number>; expired: boolean;
};

function summary(row: AttemptRow): AttemptSummary {
  const {id, assessmentId, title, number, deadline, submittedAt, score, maxScore} = row;
  return {id, assessmentId, title, number, deadline, submittedAt, score, maxScore};
}

async function transaction<T>(work: (client: PoolClient) => Promise<T>) {
  const client = await database().connect();
  try {
    await client.query("BEGIN");
    const result = await work(client);
    await client.query("COMMIT");
    return result;
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}

export async function listAssessments(instructor: boolean): Promise<Assessment[]> {
  const {rows} = await database().query<{id: string; status: Assessment["status"]; config: AssessmentInput}>(
    `SELECT id, status, config FROM hua_classroom.assessments
     WHERE $1 OR status = 'published' ORDER BY created_at DESC`, [instructor],
  );
  return rows.map(({id, status, config: {questionIds, ...config}}) => ({
    id, status, ...config, ...(instructor ? {questionIds} : {}),
  }));
}

export async function questionBank() {
  const {rows} = await database().query<{id: string; content: QuestionInput}>(
    "SELECT id, content FROM hua_classroom.questions WHERE NOT archived ORDER BY created_at DESC",
  );
  return rows.map(({id, content}) => ({...content, id}));
}

export async function saveQuestion(question: QuestionInput, id?: string) {
  const db = database();
  if (!id) {
    await db.query("INSERT INTO hua_classroom.questions (id, content) VALUES ($1, $2)",
      [randomUUID(), JSON.stringify(question)]);
    return;
  }
  const result = await db.query(
    "UPDATE hua_classroom.questions SET content = $2 WHERE id = $1 AND NOT archived",
    [id, JSON.stringify(question)],
  );
  if (!result.rowCount) throw new ClassroomError("not_found", 404);
}

export async function archiveQuestion(id: string) {
  await database().query("UPDATE hua_classroom.questions SET archived = true WHERE id = $1", [id]);
}

export async function saveAssessment(config: AssessmentInput, id?: string) {
  const db = database();
  const official = new Map(wiresharkLabs.flatMap(lab => lab.questions.map((question): [string, Question] => [
    question.id, {
      id: question.id, chapter: lab.title, kind: "manual", points: 10, options: [], correct: "",
      promptEl: `${lab.titleEl} · Ερώτηση ${question.number}`,
      promptEn: `${lab.title} · Question ${question.number}`,
      source: {href: question.href, version: lab.version},
    },
  ])));
  const customIds = config.questionIds.filter(questionId => !official.has(questionId));
  const {rows} = await db.query<{id: string; content: QuestionInput}>(
    "SELECT id, content FROM hua_classroom.questions WHERE NOT archived AND id = ANY($1::uuid[])",
    [customIds],
  );
  if (rows.length !== customIds.length) throw new ClassroomError("question_missing", 409);
  for (const {id, content} of rows) official.set(id, {...content, id});
  const questions = JSON.stringify(config.questionIds.map(questionId => official.get(questionId)));
  if (!id) {
    await db.query("INSERT INTO hua_classroom.assessments (id, config, questions) VALUES ($1, $2, $3)",
      [randomUUID(), JSON.stringify(config), questions]);
    return;
  }
  const result = await db.query(
    "UPDATE hua_classroom.assessments SET config = $2, questions = $3 WHERE id = $1 AND status = 'draft'",
    [id, JSON.stringify(config), questions],
  );
  if (!result.rowCount) throw new ClassroomError("assessment_locked", 409);
}

export async function changeStatus(id: string, action: "publish" | "close") {
  const [before, after] = action === "publish" ? ["draft", "published"] : ["published", "closed"];
  const result = await database().query(
    "UPDATE hua_classroom.assessments SET status = $3 WHERE id = $1 AND status = $2", [id, before, after],
  );
  if (!result.rowCount) throw new ClassroomError("assessment_locked", 409);
}

function shuffled(questions: Question[]) {
  const copy = [...questions];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = randomInt(i + 1);
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export async function startAttempt(user: Identity, assessmentId: string) {
  return transaction(async client => {
    // Serialize starts for this student, including starts from a second browser tab.
    const enrollment = await client.query(
      "SELECT email FROM hua_classroom.roster WHERE email = $1 AND active AND google_subject = $2 FOR UPDATE",
      [user.email, user.subject],
    );
    if (!enrollment.rowCount) throw new ClassroomError("access", 403);
    const existing = await client.query<AttemptRow>(
      `${attempts} WHERE t.assessment_id = $1 AND t.student_email = $2 ORDER BY t.number DESC LIMIT 1`,
      [assessmentId, user.email],
    );
    const last = existing.rows[0];
    if (last && !last.expired && !last.submittedAt) return {id: last.id};
    const assessment = await client.query<{status: string; config: AssessmentInput; questions: Question[]}>(
      "SELECT status, config, questions FROM hua_classroom.assessments WHERE id = $1 FOR SHARE",
      [assessmentId],
    );
    const record = assessment.rows[0];
    if (record?.status !== "published") throw new ClassroomError("assessment_locked", 409);
    const number = (last?.number ?? 0) + 1;
    if (number > record.config.limit) throw new ClassroomError("attempt_limit", 409);
    const id = randomUUID();
    const questions = record.config.shuffle ? shuffled(record.questions) : record.questions;
    const maxScore = questions.reduce((sum, question) => sum + question.points, 0);
    await client.query(
      `INSERT INTO hua_classroom.attempts
       (id, assessment_id, student_email, student_name, number, deadline, questions, max_score)
       VALUES ($1,$2,$3,$4,$5,clock_timestamp() + $6::int * interval '1 minute',$7,$8)`,
      [id, assessmentId, user.email, user.name, number, record.config.minutes, JSON.stringify(questions), maxScore],
    );
    return {id};
  });
}

export async function studentAttempts(email: string) {
  const {rows} = await database().query<AttemptRow>(
    `${attempts} WHERE t.student_email = $1 ORDER BY t.deadline DESC`, [email],
  );
  return rows.map(summary);
}

export async function studentAttempt(email: string, id: string) {
  const {rows: [row]} = await database().query<AttemptRow>(
    `${attempts} WHERE t.id = $1 AND t.student_email = $2`, [id, email],
  );
  if (!row) throw new ClassroomError("not_found", 404);
  return {...summary(row), expired: row.expired, answers: row.answers,
    questions: row.questions.map(({correct: _correct, ...question}) => question)};
}

export async function saveAnswers(email: string, id: string, answers: Record<string, string>, submit: boolean) {
  return transaction(async client => {
    const {rows: [row]} = await client.query<AttemptRow>(
      `${attempts} WHERE t.id = $1 AND t.student_email = $2 FOR UPDATE OF t`, [id, email],
    );
    if (!row) throw new ClassroomError("not_found", 404);
    if (row.submittedAt && submit) return;
    const questions = new Map(row.questions.map(question => [question.id, question]));
    for (const [questionId, answer] of Object.entries(answers)) {
      const question = questions.get(questionId);
      if (!question || (question.kind === "choice" && answer !== "" &&
        (!/^[0-7]$/.test(answer) || Number(answer) >= question.options.length))) {
        throw new ClassroomError("invalid");
      }
    }
    const updated = await client.query(
      `UPDATE hua_classroom.attempts SET answers = $2,
       submitted_at = CASE WHEN $3 THEN clock_timestamp() ELSE NULL END, score = $4
       WHERE id = $1 AND submitted_at IS NULL AND deadline > clock_timestamp()`,
      [id, JSON.stringify(answers), submit, submit ? calculateGrade(row.questions, answers, {}) : null],
    );
    if (!updated.rowCount) throw new ClassroomError("attempt_locked", 409);
  });
}

export async function grades() {
  const {rows} = await database().query<AttemptRow>(
    `${attempts} WHERE t.submitted_at IS NOT NULL ORDER BY t.submitted_at DESC`,
  );
  return rows.map(row => ({...summary(row), email: row.email, name: row.name}));
}

export async function reviewAttempt(id: string, marks?: Record<string, number>) {
  const {rows: [row]} = await database().query<AttemptRow>(
    `${attempts} WHERE t.id = $1 AND t.submitted_at IS NOT NULL`, [id],
  );
  if (!row) throw new ClassroomError("not_found", 404);
  const manual = row.questions.filter(question => question.kind === "manual");
  if (marks) {
    if (Object.keys(marks).length !== manual.length || !manual.length ||
      manual.some(question => !Object.hasOwn(marks, question.id) || marks[question.id] > question.points)) {
      throw new ClassroomError("invalid");
    }
    const score = calculateGrade(row.questions, row.answers, marks);
    const result = await database().query(
      "UPDATE hua_classroom.attempts SET score = $2, review = $3 WHERE id = $1 AND score IS NULL",
      [id, score, JSON.stringify(marks)],
    );
    if (!result.rowCount) throw new ClassroomError("already_graded", 409);
  }
  return {...summary(row), email: row.email, name: row.name,
    manual: manual.map(({id, promptEl, promptEn, points, source}) => ({
      id, promptEl, promptEn, points, source, answer: row.answers[id] ?? "", awarded: row.review[id] ?? null,
    }))};
}

export async function roster() {
  const {rows} = await database().query<{email: string; active: boolean; joined: boolean}>(
    "SELECT email, active, google_subject IS NOT NULL AS joined FROM hua_classroom.roster ORDER BY email",
  );
  return rows;
}

export async function setEnrollment(email: string, active: boolean) {
  await database().query(
    `INSERT INTO hua_classroom.roster (email, active) VALUES ($1, $2)
     ON CONFLICT (email) DO UPDATE SET active = EXCLUDED.active`,
    [email, active],
  );
}
