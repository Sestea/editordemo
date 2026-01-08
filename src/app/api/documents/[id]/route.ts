import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/auth";
import { deleteDocument, getDocumentById, updateDocument } from "@/lib/documents";

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const session = await auth();
  const user = session?.user;
  if (!user?.id) {
    return NextResponse.json({ error: "未登录" }, { status: 401 });
  }
  const userId = Number((user as any).id);
  const { id } = await params;
  const docId = Number(id);

  const doc = await getDocumentById(userId, docId);
  if (!doc) {
    return NextResponse.json({ error: "文档不存在" }, { status: 404 });
  }

  return NextResponse.json(doc);
}

export async function PUT(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const session = await auth();
  const user = session?.user;
  if (!user?.id) {
    return NextResponse.json({ error: "未登录" }, { status: 401 });
  }
  const userId = Number((user as any).id);
  const { id } = await params;
  const docId = Number(id);

  const body = await req.json();
  const title: string | undefined = body.title;
  const content: string | undefined = body.content;
  const tags: string | undefined = body.tags;
  const folder_id: number | null | undefined = body.folder_id !== undefined ? (body.folder_id === null ? null : Number(body.folder_id)) : undefined;

  await updateDocument(userId, docId, { title, content, tags, folder_id });

  return NextResponse.json({ ok: true });
}

export async function DELETE(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const session = await auth();
  const user = session?.user;
  if (!user?.id) {
    return NextResponse.json({ error: "未登录" }, { status: 401 });
  }
  const userId = Number((user as any).id);
  const { id } = await params;
  const docId = Number(id);

  await deleteDocument(userId, docId);
  return NextResponse.json({ ok: true });
}



