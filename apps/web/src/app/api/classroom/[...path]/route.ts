import {z} from "zod";
import {classroomEnabled} from "@/auth";
import {identity} from "@/lib/classroom-db";
import {
  answersSchema, assessmentSchema, emailSchema, idSchema, questionSchema, reviewsSchema,
} from "@/lib/classroom-model";
import * as classroom from "@/lib/classroom-service";

type Context = {params: Promise<{path: string[]}>};
const json = (body: unknown, status = 200) =>
  Response.json(body, {status, headers: {"Cache-Control": "private, no-store"}});

async function body(request: Request) {
  const text = await request.text();
  if (text.length > 200_000) throw new classroom.ClassroomError("invalid", 413);
  try { return JSON.parse(text) as unknown; }
  catch { throw new classroom.ClassroomError("invalid"); }
}

async function handle(request: Request, {params}: Context) {
  if (!classroomEnabled()) return json({error: "unavailable"}, 503);
  if (request.method !== "GET" && request.headers.get("origin") !== new URL(process.env.AUTH_URL!).origin) {
    return json({error: "access"}, 403);
  }
  const [resource, item, extra] = (await params).path;
  if (extra) return json({error: "not_found"}, 404);
  try {
    const user = await identity();
    if (!user) return json({error: "access"}, 403);
    const instructor = user.role === "instructor";
    const read = request.method === "GET";
    const id = item === undefined ? undefined : idSchema.parse(item);

    switch (resource) {
      case "assessments":
        if (read && !id) return json(await classroom.listAssessments(instructor));
        if (!instructor) return json({error: "access"}, 403);
        if (request.method === "POST") {
          await classroom.saveAssessment(assessmentSchema.parse(await body(request)), id);
          return json({ok: true});
        }
        break;
      case "publication":
        if (!instructor) return json({error: "access"}, 403);
        if (request.method === "POST" && id) {
          const {action} = z.object({action: z.enum(["publish", "close"])}).parse(await body(request));
          await classroom.changeStatus(id, action);
          return json({ok: true});
        }
        break;
      case "questions":
        if (!instructor) return json({error: "access"}, 403);
        if (read && !id) return json(await classroom.questionBank());
        if (request.method === "DELETE" && id) {
          await classroom.archiveQuestion(id);
          return json({ok: true});
        }
        if (request.method === "POST") {
          await classroom.saveQuestion(questionSchema.parse(await body(request)), id);
          return json({ok: true});
        }
        break;
      case "roster":
        if (!instructor) return json({error: "access"}, 403);
        if (read && !id) return json(await classroom.roster());
        if (request.method === "POST" && !id) {
          const {email, active} = z.object({email: emailSchema, active: z.boolean()}).parse(await body(request));
          await classroom.setEnrollment(email, active);
          return json({ok: true});
        }
        break;
      case "attempts":
        if (instructor) return json({error: "access"}, 403);
        if (read) return json(id ? await classroom.studentAttempt(user.email, id) :
          await classroom.studentAttempts(user.email));
        if (request.method === "POST" && id) {
          const {answers, submit} = z.object({answers: answersSchema, submit: z.boolean()}).parse(await body(request));
          await classroom.saveAnswers(user.email, id, answers, submit);
          return json(await classroom.studentAttempt(user.email, id));
        }
        break;
      case "start":
        if (instructor) return json({error: "access"}, 403);
        if (request.method === "POST" && id) return json(await classroom.startAttempt(user, id));
        break;
      case "grades":
        if (!instructor) return json({error: "access"}, 403);
        if (read) return json(id ? await classroom.reviewAttempt(id) : await classroom.grades());
        if (request.method === "POST" && id) {
          await classroom.reviewAttempt(id, reviewsSchema.parse(await body(request)));
          return json({ok: true});
        }
        break;
    }
    return json({error: "not_found"}, 404);
  } catch (error) {
    if (error instanceof classroom.ClassroomError) return json({error: error.code}, error.status);
    if (error instanceof z.ZodError) return json({error: "invalid"}, 400);
    console.error("Classroom request failed", {resource, name: error instanceof Error ? error.name : "Unknown"});
    return json({error: "unavailable"}, 503);
  }
}

export {handle as GET, handle as POST, handle as DELETE};
