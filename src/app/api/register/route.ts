import { NextRequest, NextResponse } from 'next/server';
import { createUser, findUser } from '@/lib/user';

export async function POST(req: NextRequest) {
  const { username, password } = await req.json();
  if (!username || !password) {
    return NextResponse.json({ error: '用户名和密码不能为空' }, { status: 400 });
  }
  const exist = await findUser(username);
  if (exist) {
    return NextResponse.json({ error: '用户名已存在' }, { status: 400 });
  }
  await createUser(username, password);
  return NextResponse.json({ ok: true });
}

