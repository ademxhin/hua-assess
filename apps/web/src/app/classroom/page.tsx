import {auth, classroomEnabled, signIn, signOut} from "@/auth";
import {identity} from "@/lib/classroom-db";
import {ClassroomFrame} from "./ui";
import {Instructor} from "./instructor";
import {Student} from "./student";

export const dynamic = "force-dynamic";

export default async function Classroom() {
  const enabled = classroomEnabled();
  const session = enabled ? await auth() : null;
  let user = null;
  let unavailable = !enabled;
  if (session?.googleSubject) {
    try { user = await identity(); }
    catch { unavailable = true; }
  }
  return (
    <ClassroomFrame status={unavailable ? "unavailable" : user ? "active" : session ? "denied" : "login"}
      email={user?.email} signInAction={async () => {
        "use server";
        if (classroomEnabled()) await signIn("google", {redirectTo: "/classroom"});
      }}
      signOutAction={async () => {
        "use server";
        if (classroomEnabled()) await signOut({redirectTo: "/"});
      }}>
      {user?.role === "instructor" && <Instructor />}
      {user?.role === "student" && <Student name={user.name} />}
    </ClassroomFrame>
  );
}
