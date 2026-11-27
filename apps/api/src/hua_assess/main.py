from datetime import datetime, timezone
from typing import Annotated
from fastapi import Depends, FastAPI, File, Form, HTTPException, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from fastapi.security import OAuth2PasswordRequestForm
from pydantic import BaseModel
from sqlalchemy import func, select
from sqlalchemy.orm import Session, selectinload
from .config import settings
from .db import Base, engine, get_db
from .generator import select_questions, snapshot_question
from .grading import grade, grade_choice
from .models import AnswerOption, Assessment, Attempt, AttemptStatus, AuditLog, Question, QuestionType, Role, StudentAnswer, User
from .security import current_user, require, token, verify_password

app=FastAPI(title="HUA Assess API",version="0.1.0")
app.add_middleware(CORSMiddleware,allow_origins=settings.cors_origins.split(","),allow_credentials=True,allow_methods=["*"],allow_headers=["*"])

@app.on_event("startup")
def startup(): Base.metadata.create_all(engine)
@app.get("/health")
def health(): return {"status":"ok"}

@app.post("/api/auth/token")
def login(form:Annotated[OAuth2PasswordRequestForm,Depends()],db:Session=Depends(get_db)):
    user=db.scalar(select(User).where(User.email==form.username))
    if not user or not verify_password(form.password,user.password_hash): raise HTTPException(401,"Λάθος email ή κωδικός")
    return {"access_token":token(user),"token_type":"bearer","user":{"id":user.id,"name":user.full_name,"role":user.role.value}}
@app.get("/api/me")
def me(user:User=Depends(current_user)): return {"id":user.id,"email":user.email,"name":user.full_name,"role":user.role.value}

@app.get("/api/questions")
def questions(chapter:str|None=None,approved:bool|None=None,db:Session=Depends(get_db),_:User=Depends(require(Role.INSTRUCTOR,Role.ADMIN))):
    stmt=select(Question).options(selectinload(Question.options))
    if chapter: stmt=stmt.where(Question.chapter==chapter)
    if approved is not None: stmt=stmt.where(Question.approved==approved)
    return [{"id":q.id,"text":q.original_text,"chapter":q.chapter,"laboratory":q.laboratory,"type":q.type.value,"difficulty":q.difficulty.value,"approved":q.approved,"source_kind":q.source_kind} for q in db.scalars(stmt)]
@app.post("/api/questions/{question_id}/approve")
def approve(question_id:int,db:Session=Depends(get_db),user:User=Depends(require(Role.INSTRUCTOR,Role.ADMIN))):
    q=db.get(Question,question_id)
    if not q: raise HTTPException(404,"Η ερώτηση δεν βρέθηκε")
    q.approved=True; db.add(AuditLog(actor_id=user.id,action="question.approved",entity_type="question",entity_id=str(q.id))); db.commit()
    return {"approved":True}

class AssessmentIn(BaseModel):
    course_id:int; title:str; description:str=""; rules:dict; time_limit_minutes:int=45; max_attempts:int=2
@app.post("/api/assessments")
def create_assessment(data:AssessmentIn,db:Session=Depends(get_db),user:User=Depends(require(Role.INSTRUCTOR,Role.ADMIN))):
    questions=list(db.scalars(select(Question).options(selectinload(Question.options))))
    select_questions(questions,data.rules,seed="validation")
    item=Assessment(**data.model_dump()); db.add(item); db.flush(); db.add(AuditLog(actor_id=user.id,action="assessment.created",entity_type="assessment",entity_id=str(item.id))); db.commit(); return {"id":item.id,"status":item.status}
@app.post("/api/assessments/{assessment_id}/publish")
def publish(assessment_id:int,db:Session=Depends(get_db),user:User=Depends(require(Role.INSTRUCTOR,Role.ADMIN))):
    item=db.get(Assessment,assessment_id)
    if not item: raise HTTPException(404,"Η αξιολόγηση δεν βρέθηκε")
    item.status="published"; db.add(AuditLog(actor_id=user.id,action="assessment.published",entity_type="assessment",entity_id=str(item.id))); db.commit(); return {"status":item.status}
@app.get("/api/assessments")
def list_assessments(db:Session=Depends(get_db),_:User=Depends(current_user)):
    return [{"id":x.id,"title":x.title,"description":x.description,"status":x.status,"minutes":x.time_limit_minutes,"attempts":x.max_attempts} for x in db.scalars(select(Assessment))]

@app.post("/api/assessments/{assessment_id}/attempts")
def start_attempt(assessment_id:int,db:Session=Depends(get_db),user:User=Depends(require(Role.STUDENT))):
    assessment=db.get(Assessment,assessment_id)
    if not assessment or assessment.status!="published": raise HTTPException(404,"Η αξιολόγηση δεν είναι διαθέσιμη")
    count=db.scalar(select(func.count()).select_from(Attempt).where(Attempt.assessment_id==assessment_id,Attempt.student_id==user.id)) or 0
    if count>=assessment.max_attempts: raise HTTPException(409,"Έχετε εξαντλήσει τις προσπάθειες")
    active=db.scalar(select(Attempt).where(Attempt.assessment_id==assessment_id,Attempt.student_id==user.id,Attempt.status==AttemptStatus.ACTIVE))
    if active: return {"id":active.id,"number":active.number,"questions":active.snapshot,"resumed":True}
    qs=list(db.scalars(select(Question).options(selectinload(Question.options))))
    selected,seed,rng=select_questions(qs,assessment.rules)
    attempt=Attempt(assessment_id=assessment_id,student_id=user.id,number=count+1,seed=seed,snapshot=[snapshot_question(q,rng) for q in selected])
    db.add(attempt); db.commit(); return {"id":attempt.id,"number":attempt.number,"questions":attempt.snapshot,"resumed":False}

class Submission(BaseModel): answers:dict[str,object]
@app.post("/api/attempts/{attempt_id}/submit")
def submit(attempt_id:int,data:Submission,db:Session=Depends(get_db),user:User=Depends(require(Role.STUDENT))):
    attempt=db.scalar(select(Attempt).where(Attempt.id==attempt_id,Attempt.student_id==user.id).with_for_update())
    if not attempt: raise HTTPException(404,"Η προσπάθεια δεν βρέθηκε")
    if attempt.status!=AttemptStatus.ACTIVE: raise HTTPException(409,"Η προσπάθεια έχει ήδη υποβληθεί")
    total=maximum=0.0; results=[]
    for snap in attempt.snapshot:
        q=db.scalar(select(Question).options(selectinload(Question.options)).where(Question.id==snap["question_id"]))
        maximum+=float(snap["points"]); value=data.answers.get(str(q.id),[] if q.type!=QuestionType.OPEN else "")
        if q.type==QuestionType.OPEN: points,feedback=grade(value,q.grading_config)
        else: points,feedback=grade_choice(value,[o.stable_id for o in q.options if o.correct],float(snap["points"]),bool(q.grading_config.get("partial_credit")))
        total+=points; db.add(StudentAnswer(attempt_id=attempt.id,question_id=q.id,value={"answer":value},points=points,feedback=feedback)); results.append({"question_id":q.id,"points":points,"feedback":feedback})
    attempt.status=AttemptStatus.SUBMITTED; attempt.submitted_at=datetime.now(timezone.utc); attempt.score=total; attempt.max_score=maximum
    db.add(AuditLog(actor_id=user.id,action="attempt.submitted",entity_type="attempt",entity_id=str(attempt.id),details={"score":total})); db.commit()
    return {"score":total,"max_score":maximum,"percentage":round(total/maximum*100,2) if maximum else 0,"results":results}

@app.get("/api/dashboard")
def dashboard(db:Session=Depends(get_db),user:User=Depends(current_user)):
    if user.role==Role.STUDENT:
        attempts=list(db.scalars(select(Attempt).where(Attempt.student_id==user.id)))
        finished=[a for a in attempts if a.status==AttemptStatus.SUBMITTED]
        return {"available":db.scalar(select(func.count()).select_from(Assessment).where(Assessment.status=="published")),"attempts":len(attempts),"average":round(sum((a.score/a.max_score*100) for a in finished if a.max_score)/len(finished),1) if finished else 0}
    return {"questions":db.scalar(select(func.count()).select_from(Question).where(Question.approved==True)),"assessments":db.scalar(select(func.count()).select_from(Assessment)),"submissions":db.scalar(select(func.count()).select_from(Attempt).where(Attempt.status==AttemptStatus.SUBMITTED))}

@app.post("/api/import/extract")
async def extract_document(file:UploadFile=File(...),title:str=Form(...),source_url:str=Form(...),_:User=Depends(require(Role.INSTRUCTOR,Role.ADMIN))):
    if file.content_type not in {"application/pdf","application/vnd.openxmlformats-officedocument.wordprocessingml.document"}: raise HTTPException(415,"Υποστηρίζονται μόνο PDF και DOCX")
    content=await file.read()
    if len(content)>20_000_000: raise HTTPException(413,"Το αρχείο υπερβαίνει τα 20 MB")
    return {"title":title,"source_url":source_url,"bytes":len(content),"status":"review_required","message":"Το αρχείο έγινε δεκτό. Η εξαγωγή απαιτεί ανθρώπινο έλεγχο πριν από αποθήκευση."}

