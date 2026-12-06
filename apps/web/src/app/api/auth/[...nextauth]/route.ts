import {classroomEnabled, handlers} from "@/auth";
import type {NextRequest} from "next/server";

export function GET(request: NextRequest) {
  if (!classroomEnabled()) return new Response(null, {status: 404});
  return handlers.GET(request);
}

export function POST(request: NextRequest) {
  if (!classroomEnabled()) return new Response(null, {status: 404});
  return handlers.POST(request);
}
