import React, { ReactElement } from "react";
import { Avatar as MUIAvatar } from "@mui/material";
import { BRAND, leaf } from "@/constants";

interface AvatarProps {
  name: string;
  surname: string;
  photo?: string;
  labelProps?: {
    className?: string;
    position?: "top" | "left" | "right" | "bottom";
  };
  size?: number;
  className?: string;
  icon?: ReactElement;
  rootClassName?: string;
  onClick?: any;
}

const positions = {
  top: "flex-col-reverse gap-1",
  bottom: "flex-col gap-1",
  right: "flex-row gap-2",
  left: "flex-row-reverse gap-2",
};

// Retrato con la forma de hoja del logo
const Avatar: React.FC<AvatarProps> = ({ size = 40, ...props }) => (
  <div
    className={`flex items-center ${
      positions[props.labelProps?.position ?? "right"]
    } ${props.rootClassName ?? ""}`}
    onClick={props.onClick}
  >
    <MUIAvatar
      variant="square"
      alt={`${props.name} ${props.surname}`}
      src={
        props.photo
          ? `${process.env.NEXT_PUBLIC_API_URL}/uploads/user/images/${props.photo}`
          : undefined
      }
      className={props.className}
      sx={{
        bgcolor: BRAND[100],
        color: BRAND[800],
        fontWeight: 600,
        fontSize: size * 0.36,
        width: size,
        height: size,
        borderRadius: leaf(size * 0.34, size * 0.1),
      }}
    >
      {props.icon ??
        `${props.name?.charAt(0)}${props.surname?.charAt(0)}`.toUpperCase()}
    </MUIAvatar>
    <span className={props.labelProps?.className}>
      {props.name} {props.surname}
    </span>
  </div>
);

export default Avatar;
