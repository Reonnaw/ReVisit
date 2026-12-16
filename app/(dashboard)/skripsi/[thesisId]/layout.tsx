import { Suspense } from "react";
import { MarkVisited } from "@/components/visit-marker";
import { requireUser } from "@/lib/auth/guard";

export default function ThesisLayout({ children, params }: LayoutProps<"/skripsi/[thesisId]">) {
  return (
    <>
      {children}
      <Suspense fallback={null}>
        <Visit params={params} />
      </Suspense>
    </>
  );
}

async function Visit({ params }: Pick<LayoutProps<"/skripsi/[thesisId]">, "params">) {
  const [user, { thesisId }] = await Promise.all([requireUser(), params]);
  return <MarkVisited userId={user.id} thesisId={thesisId} />;
}
