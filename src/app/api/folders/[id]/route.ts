import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/auth";
import { deleteFolder, updateFolder } from "@/lib/folders";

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
  const folderId = Number(id);
  const { name } = await req.json();

  if (!name || !name.trim()) {
    return NextResponse.json({ error: "文件夹名称不能为空" }, { status: 400 });
  }

  const folder = await updateFolder(userId, folderId, name.trim());
  return NextResponse.json(folder);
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
  const folderId = Number(id);

  await deleteFolder(userId, folderId);
  return NextResponse.json({ ok: true });
}

