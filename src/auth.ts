import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";
import { validateUser } from "@/lib/user";

export const { handlers, signIn, signOut, auth } = NextAuth({
  providers: [
    Credentials({
      name: "Credentials",
      credentials: {
        username: { label: "Username", type: "text", placeholder: "用户名" },
        password: { label: "Password", type: "password", placeholder: "密码" },
      },
      authorize: async (credentials) => {
        if (!credentials?.username || !credentials?.password) {
          return null;
        }
        
        const user = await validateUser(
          credentials.username as string,
          credentials.password as string
        );
        
        if (user) {
          return {
            id: user.id.toString(),
            name: user.username,
            username: user.username,
          };
        }
        
        return null;
      },
    }),
  ],
  pages: {
    signIn: "/login",
  },
  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        token.id = user.id;
        token.username = (user as any).username;
      }
      return token;
    },
    async session({ session, token }) {
      if (token && session.user) {
        (session.user as any).id = token.id;
        (session.user as any).username = token.username;
      }
      return session;
    },
  },
  session: {
    strategy: "jwt",
  },
  secret: process.env.NEXTAUTH_SECRET,
});
