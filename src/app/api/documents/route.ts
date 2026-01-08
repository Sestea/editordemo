import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/auth";
import { createDocument, listDocuments } from "@/lib/documents";

export async function GET() {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "未登录" }, { status: 401 });
  }
  const userId = Number((session.user as any).id);
  const docs = await listDocuments(userId);
  return NextResponse.json({ items: docs });
}

export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "未登录" }, { status: 401 });
  }
  const userId = Number((session.user as any).id);
  const { title, content, folder_id } = await req.json();
  const safeTitle = (title || "").trim() || "未命名文档";
  const folderId = folder_id !== undefined ? (folder_id === null ? null : Number(folder_id)) : null;
  const doc = await createDocument(userId, safeTitle, content ?? "", "", folderId);
  return NextResponse.json(doc, { status: 201 });
}


