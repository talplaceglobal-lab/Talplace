"use client";

import { useEffect } from "react";
import { useParams, useRouter } from "next/navigation";

export default function AgentRepostPublicRedirect() {
  const params = useParams();
  const router = useRouter();
  const id = Array.isArray(params?.id) ? params.id[0] : params?.id;

  useEffect(() => {
    if (id) {
      router.replace(`/new-listings/${encodeURIComponent(String(id))}?source=AGENT_REPOST`);
    }
  }, [id, router]);

  return (
    <main className="flex min-h-[50vh] items-center justify-center">
      <p className="text-sm text-gray-500">Loading property...</p>
    </main>
  );
}