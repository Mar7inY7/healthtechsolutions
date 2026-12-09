import { useRouter } from "next/router";
import { IconButton } from "@mui/material";
import React from "react";
import { PiCaretLeftBold, PiCaretRightBold } from "react-icons/pi";

interface PaginatorProps {
  pages: number;
  route: string;
  users?: boolean;
  role?: number;
}

const Paginator: React.FC<PaginatorProps> = (props) => {
  const router = useRouter();
  const pages = Math.max(props.pages, 1);
  const page = Math.min(Number(router.query.page) || 1, pages);

  const go = (next: number) =>
    router.push(
      `${props.route}?page=${next}${
        props.users ? `&name=${router.query.name ?? ""}` : ""
      }${props.role ? `&role=${props.role}` : ""}`
    );

  return (
    <div className="flex justify-end items-center gap-1 whitespace-nowrap">
      <IconButton
        aria-label="Página anterior"
        disabled={page <= 1}
        onClick={() => go(page - 1)}
      >
        <PiCaretLeftBold size={18} />
      </IconButton>
      <p className="text-muted text-sm">
        Página <b className="text-ink">{page}</b> de {pages}
      </p>
      <IconButton
        aria-label="Página siguiente"
        disabled={page >= pages}
        onClick={() => go(page + 1)}
      >
        <PiCaretRightBold size={18} />
      </IconButton>
    </div>
  );
};

export default Paginator;
