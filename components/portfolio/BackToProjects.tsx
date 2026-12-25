"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { LinkPending } from "@/components/motion/LinkPending";
import { BACK_LINK } from "@/components/portfolio/PageHeader";
import { returnToList } from "@/lib/projectList";

/** Back to the row they left, or to the list for anyone who came straight here. */
export function BackToProjects() {
  const router = useRouter();
  return (
    <Link
      href="/#work"
      onNavigate={(event) => {
        const path = returnToList();
        if (!path) return;
        event.preventDefault();
        router.push(path, { scroll: false });
      }}
      className={BACK_LINK}
    >
      <ArrowLeft className="size-4 shrink-0" aria-hidden="true" />
      All projects
      <LinkPending />
    </Link>
  );
}
