import { SignUp } from "@clerk/nextjs";
import { Check } from "lucide-react";
import Image from "next/image";
import AuthPage from "@/components/auth/auth-page";
import { clerkAppearance } from "@/lib/clerk";

export const metadata = { title: "Cadastre-se" };

const BENEFITS = [
  "Recomendações de pets com base nas suas preferências",
  "Quem está doando entra em contato com você",
  "Avisos sobre o andamento da sua solicitação",
];

export default function SignUpPage() {
  return (
    <AuthPage
      panelClassName="bg-sage justify-center pb-16"
      panel={
        <>
          <div className="flex w-full max-w-[480px] flex-col gap-5">
            <h2 className="font-heading text-3xl leading-tight font-bold">
              Com a sua conta, você tem
            </h2>
            <ul className="flex flex-col gap-3.5 text-lg">
              {BENEFITS.map((benefit) => (
                <li key={benefit} className="flex gap-3">
                  <Check
                    className="mt-0.5 size-6 shrink-0"
                    aria-hidden="true"
                  />
                  {benefit}
                </li>
              ))}
            </ul>
          </div>
          <div className="relative h-[420px] max-h-[42vh] w-full max-w-[400px] overflow-hidden rounded-t-full rounded-b-[10px]">
            <Image
              src="/images/hero-vira-lata.jpg"
              alt="Filhote de vira-lata caramelo sentado na calçada"
              fill
              sizes="440px"
              className="object-cover object-[45%_70%]"
            />
          </div>
        </>
      }
    >
      <SignUp appearance={clerkAppearance} signInUrl="/sign-in" />
    </AuthPage>
  );
}
