from sqlalchemy import select
from .db import Base,SessionLocal,engine
from .models import AnswerOption,Assessment,Course,Difficulty,Enrollment,Question,QuestionType,Role,User
from .security import hash_password

def run():
    Base.metadata.create_all(engine)
    with SessionLocal() as db:
        if db.scalar(select(User.id).limit(1)): return
        users=[User(email="student@demo.hua.gr",full_name="Ελένη Δοκιμαστική",password_hash=hash_password("Student123!"),role=Role.STUDENT),User(email="instructor@demo.hua.gr",full_name="Δρ. Νίκος Διδάσκων",password_hash=hash_password("Instructor123!"),role=Role.INSTRUCTOR),User(email="admin@demo.hua.gr",full_name="Διαχειριστής Demo",password_hash=hash_password("Admin123!"),role=Role.ADMIN)]
        db.add_all(users); db.flush(); course=Course(code="DIT-WIRESHARK",title_el="Ανάλυση Δικτυακών Πρωτοκόλλων",instructor_id=users[1].id); db.add(course); db.flush(); db.add(Enrollment(course_id=course.id,student_id=users[0].id))
        specs=[("Ποιο πρωτόκολλο αντιστοιχίζει ονόματα χώρου σε διευθύνσεις IP;","DNS","Επίπεδο εφαρμογής"),("Ποιο transport πρωτόκολλο παρέχει αξιόπιστη, προσανατολισμένη σε σύνδεση μεταφορά;","TCP","Επίπεδο μεταφοράς"),("Ποια είναι η δεκαδική τιμή του δεκαεξαδικού 0x10;","16","Αναπαράσταση δεδομένων")]
        for i,(text,answer,chapter) in enumerate(specs):
            if i<2:
                q=Question(source_kind="demo",original_text=text,laboratory="HUA Demo Lab",chapter=chapter,section="Demo",original_number=f"D{i+1}",type=QuestionType.SINGLE,difficulty=Difficulty.EASY,approved=True,grading_config={"points":1}); db.add(q); db.flush(); db.add_all([AnswerOption(question_id=q.id,stable_id="correct",text=answer,correct=True),AnswerOption(question_id=q.id,stable_id="distractor",text="Άλλη απάντηση",correct=False)])
            else: db.add(Question(source_kind="demo",original_text=text,laboratory="HUA Demo Lab",chapter=chapter,section="Demo",original_number="D3",type=QuestionType.OPEN,difficulty=Difficulty.EASY,approved=True,grading_config={"validator":"integer","accepted":[16],"points":1}))
        db.commit()
if __name__=="__main__": run()

