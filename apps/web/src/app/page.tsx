import {classroomEnabled} from "@/auth";
import {Login} from "./login";

export const dynamic = "force-dynamic";

export default async function Home({searchParams}: {searchParams: Promise<{error?: string}>}) {
  const {error} = await searchParams;
  return <Login googleEnabled={classroomEnabled()} googleError={Boolean(error)} />;
}
