import { SignIn } from "@clerk/nextjs";
import Image from "next/image";
import AuthPage from "@/components/auth/auth-page";
import { clerkAppearance } from "@/lib/clerk";

export const metadata = { title: "Entrar" };

export default function SignInPage() {
  return (
    <AuthPage
      panelClassName="bg-primary-500"
      panel={
        <div className="relative mt-auto h-[640px] max-h-[80vh] w-full max-w-[540px] overflow-hidden rounded-t-full">
          <Image
            src="/images/hero-vira-lata.jpg"
            alt="Filhote de vira-lata caramelo sentado na calçada"
            fill
            sizes="540px"
            className="object-cover object-[45%_70%]"
          />
        </div>
      }
    >
      <SignIn appearance={clerkAppearance} signUpUrl="/sign-up" />
    </AuthPage>
  );
}
