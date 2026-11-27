import {NextResponse} from "next/server"; import {readDemoToken} from "@/lib/demo-auth";
export function GET(request:Request){if(!readDemoToken(request))return NextResponse.json({detail:"Unauthorized"},{status:401});return NextResponse.json([{id:1,title:"Demo Wireshark Assessment",description:"HUA-created demonstration questions",status:"published",minutes:30,attempts:2}]);}

