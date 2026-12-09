import React from "react";
import {
  PiFirstAidKitDuotone,
  PiHandshakeDuotone,
  PiMoneyDuotone,
  PiStethoscopeDuotone,
  PiUsersDuotone,
} from "react-icons/pi";
import NavItem, { NavRoute } from "./navItem";
import { Auth } from "../types";

interface SidebarAdminProps {
  auth: Auth;
  setSidebarOpened: any;
  sidebarOpened: boolean;
}

const routes: NavRoute[] = [
  { name: "Usuarios", path: "/admin/users", icon: <PiUsersDuotone /> },
  { name: "Planes", path: "/admin/plans", icon: <PiHandshakeDuotone /> },
  {
    name: "Obras sociales",
    path: "/admin/health-insurances",
    icon: <PiFirstAidKitDuotone />,
  },
  {
    name: "Especialidades",
    path: "/admin/specialities",
    icon: <PiStethoscopeDuotone />,
  },
  { name: "Facturación", path: "/admin/billing", icon: <PiMoneyDuotone /> },
];

const SidebarAdmin: React.FC<SidebarAdminProps> = () => (
  <nav
    aria-label="Administración"
    className="w-full xl:w-60 card rounded-lg p-2 flex xl:flex-col gap-1 overflow-x-auto"
  >
    {routes.map((route) => (
      <div key={route.path} className="shrink-0">
        <NavItem {...route} />
      </div>
    ))}
  </nav>
);

export default SidebarAdmin;
