import LoginCard from "@/components/auth/LoginCard";
import { SiteLogo } from "@/components/SiteLogo";

export default function Login() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-gradient-to-br from-zinc-50 to-zinc-100">
      <div className="mb-10">
        <SiteLogo />
      </div>
      <LoginCard />
    </div>
  );
}
