import type { Metadata } from "next";
import { Suspense } from "react";
import { PageHead } from "@/components/page-head";
import { requireUser } from "@/lib/auth/guard";
import { ROLE_LABEL } from "@/lib/auth/roles";
import { PasswordForm } from "./password-form";

export const metadata: Metadata = { title: "Akun" };

export default function AccountPage() {
  return (
    <>
      <PageHead title="Akun">Data dirimu di ReVisit dan kata sandi untuk masuk.</PageHead>
      <div className="grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_22rem]">
        <Suspense fallback={<p className="text-muted-foreground">Memuat akunmu...</p>}>
          <Profile />
        </Suspense>
        <PasswordForm />
      </div>
    </>
  );
}

async function Profile() {
  const user = await requireUser();
  const rows = [
    ["Nama", user.name],
    ["Email", user.email],
    ["Peran", ROLE_LABEL[user.role]],
  ];

  return (
    <div>
      <dl className="ruled divide-y">
        {rows.map(([label, value]) => (
          <div key={label} className="grid gap-1 p-5 sm:grid-cols-[10rem_1fr]">
            <dt className="text-muted-foreground">{label}</dt>
            <dd className="font-medium">{value}</dd>
          </div>
        ))}
      </dl>
      <p className="mt-3 text-sm text-muted-foreground">
        Ada data yang salah? Admin prodi bisa memperbaikinya. Perubahan terlihat di sini setelah kamu masuk lagi.
      </p>
    </div>
  );
}
