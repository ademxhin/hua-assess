export const demoUsers = [
  {email:"student@demo.hua.gr", password:"Student123!", id:1, name:"Ελένη Δοκιμαστική", role:"student"},
  {email:"instructor@demo.hua.gr", password:"Instructor123!", id:2, name:"Δρ. Νίκος Διδάσκων", role:"instructor"},
  {email:"admin@demo.hua.gr", password:"Admin123!", id:3, name:"Διαχειριστής Demo", role:"admin"},
] as const;

export function issueDemoToken(user:(typeof demoUsers)[number]) {
  return Buffer.from(JSON.stringify({id:user.id,email:user.email,name:user.name,role:user.role,exp:Date.now()+8*60*60*1000})).toString("base64url");
}

export function readDemoToken(request:Request) {
  try {
    const raw=request.headers.get("authorization")?.replace(/^Bearer\s+/i,"");
    if(!raw) return null;
    const value=JSON.parse(Buffer.from(raw,"base64url").toString("utf8"));
    return value.exp>Date.now()?value:null;
  } catch { return null; }
}

