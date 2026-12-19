import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { PageHead } from "@/components/page-head";
import { requireRole } from "@/lib/auth/guard";
import { ROLE_LABEL } from "@/lib/auth/roles";
import { listUsers } from "@/lib/services/user";
import { UserForm } from "./user-form";

export const metadata: Metadata = { title: "Admin prodi" };

type Props = Pick<PageProps<"/admin">, "searchParams">;

export default function AdminPage({ searchParams }: Props) {
  return (
    <>
      <PageHead title="Pengguna">Akun mahasiswa, dosen, dan admin prodi. Tidak ada pendaftaran terbuka.</PageHead>
      <Suspense fallback={<p className="text-muted-foreground">Memuat daftar pengguna...</p>}>
        <UserAdmin searchParams={searchParams} />
      </Suspense>
    </>
  );
}

async function UserAdmin({ searchParams }: Props) {
  await requireRole("ADMIN");
  const [users, { ubah }] = await Promise.all([listUsers(), searchParams]);
  const editing = users.find(({ id }) => id === ubah);

  return (
    <div className="grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_22rem]">
      <UserTable users={users} />
      <UserForm key={editing?.id ?? "baru"} user={editing} />
    </div>
  );
}

function UserTable({ users }: { users: Awaited<ReturnType<typeof listUsers>> }) {
  return (
    <div className="relative ruled overflow-x-auto">
      <table className="w-full text-left">
        <thead className="border-b border-foreground/40 text-sm text-muted-foreground">
          <tr>
            <th scope="col" className="px-3.5 py-3 font-medium">Nama</th>
            <th scope="col" className="px-3.5 py-3 font-medium">Peran</th>
            <th scope="col" className="px-3.5 py-3 font-medium">NIM/NIDN</th>
            <th scope="col" className="px-3.5 py-3 font-medium">Email</th>
            <th scope="col" className="px-3.5 py-3 font-medium"><span className="sr-only">Tindakan</span></th>
          </tr>
        </thead>
        <tbody className="divide-y">
          {users.map(({ id, nama, role, nimNidn, email }) => (
            <tr key={id}>
              <td className="px-3.5 py-3 font-medium whitespace-nowrap">{nama}</td>
              <td className="px-3.5 py-3 whitespace-nowrap">{ROLE_LABEL[role]}</td>
              <td className="px-3.5 py-3 tabular-nums">{nimNidn}</td>
              <td className="px-3.5 py-3">{email}</td>
              <td className="px-3.5 py-3">
                <Link href={`/admin?ubah=${id}#form-akun`} className="font-medium text-primary hover:underline">
                  Ubah<span className="sr-only"> akun {nama}</span>
                </Link>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
