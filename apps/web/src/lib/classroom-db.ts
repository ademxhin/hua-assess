import {Pool} from "pg";
import {auth, classroomEnabled, instructorEmail} from "@/auth";
import {emailSchema, type Identity} from "./classroom-model";

let pool: Pool | undefined;
export function database() {
  if (!process.env.DATABASE_URL) throw new Error("Classroom database is unavailable");
  return pool ??= new Pool({
    connectionString: process.env.DATABASE_URL,
    max: 3,
    idleTimeoutMillis: 10_000,
    connectionTimeoutMillis: 5_000,
    statement_timeout: 10_000,
    application_name: "hua-assess-classroom",
  });
}

export async function identity(): Promise<Identity | null> {
  if (!classroomEnabled()) return null;
  const session = await auth();
  const email = emailSchema.safeParse(session?.user?.email);
  if (!session?.googleSubject || !email.success) return null;
  const user = {subject: session.googleSubject, email: email.data, name: session.user?.name || email.data};
  if (instructorEmail(user.email)) return {...user, role: "instructor"};
  const db = database();
  const existing = await db.query(
    "SELECT 1 FROM hua_classroom.roster WHERE email = $1 AND google_subject = $2 AND active",
    [user.email, user.subject],
  );
  if (existing.rowCount) return {...user, role: "student"};
  const enrolled = await db.query(
    `UPDATE hua_classroom.roster SET google_subject = $2
     WHERE email = $1 AND active AND google_subject IS NULL
       AND NOT EXISTS (SELECT 1 FROM hua_classroom.roster WHERE google_subject = $2)
     RETURNING email`, [user.email, user.subject],
  );
  return enrolled.rowCount ? {...user, role: "student"} : null;
}
