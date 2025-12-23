import RegisterCard from "@/components/auth/RegisterCard";
import { SiteLogo } from "@/components/SiteLogo";

export default function Register() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-gradient-to-br from-zinc-50 to-zinc-100">
      <div className="mb-10">
        <SiteLogo />
      </div>
      <RegisterCard />
    </div>
  );
}
