import NextAuth from "next-auth";
import Google from "next-auth/providers/google";
import {emailSchema} from "@/lib/classroom-model";

export function classroomEnabled() {
  return Boolean(process.env.AUTH_GOOGLE_ID && process.env.AUTH_GOOGLE_SECRET &&
    (process.env.AUTH_SECRET?.length ?? 0) >= 32 && process.env.DATABASE_URL &&
    process.env.HUA_INSTRUCTOR_EMAILS?.trim() && process.env.AUTH_URL);
}

export function instructorEmail(email: string) {
  return (process.env.HUA_INSTRUCTOR_EMAILS ?? "").toLowerCase().split(",")
    .some(entry => entry.trim() === email);
}

declare module "next-auth" {
  interface Session {
    googleSubject?: string;
  }
}

export const {handlers, auth, signIn, signOut} = NextAuth(() => ({
  providers: classroomEnabled() ? [Google({
    checks: ["pkce", "state", "nonce"],
    authorization: {params: {prompt: "select_account"}},
  })] : [],
  pages: {signIn: "/", error: "/"},
  session: {strategy: "jwt", maxAge: 8 * 60 * 60},
  callbacks: {
    signIn({account, profile}) {
      const email = emailSchema.safeParse(profile?.email);
      if (account?.provider !== "google" || profile?.email_verified !== true || !email.success) return false;
      const domain = email.data.split("@")[1];
      return domain === "gmail.com" || profile.hd === domain;
    },
    jwt({token, account}) {
      if (account?.provider === "google") token.googleSubject = account.providerAccountId;
      return token;
    },
    session({session, token}) {
      if (typeof token.googleSubject === "string") session.googleSubject = token.googleSubject;
      return session;
    },
  },
}));
