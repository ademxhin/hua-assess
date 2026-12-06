BEGIN;
CREATE SCHEMA IF NOT EXISTS hua_classroom;

CREATE TABLE IF NOT EXISTS hua_classroom.roster (
  email text PRIMARY KEY,
  active boolean NOT NULL DEFAULT true,
  google_subject text UNIQUE
);

CREATE TABLE IF NOT EXISTS hua_classroom.questions (
  id uuid PRIMARY KEY,
  content jsonb NOT NULL,
  archived boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS hua_classroom.assessments (
  id uuid PRIMARY KEY,
  config jsonb NOT NULL,
  questions jsonb NOT NULL,
  status text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'published', 'closed')),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS hua_classroom.attempts (
  id uuid PRIMARY KEY,
  assessment_id uuid NOT NULL REFERENCES hua_classroom.assessments(id),
  student_email text NOT NULL REFERENCES hua_classroom.roster(email),
  student_name text NOT NULL,
  number integer NOT NULL CHECK (number > 0),
  deadline timestamptz NOT NULL,
  submitted_at timestamptz,
  questions jsonb NOT NULL,
  answers jsonb NOT NULL DEFAULT '{}',
  score integer,
  max_score integer NOT NULL CHECK (max_score > 0),
  UNIQUE (assessment_id, student_email, number),
  CHECK (score IS NULL OR (score >= 0 AND score <= max_score AND submitted_at IS NOT NULL))
);
CREATE INDEX IF NOT EXISTS hua_attempts_email_idx ON hua_classroom.attempts(student_email);
CREATE INDEX IF NOT EXISTS hua_attempts_submitted_idx ON hua_classroom.attempts(submitted_at DESC);
ALTER TABLE hua_classroom.attempts ADD COLUMN IF NOT EXISTS review jsonb NOT NULL DEFAULT '{}';
COMMIT;
