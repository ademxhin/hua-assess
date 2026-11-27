from datetime import datetime, timedelta, timezone
import jwt
from fastapi import Depends, HTTPException
from fastapi.security import OAuth2PasswordBearer
from pwdlib import PasswordHash
from sqlalchemy.orm import Session
from .config import settings
from .db import get_db
from .models import Role, User

passwords=PasswordHash.recommended(); oauth2=OAuth2PasswordBearer(tokenUrl="/api/auth/token")
def hash_password(value:str)->str: return passwords.hash(value)
def verify_password(value:str, hashed:str)->bool: return passwords.verify(value, hashed)
def token(user:User)->str:
    return jwt.encode({"sub":str(user.id),"role":user.role.value,"exp":datetime.now(timezone.utc)+timedelta(hours=8)}, settings.jwt_secret, algorithm="HS256")
def current_user(raw:str=Depends(oauth2), db:Session=Depends(get_db))->User:
    try: uid=int(jwt.decode(raw,settings.jwt_secret,algorithms=["HS256"])["sub"])
    except Exception: raise HTTPException(401,"Μη έγκυρη ή ληγμένη συνεδρία")
    user=db.get(User,uid)
    if not user or not user.active: raise HTTPException(401,"Ανενεργός χρήστης")
    return user
def require(*roles:Role):
    def check(user:User=Depends(current_user)):
        if user.role not in roles: raise HTTPException(403,"Δεν έχετε δικαίωμα πρόσβασης")
        return user
    return check

