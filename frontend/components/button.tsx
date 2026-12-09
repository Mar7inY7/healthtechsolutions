import MUIButton, { ButtonProps } from "@mui/material/Button";

// El estilo vive en lib/theme.ts
const Button: React.FC<ButtonProps> = ({ variant = "contained", ...props }) => (
  <MUIButton variant={variant} {...props} />
);

export default Button;
