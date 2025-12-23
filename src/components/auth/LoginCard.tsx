"use client";
import { signIn } from "next-auth/react";
import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Card, CardHeader, CardTitle, CardContent, CardFooter } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";

export default function LoginCard() {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const router = useRouter();

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    const res = await signIn("credentials", {
      username,
      password,
      redirect: false,
    });
    if (res?.ok) {
      router.push("/");
    } else {
      setError("用户名或密码错误，请重试。");
    }
  }

  useEffect(() => {
    if (!error) return;
    const timer = setTimeout(() => setError(""), 3000);
    return () => clearTimeout(timer);
  }, [error]);

  return (
    <>
    <Card className="w-full max-w-md mx-auto p-0 shadow-lg rounded-2xl border-2">
      <CardHeader className="p-6 pt-8 pb-2">
        <CardTitle className="text-3xl font-extrabold text-center">欢迎回来</CardTitle>
        <p className="text-center text-muted-foreground text-[1rem] mt-3">继续你的知识创作之旅<br />
          发现和探索新思路 🔮</p>
      </CardHeader>
      <form onSubmit={handleSubmit} autoComplete="on">
        <CardContent className="pt-4 pb-6 px-6 space-y-6">
          <div>
            <Label htmlFor="username" className="mb-1.5 block">用户名</Label>
            <Input
              id="username"
              type="text"
              autoComplete="username"
              placeholder="输入用户名"
              value={username}
              onChange={e => setUsername(e.target.value)}
              required
            />
          </div>
          <div>
            <Label htmlFor="password" className="mb-1.5 block">密码</Label>
            <Input
              id="password"
              type="password"
              autoComplete="current-password"
              placeholder="输入密码"
              value={password}
              onChange={e => setPassword(e.target.value)}
              required
            />
          </div>
        </CardContent>
        <CardFooter className="flex flex-col gap-4 px-6 pb-6 pt-0">
          <Button type="submit" className="w-full mt-2">登录</Button>
          <div className="text-sm text-center text-zinc-500">
            还没有账号？ <a href="/register" className="underline text-primary">注册</a>
          </div>
        </CardFooter>
      </form>
    </Card>
    {error && (
      <div className="pointer-events-none fixed bottom-6 left-0 right-0 z-50 flex justify-center">
        <div className="pointer-events-auto rounded-full bg-red-500 px-4 py-2 text-sm text-white shadow-lg">
          {error}
        </div>
      </div>
    )}
    </>
  );
}
