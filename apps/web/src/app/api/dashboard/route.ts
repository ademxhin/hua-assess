import {NextResponse} from "next/server"; import {readDemoToken} from "@/lib/demo-auth";
export function GET(request:Request){const user=readDemoToken(request);if(!user)return NextResponse.json({detail:"Unauthorized"},{status:401});return NextResponse.json(user.role==="student"?{available:1,attempts:0,average:0}:{questions:3,assessments:1,submissions:0});}

