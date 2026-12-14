import type { Metadata } from "next";
import { Suspense } from "react";
import { requireRole } from "@/lib/auth/guard";
import { ROLE_LABEL } from "@/lib/auth/roles";
import { listUsers } from "@/lib/services/user";
import { UserForm } from "./user-form";

export const metadata: Metadata = { title: "Admin prodi" };

export default function AdminPage() {
  return (
    <>
      <h1 className="mb-6 font-draft text-3xl font-semibold tracking-[-0.02em]">Pengguna</h1>
      <div className="grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_22rem]">
        <Suspense fallback={<p className="text-muted-foreground">Memuat daftar pengguna...</p>}>
          <UserTable />
        </Suspense>
        <UserForm />
      </div>
    </>
  );
}

async function UserTable() {
  await requireRole("ADMIN");
  const users = await listUsers();

  return (
    <div className="overflow-x-auto rounded-xl border bg-card shadow-sm">
      <table className="w-full text-left">
        <thead className="border-b text-sm text-muted-foreground">
          <tr>
            <th scope="col" className="px-5 py-3 font-medium">Nama</th>
            <th scope="col" className="px-5 py-3 font-medium">Peran</th>
            <th scope="col" className="px-5 py-3 font-medium">NIM/NIDN</th>
            <th scope="col" className="px-5 py-3 font-medium">Email</th>
          </tr>
        </thead>
        <tbody className="divide-y">
          {users.map(({ id, nama, role, nimNidn, email }) => (
            <tr key={id}>
              <td className="px-5 py-3 font-medium whitespace-nowrap">{nama}</td>
              <td className="px-5 py-3 whitespace-nowrap">{ROLE_LABEL[role]}</td>
              <td className="px-5 py-3 tabular-nums">{nimNidn}</td>
              <td className="px-5 py-3">{email}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
