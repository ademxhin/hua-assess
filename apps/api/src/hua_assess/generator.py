import random, secrets
from collections import Counter
from fastapi import HTTPException

def select_questions(questions, rules:dict, seed:str|None=None):
    seed=seed or secrets.token_hex(32); rng=random.Random(seed)
    eligible=[q for q in questions if q.approved]
    chapters=rules.get("chapters",{}); types=rules.get("types",{})
    chosen=[]
    def take(pool,n,label):
        pool=[q for q in pool if q.id not in {x.id for x in chosen}]
        if len(pool)<n: raise HTTPException(422,f"Ανεπαρκείς εγκεκριμένες ερωτήσεις για {label}: ζητήθηκαν {n}, βρέθηκαν {len(pool)}")
        chosen.extend(rng.sample(pool,n))
    for chapter,count in chapters.items(): take([q for q in eligible if q.chapter==chapter],int(count),f"κεφάλαιο {chapter}")
    for qtype,count in types.items():
        missing=int(count)-Counter(q.type.value for q in chosen)[qtype]
        if missing>0: take([q for q in eligible if q.type.value==qtype],missing,f"τύπο {qtype}")
    total=int(rules.get("total",len(chosen)))
    if len(chosen)<total: take(eligible,total-len(chosen),"συνολικό πλήθος")
    if len(chosen)!=total: raise HTTPException(422,"Οι κατανομές υπερβαίνουν το συνολικό πλήθος")
    rng.shuffle(chosen); return chosen,seed,rng

def snapshot_question(q,rng):
    options=[{"id":o.stable_id,"text":o.text} for o in q.options]; rng.shuffle(options)
    return {"question_id":q.id,"text":q.original_text,"type":q.type.value,"chapter":q.chapter,"options":options,
            "parameters":{},"points":float(q.grading_config.get("points",1)),"source_kind":q.source_kind}

