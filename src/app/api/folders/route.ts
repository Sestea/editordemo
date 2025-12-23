import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/app/api/auth/[...nextauth]/route";
import { createFolder, listFolders } from "@/lib/folders";

export async function GET() {
  const session = await getServerSession(authOptions as any);
  const user = (session as any)?.user;
  if (!user || !user.id) {
    return NextResponse.json({ error: "未登录" }, { status: 401 });
  }
  const userId = Number(user.id);
  const folders = await listFolders(userId);
  return NextResponse.json({ items: folders });
}

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions as any);
  const user = (session as any)?.user;
  if (!user || !user.id) {
    return NextResponse.json({ error: "未登录" }, { status: 401 });
  }
  const userId = Number(user.id);
  const { name } = await req.json();
  const safeName = (name || "").trim() || "未命名文件夹";
  const folder = await createFolder(userId, safeName);
  return NextResponse.json(folder, { status: 201 });
}

