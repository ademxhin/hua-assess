from types import SimpleNamespace
import pytest
from fastapi import HTTPException
from hua_assess.generator import select_questions
from hua_assess.grading import grade,grade_choice

def test_strict_validators():
    assert grade("  DNS ",{"validator":"case_insensitive","accepted":["dns"],"points":2})[0]==2
    assert grade("10.04",{"validator":"numeric_tolerance","accepted":[10],"tolerance":.05,"points":1})[0]==1
    assert grade("192.168.001.1",{"validator":"ip_address","accepted":["192.168.1.1"]})[0]==0
def test_choice_and_partial_credit():
    assert grade_choice(["a"],["a"],2)[0]==2
    assert grade_choice(["a"],["a","b"],2,True)[0]==1
def test_generator_no_duplicates_and_distribution():
    qs=[SimpleNamespace(id=i,approved=True,chapter="HTTP" if i<3 else "DNS",type=SimpleNamespace(value="single_choice")) for i in range(6)]
    chosen,seed,_=select_questions(qs,{"total":4,"chapters":{"HTTP":2,"DNS":2}})
    assert len({q.id for q in chosen})==4
    assert sum(q.chapter=="HTTP" for q in chosen)==2
def test_generator_rejects_shortage():
    qs=[SimpleNamespace(id=1,approved=True,chapter="HTTP",type=SimpleNamespace(value="single_choice"))]
    with pytest.raises(HTTPException): select_questions(qs,{"total":2})

