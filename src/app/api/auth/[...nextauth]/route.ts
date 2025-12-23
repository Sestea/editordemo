import NextAuth, { type NextAuthOptions } from 'next-auth';
import { type JWT } from 'next-auth/jwt';
import CredentialsProvider from 'next-auth/providers/credentials';
import { validateUser } from '@/lib/user';

export const authOptions: NextAuthOptions = {
  providers: [
    CredentialsProvider({
      name: 'Credentials',
      credentials: {
        username: { label: 'Username', type: 'text', placeholder: '用户名' },
        password: { label: 'Password', type: 'password', placeholder: '密码' }
      },
      authorize: async (credentials) => {
        if (!credentials) return null;
        const user = await validateUser(credentials.username, credentials.password);
        if (user) {
          return { id: user.id + '', username: user.username };
        }
        return null;
      }
    })
  ],
  session: {
    strategy: 'jwt'
  },
  pages: {
    signIn: '/login'
  },
  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        const authToken = token as JWT & { id?: string; username?: string };
        const authUser = user as { id: string; username?: string };
        authToken.id = authUser.id;
        authToken.username = authUser.username;
        return authToken;
      }
      return token;
    },
    async session({ session, token }) {
      if (session.user) {
        const authToken = token as JWT & { id?: string; username?: string };
        const sessionUser = session.user as typeof session.user & { id?: string; username?: string };
        sessionUser.id = authToken.id;
        sessionUser.username = authToken.username;
      }
      return session;
    },
  },
  secret: process.env.NEXTAUTH_SECRET,
};

const handler = NextAuth(authOptions);

export { handler as GET, handler as POST };

