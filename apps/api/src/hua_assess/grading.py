import ipaddress, re
from decimal import Decimal, InvalidOperation

def grade(value, config:dict)->tuple[float,str]:
    kind=config.get("validator","exact"); expected=config.get("accepted",[]); points=float(config.get("points",1))
    raw=str(value).strip() if config.get("trim",True) else str(value)
    ok=False
    if kind=="exact": ok=raw in map(str,expected)
    elif kind=="case_insensitive": ok=raw.casefold() in {str(x).casefold() for x in expected}
    elif kind=="integer":
        try: ok=int(raw) in {int(x) for x in expected}
        except ValueError: pass
    elif kind=="numeric_tolerance":
        try: ok=any(abs(Decimal(raw)-Decimal(str(x)))<=Decimal(str(config.get("tolerance",0))) for x in expected)
        except InvalidOperation: pass
    elif kind=="ip_address":
        try: ok=str(ipaddress.ip_address(raw)) in {str(ipaddress.ip_address(x)) for x in expected}
        except ValueError: pass
    elif kind=="mac_address":
        norm=lambda x: re.sub(r"[^0-9a-f]","",str(x).casefold())
        ok=len(norm(raw))==12 and norm(raw) in {norm(x) for x in expected}
    elif kind=="regex": ok=bool(re.fullmatch(config.get("pattern",r"(?!x)x"),raw))
    return (points if ok else 0.0, "Σωστή απάντηση" if ok else config.get("feedback","Η απάντηση δεν έγινε αποδεκτή"))

def grade_choice(selected:list[str], correct:list[str], points:float, partial:bool=False):
    got=set(selected); wanted=set(correct)
    if got==wanted: return points,"Σωστή απάντηση"
    if partial and got and not (got-wanted): return points*len(got)/len(wanted),"Μερικώς σωστή απάντηση"
    return 0.0,"Λανθασμένη απάντηση"

