import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { DocumentsShell } from "@/components/documents/DocumentsShell";

export default async function Home() {
  const session = await auth();

  if (!session?.user) {
    redirect("/login");
  }

  const user = session.user as { id: string; username?: string };

  return (
    <div className="flex min-h-screen">
      <main className="flex h-screen w-screen flex-col">
        <DocumentsShell user={user} />
      </main>
    </div>
  );
}
