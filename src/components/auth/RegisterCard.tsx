"use client";
import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Card, CardHeader, CardTitle, CardContent, CardFooter } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";

export default function RegisterCard() {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);
  const router = useRouter();

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setSuccess(false);
    const res = await fetch("/api/register", {
      method: "POST",
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, password })
    });
    if (res.ok) {
      setSuccess(true);
      setTimeout(() => router.push("/login"), 1200);
    } else {
      const data = await res.json();
      setError(data.error || "注册失败，请稍后重试。");
    }
  }

  useEffect(() => {
    if (!error) return;
    const timer = setTimeout(() => setError(""), 3000);
    return () => clearTimeout(timer);
  }, [error]);

  useEffect(() => {
    if (!success) return;
    const timer = setTimeout(() => setSuccess(false), 2000);
    return () => clearTimeout(timer);
  }, [success]);

  return (
    <>
    <Card className="w-full max-w-md mx-auto p-0 shadow-lg rounded-2xl border-2">
      <CardHeader className="p-6 pt-8 pb-2">
        <CardTitle className="text-3xl font-extrabold text-center">欢迎加入</CardTitle>
        <p className="text-center text-muted-foreground text-[1rem] mt-3">开启你的知识管理新体验<br />注册个账号试试 ❤️</p>
      </CardHeader>
      <form onSubmit={handleSubmit} autoComplete="on">
        <CardContent className="pt-4 pb-6 px-6 space-y-6">
          <div>
            <Label htmlFor="register-username" className="mb-1.5 block">用户名</Label>
            <Input
              id="register-username"
              type="text"
              autoComplete="username"
              placeholder="起个名字吧"
              value={username}
              onChange={e => setUsername(e.target.value)}
              required
            />
          </div>
          <div>
            <Label htmlFor="register-password" className="mb-1.5 block">密码</Label>
            <Input
              id="register-password"
              type="password"
              autoComplete="new-password"
              placeholder="请设置密码"
              value={password}
              onChange={e => setPassword(e.target.value)}
              required
            />
          </div>
        </CardContent>
        <CardFooter className="flex flex-col gap-4 px-6 pb-6 pt-0">
          <Button type="submit" className="w-full mt-2">注册</Button>
          <div className="text-sm text-center text-zinc-500">
            已有账号？ <a href="/login" className="underline text-primary">登录</a>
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
    {success && (
      <div className="pointer-events-none fixed bottom-6 left-0 right-0 z-50 flex justify-center">
        <div className="pointer-events-auto rounded-full bg-emerald-500 px-4 py-2 text-sm text-white shadow-lg">
          注册成功，马上为你跳转…
        </div>
      </div>
    )}
    </>
  );
}
