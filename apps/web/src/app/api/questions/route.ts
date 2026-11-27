import {NextResponse} from "next/server"; import {readDemoToken} from "@/lib/demo-auth";
export function GET(request:Request){const user=readDemoToken(request);if(!user)return NextResponse.json({detail:"Unauthorized"},{status:401});if(user.role==="student")return NextResponse.json({detail:"Forbidden"},{status:403});return NextResponse.json([{id:1,text:"Which protocol maps domain names to IP addresses?",chapter:"Application layer",laboratory:"HUA Demo Lab",type:"single_choice",difficulty:"easy",approved:true,source_kind:"demo"}]);}

