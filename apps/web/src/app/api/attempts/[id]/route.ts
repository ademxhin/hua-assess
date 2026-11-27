import {NextResponse} from "next/server"; import {readDemoToken} from "@/lib/demo-auth"; import {publicQuestions} from "@/lib/demo-assessment";
export function GET(request:Request){if(!readDemoToken(request))return NextResponse.json({detail:"Unauthorized"},{status:401});return NextResponse.json({questions:publicQuestions(),minutes:30});}

