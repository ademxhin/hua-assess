import enum
from datetime import datetime, timezone
from sqlalchemy import Boolean, DateTime, Enum, Float, ForeignKey, Integer, JSON, String, Text, UniqueConstraint
from sqlalchemy.orm import Mapped, mapped_column, relationship
from .db import Base

def now(): return datetime.now(timezone.utc)
class Role(str, enum.Enum): STUDENT="student"; INSTRUCTOR="instructor"; ADMIN="admin"
class QuestionType(str, enum.Enum): SINGLE="single_choice"; MULTIPLE="multiple_choice"; OPEN="open_ended"
class Difficulty(str, enum.Enum): EASY="easy"; MEDIUM="medium"; HARD="hard"
class AttemptStatus(str, enum.Enum): ACTIVE="active"; SUBMITTED="submitted"; EXPIRED="expired"

class User(Base):
    __tablename__="users"
    id: Mapped[int]=mapped_column(primary_key=True)
    email: Mapped[str]=mapped_column(String(255), unique=True, index=True)
    full_name: Mapped[str]=mapped_column(String(255))
    password_hash: Mapped[str]=mapped_column(String(255))
    role: Mapped[Role]=mapped_column(Enum(Role), index=True)
    active: Mapped[bool]=mapped_column(Boolean, default=True)

class Course(Base):
    __tablename__="courses"
    id: Mapped[int]=mapped_column(primary_key=True)
    code: Mapped[str]=mapped_column(String(32), unique=True)
    title_el: Mapped[str]=mapped_column(String(255))
    instructor_id: Mapped[int]=mapped_column(ForeignKey("users.id"))

class Enrollment(Base):
    __tablename__="enrollments"; __table_args__=(UniqueConstraint("course_id","student_id"),)
    id: Mapped[int]=mapped_column(primary_key=True)
    course_id: Mapped[int]=mapped_column(ForeignKey("courses.id"))
    student_id: Mapped[int]=mapped_column(ForeignKey("users.id"))

class SourceDocument(Base):
    __tablename__="source_documents"
    id: Mapped[int]=mapped_column(primary_key=True)
    title: Mapped[str]=mapped_column(String(255)); version: Mapped[str]=mapped_column(String(32))
    source_url: Mapped[str]=mapped_column(Text); sha256: Mapped[str]=mapped_column(String(64), unique=True)
    copyright_notice: Mapped[str]=mapped_column(Text); imported_at: Mapped[datetime]=mapped_column(DateTime(timezone=True), default=now)

class Question(Base):
    __tablename__="questions"
    id: Mapped[int]=mapped_column(primary_key=True)
    source_document_id: Mapped[int|None]=mapped_column(ForeignKey("source_documents.id"), nullable=True)
    source_kind: Mapped[str]=mapped_column(String(32), default="demo")
    original_text: Mapped[str]=mapped_column(Text)
    laboratory: Mapped[str]=mapped_column(String(100), index=True); chapter: Mapped[str]=mapped_column(String(100), index=True)
    section: Mapped[str|None]=mapped_column(String(100)); original_number: Mapped[str|None]=mapped_column(String(32))
    type: Mapped[QuestionType]=mapped_column(Enum(QuestionType), index=True); difficulty: Mapped[Difficulty]=mapped_column(Enum(Difficulty), index=True)
    approved: Mapped[bool]=mapped_column(Boolean, default=False, index=True); grading_config: Mapped[dict]=mapped_column(JSON, default=dict)
    parameter_config: Mapped[dict]=mapped_column(JSON, default=dict); created_at: Mapped[datetime]=mapped_column(DateTime(timezone=True), default=now)
    options: Mapped[list["AnswerOption"]]=relationship(cascade="all, delete-orphan")

class AnswerOption(Base):
    __tablename__="answer_options"
    id: Mapped[int]=mapped_column(primary_key=True); question_id: Mapped[int]=mapped_column(ForeignKey("questions.id"), index=True)
    stable_id: Mapped[str]=mapped_column(String(64)); text: Mapped[str]=mapped_column(Text); correct: Mapped[bool]=mapped_column(Boolean, default=False)
    __table_args__=(UniqueConstraint("question_id","stable_id"),)

class Assessment(Base):
    __tablename__="assessments"
    id: Mapped[int]=mapped_column(primary_key=True); course_id: Mapped[int]=mapped_column(ForeignKey("courses.id"))
    title: Mapped[str]=mapped_column(String(255)); description: Mapped[str]=mapped_column(Text, default="")
    status: Mapped[str]=mapped_column(String(20), default="draft", index=True); rules: Mapped[dict]=mapped_column(JSON, default=dict)
    time_limit_minutes: Mapped[int]=mapped_column(Integer, default=45); max_attempts: Mapped[int]=mapped_column(Integer, default=2)

class Attempt(Base):
    __tablename__="attempts"
    id: Mapped[int]=mapped_column(primary_key=True); assessment_id: Mapped[int]=mapped_column(ForeignKey("assessments.id"), index=True)
    student_id: Mapped[int]=mapped_column(ForeignKey("users.id"), index=True); number: Mapped[int]=mapped_column(Integer)
    status: Mapped[AttemptStatus]=mapped_column(Enum(AttemptStatus), default=AttemptStatus.ACTIVE)
    seed: Mapped[str]=mapped_column(String(64)); snapshot: Mapped[list]=mapped_column(JSON)
    started_at: Mapped[datetime]=mapped_column(DateTime(timezone=True), default=now); submitted_at: Mapped[datetime|None]=mapped_column(DateTime(timezone=True))
    score: Mapped[float|None]=mapped_column(Float); max_score: Mapped[float|None]=mapped_column(Float)
    __table_args__=(UniqueConstraint("assessment_id","student_id","number"),)

class StudentAnswer(Base):
    __tablename__="student_answers"; __table_args__=(UniqueConstraint("attempt_id","question_id"),)
    id: Mapped[int]=mapped_column(primary_key=True); attempt_id: Mapped[int]=mapped_column(ForeignKey("attempts.id"), index=True)
    question_id: Mapped[int]=mapped_column(Integer); value: Mapped[dict]=mapped_column(JSON); points: Mapped[float|None]=mapped_column(Float)
    feedback: Mapped[str|None]=mapped_column(Text); evaluator_version: Mapped[str]=mapped_column(String(32), default="1.0")

class AuditLog(Base):
    __tablename__="audit_logs"
    id: Mapped[int]=mapped_column(primary_key=True); actor_id: Mapped[int|None]=mapped_column(ForeignKey("users.id"))
    action: Mapped[str]=mapped_column(String(100), index=True); entity_type: Mapped[str]=mapped_column(String(50)); entity_id: Mapped[str]=mapped_column(String(64))
    details: Mapped[dict]=mapped_column(JSON, default=dict); created_at: Mapped[datetime]=mapped_column(DateTime(timezone=True), default=now)

