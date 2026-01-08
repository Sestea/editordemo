import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/auth";
import { createFolder, listFolders } from "@/lib/folders";

export async function GET() {
  const session = await auth();
  const user = session?.user;
  if (!user?.id) {
    return NextResponse.json({ error: "未登录" }, { status: 401 });
  }
  const userId = Number((user as any).id);
  const folders = await listFolders(userId);
  return NextResponse.json({ items: folders });
}

export async function POST(req: NextRequest) {
  const session = await auth();
  const user = session?.user;
  if (!user?.id) {
    return NextResponse.json({ error: "未登录" }, { status: 401 });
  }
  const userId = Number((user as any).id);
  const { name } = await req.json();
  const safeName = (name || "").trim() || "未命名文件夹";
  const folder = await createFolder(userId, safeName);
  return NextResponse.json(folder, { status: 201 });
}

