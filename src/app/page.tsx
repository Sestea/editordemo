import { getServerSession } from "next-auth";
import { redirect } from "next/navigation";
import { authOptions } from "@/app/api/auth/[...nextauth]/route";
import { DocumentsShell } from "@/components/documents/DocumentsShell";

export default async function Home() {
  let session = null;

  try {
    session = await getServerSession(authOptions as any);
  } catch (error) {
    console.error("getServerSession error, treat as no session", error);
  }

  if (!session) {
    redirect("/login");
  }

  const user = (session as any).user as { id: string; username?: string };

  return (
    <div className="flex min-h-screen">
      <main className="flex h-screen w-screen flex-col">
        <DocumentsShell user={user} />
      </main>
    </div>
  );
}
