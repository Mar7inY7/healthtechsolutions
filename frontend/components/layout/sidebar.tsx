import React from "react";
import Image from "next/image";
import Link from "next/link";
import { IconButton } from "@mui/material";
import {
  PiChartBarDuotone,
  PiClipboardTextDuotone,
  PiGearSixDuotone,
  PiHouseSimpleDuotone,
  PiQuestionDuotone,
  PiShieldCheckDuotone,
  PiSignOutDuotone,
  PiStethoscopeDuotone,
  PiUserDuotone,
  PiVideoCameraDuotone,
  PiXBold,
} from "react-icons/pi";
import { Auth } from "../../types";
import Avatar from "../avatar";
import NavItem, { NavRoute } from "../navItem";

interface SidebarProps {
  auth: Auth;
  setSidebarOpened: any;
  sidebarOpened: boolean;
}

const Sidebar: React.FC<SidebarProps> = (props) => {
  const { role } = props.auth;

  const top: NavRoute[] = [
    { name: "Inicio", path: "/", icon: <PiHouseSimpleDuotone /> },
    {
      name: "Profesionales",
      path: "/doctors",
      icon: <PiStethoscopeDuotone />,
      hide: role === "doctor",
    },
    { name: "Mis reuniones", path: "/meetings", icon: <PiVideoCameraDuotone /> },
    {
      name: "Mi historia clínica",
      path: "/medical-record",
      icon: <PiClipboardTextDuotone />,
      hide: role === "doctor",
    },
    { name: "Perfil", path: "/profile", icon: <PiUserDuotone /> },
    {
      name: "Configuración",
      path: "/config",
      icon: <PiGearSixDuotone />,
      hide: role !== "doctor",
    },
  ];

  const bottom: NavRoute[] = [
    {
      name: "¿Sos profesional médico?",
      path: "/register_doctor",
      icon: <PiStethoscopeDuotone />,
      hide: role !== "user",
    },
    {
      name: "Administración",
      path: "/admin",
      icon: <PiShieldCheckDuotone />,
      hide: role !== "admin",
    },
    {
      name: "Análisis",
      path: "/analytics",
      icon: <PiChartBarDuotone />,
      hide: role === "user",
    },
    { name: "Preguntas frecuentes", path: "/faq", icon: <PiQuestionDuotone /> },
    { name: "Cerrar sesión", path: "/logout", icon: <PiSignOutDuotone /> },
  ];

  const close = () => props.setSidebarOpened(false);

  const list = (routes: NavRoute[]) => (
    <nav className="flex flex-col gap-1">
      {routes
        .filter((route) => !route.hide)
        .map((route) => (
          <NavItem key={route.path} {...route} onClick={close} />
        ))}
    </nav>
  );

  return (
    <>
      {props.sidebarOpened && (
        <div
          aria-hidden
          onClick={close}
          className="fixed inset-0 z-20 bg-brand-900/40 md:hidden motion-safe:animate-rise"
        />
      )}
      <aside
        className={`fixed md:static top-0 z-30 h-full w-[17.5rem] max-w-[86vw] md:w-64 shrink-0 flex flex-col bg-white md:bg-white/70 border-r border-line transition-[left] duration-300 ease-out ${
          props.sidebarOpened ? "left-0 shadow-lg" : "-left-full"
        }`}
      >
        <div className="h-20 shrink-0 flex items-center justify-between px-5">
          <Link href="/" aria-label="Inicio">
            <Image
              src="/logo.png"
              width={178}
              height={40}
              alt="HealthTech"
              priority
              unoptimized
            />
          </Link>
          <IconButton
            aria-label="Cerrar menú"
            onClick={close}
            className="md:hidden"
          >
            <PiXBold size={20} />
          </IconButton>
        </div>
        <div className="grow flex flex-col gap-6 justify-between overflow-y-auto px-3 pb-5">
          <div>
            <Avatar
              rootClassName="md:hidden px-2 pb-5"
              size={48}
              name={props.auth.name}
              surname={props.auth.surname}
              photo={props.auth.photo}
              labelProps={{ className: "font-semibold" }}
            />
            {list(top)}
          </div>
          <div className="border-t border-line pt-4">{list(bottom)}</div>
        </div>
      </aside>
    </>
  );
};

export default Sidebar;
