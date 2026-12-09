import React, { ReactElement, useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/router";
import axios from "axios";
import moment from "moment";
import "moment/locale/es";
import { Badge, Divider, IconButton, Menu, MenuItem, Tooltip } from "@mui/material";
import { PiBellDuotone, PiCaretDownBold, PiListBold } from "react-icons/pi";
import Avatar from "../avatar";
import { Auth } from "../../types";
import { NotificationResponseDto } from "../dto/notification.dto";
import { notificationHref, notificationText } from "@/lib/notifications";

interface NavbarProps {
  auth: Auth;
  setSidebarOpened: any;
  sidebarOpened: boolean;
  renderSidebar: boolean;
  leftElement?: ReactElement;
  renderProfile: boolean;
}

const Navbar: React.FC<NavbarProps> = (props) => {
  const router = useRouter();
  const [profileAnchor, setProfileAnchor] = useState<null | HTMLElement>(null);
  const [bellAnchor, setBellAnchor] = useState<null | HTMLElement>(null);
  const [notifications, setNotifications] = useState<NotificationResponseDto[]>(
    []
  );

  const options = {
    withCredentials: true,
    headers: { Authorization: `Bearer ${props.auth?.token}` },
  };
  const url = `${process.env.NEXT_PUBLIC_API_URL}/notification`;
  const unread = notifications.filter((n) => !n.readed).length;

  const load = async () => {
    const { data } = await axios.get(`${url}/${props.auth.id}`, options);
    setNotifications(
      data.filter(
        (n: NotificationResponseDto) => n.type !== "meeting" || n.meeting
      )
    );
  };

  useEffect(() => {
    moment.locale("es");
    if (props.auth) load().catch(console.log);
  }, []);

  const markAsRead = (id: number) =>
    axios.patch(`${url}/${id}`, {}, options).then(load).catch(console.log);

  const markAllAsRead = () =>
    axios
      .patch(`${url}/readAll/${props.auth.id}`, {}, options)
      .then(load)
      .catch(console.log);

  const open = (n: NotificationResponseDto) => {
    setBellAnchor(null);
    if (!n.readed) markAsRead(n.id);
    const href = notificationHref(n);
    if (href) router.push(href);
  };

  return (
    <header
      className={`h-16 md:h-20 shrink-0 px-4 md:px-8 flex items-center justify-between sticky top-0 z-10 bg-[#f3f6f4]/30 backdrop-blur-lg ${
        props.leftElement ? "" : "md:justify-end"
      }`}
    >
      {props.leftElement}
      {props.renderSidebar && (
        <IconButton
          className="md:hidden"
          aria-label="Abrir menú"
          onClick={() => props.setSidebarOpened(!props.sidebarOpened)}
        >
          <PiListBold size={24} />
        </IconButton>
      )}
      <Link href="/" className="md:hidden" aria-label="Inicio">
        <Image src="/logo.png" width={150} height={34} alt="HealthTech" unoptimized />
      </Link>
      {props.renderProfile && (
        <div className="flex items-center gap-2">
          <Tooltip title="Notificaciones">
            <IconButton
              aria-label={`Notificaciones, ${unread} sin leer`}
              onClick={(e) => setBellAnchor(e.currentTarget)}
              className="text-ink"
            >
              <Badge badgeContent={unread} color="primary">
                <PiBellDuotone size={24} />
              </Badge>
            </IconButton>
          </Tooltip>
          <Menu
            anchorEl={bellAnchor}
            open={Boolean(bellAnchor)}
            onClose={() => setBellAnchor(null)}
            transformOrigin={{ horizontal: "right", vertical: "top" }}
            anchorOrigin={{ horizontal: "right", vertical: "bottom" }}
            slotProps={{ paper: { sx: { width: 400, maxWidth: "92vw", mt: 1 } } }}
          >
            <div className="flex items-center justify-between gap-4 px-4 pt-1 pb-2">
              <p className="heading text-lg">Notificaciones</p>
              {unread > 0 && (
                <button
                  className="text-sm text-primary font-semibold min-h-[40px] px-2 hover:underline"
                  onClick={markAllAsRead}
                >
                  Marcar todas como leídas
                </button>
              )}
            </div>
            <Divider />
            {notifications.length === 0 && (
              <p className="px-4 py-6 text-muted">No tenés notificaciones</p>
            )}
            <div className="max-h-96 overflow-y-auto">
              {notifications.map((n) => (
                <MenuItem
                  key={n.id}
                  onClick={() => open(n)}
                  sx={{ whiteSpace: "normal", alignItems: "flex-start", gap: 1.5, py: 1.5 }}
                >
                  <span
                    className={`mt-2 size-2 shrink-0 rounded-full ${
                      n.readed ? "bg-transparent" : "bg-brand-500"
                    }`}
                  />
                  <span>
                    <span className={n.readed ? "" : "font-semibold"}>
                      {notificationText(n)}
                    </span>
                    <span className="block text-sm text-muted mt-1">
                      {moment(n.created_at).fromNow()}
                    </span>
                  </span>
                </MenuItem>
              ))}
            </div>
          </Menu>
          <button
            className="hidden md:flex items-center gap-2 min-h-[48px] pl-2 pr-3 rounded-leaf-sm hover:bg-white transition-colors"
            aria-label="Cuenta"
            onClick={(e) => setProfileAnchor(e.currentTarget)}
          >
            <Avatar
              name={props.auth.name}
              surname={props.auth.surname}
              photo={props.auth.photo}
              labelProps={{ className: "font-medium" }}
            />
            <PiCaretDownBold
              className={`text-muted transition-transform ${
                profileAnchor ? "rotate-180" : ""
              }`}
            />
          </button>
          <Menu
            anchorEl={profileAnchor}
            open={Boolean(profileAnchor)}
            onClose={() => setProfileAnchor(null)}
            onClick={() => setProfileAnchor(null)}
            transformOrigin={{ horizontal: "right", vertical: "top" }}
            anchorOrigin={{ horizontal: "right", vertical: "bottom" }}
            slotProps={{ paper: { sx: { minWidth: 220, mt: 1 } } }}
          >
            <MenuItem onClick={() => router.push("/profile")}>Perfil</MenuItem>
            {props.auth.role === "user" && (
              <MenuItem onClick={() => router.push("/register_doctor")}>
                ¿Sos profesional médico?
              </MenuItem>
            )}
            <Divider />
            <MenuItem onClick={() => router.push("/logout")}>
              Cerrar sesión
            </MenuItem>
          </Menu>
        </div>
      )}
    </header>
  );
};

export default Navbar;
