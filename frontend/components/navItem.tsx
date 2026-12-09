import Link from "next/link";
import { useRouter } from "next/router";
import React, { ReactElement } from "react";

export interface NavRoute {
  name: string;
  path: string;
  icon: ReactElement;
  hide?: boolean;
}

const NavItem: React.FC<NavRoute & { onClick?: () => void }> = (props) => {
  const { pathname } = useRouter();

  const selected =
    props.path === "/"
      ? pathname === "/"
      : pathname === props.path || pathname.startsWith(`${props.path}/`);

  return (
    <Link
      href={props.path}
      onClick={props.onClick}
      aria-current={selected ? "page" : undefined}
      className={`group flex items-center gap-3 min-h-[46px] px-4 py-2 rounded-leaf-sm text-[.95rem] leading-tight transition-colors ${
        selected
          ? "lit text-white font-semibold"
          : "text-ink hover:bg-brand-100/60"
      }`}
    >
      <span
        aria-hidden
        className={`text-[1.4rem] shrink-0 transition-transform motion-safe:group-hover:scale-110 ${
          selected ? "text-white" : "text-primary"
        }`}
      >
        {props.icon}
      </span>
      {props.name}
    </Link>
  );
};

export default NavItem;
