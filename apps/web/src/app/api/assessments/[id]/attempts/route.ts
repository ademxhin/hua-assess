import {NextResponse} from "next/server"; import {readDemoToken} from "@/lib/demo-auth"; import {publicQuestions} from "@/lib/demo-assessment";
export async function POST(request:Request,{params}:{params:Promise<{id:string}>}){const user=readDemoToken(request);if(!user)return NextResponse.json({detail:"Unauthorized"},{status:401});const {id}=await params;if(id!=="1")return NextResponse.json({detail:"Assessment not found"},{status:404});return NextResponse.json({id:`${id}-${user.id}-${Date.now()}`,number:1,questions:publicQuestions(),resumed:false});}

