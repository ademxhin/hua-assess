import {NextResponse} from "next/server";
import {demoUsers, issueDemoToken} from "@/lib/demo-auth";

export async function POST(request:Request) {
  const form=await request.formData();
  const email=String(form.get("username")??"").toLowerCase();
  const password=String(form.get("password")??"");
  const user=demoUsers.find(item=>item.email===email&&item.password===password);
  if(!user) return NextResponse.json({detail:"Incorrect email or password"},{status:401});
  return NextResponse.json({access_token:issueDemoToken(user),token_type:"bearer",user:{id:user.id,name:user.name,role:user.role}});
}

