import React, { useState } from "react";
import { InputAdornment, TextField, TextFieldProps } from "@mui/material";
import { useTheme } from "@mui/material/styles";
import { PiEyeBold, PiEyeSlashBold } from "react-icons/pi";
import IconButton from "@mui/material/IconButton";

type ExtendedTextFieldProps = TextFieldProps & {
  startadornment?: any;
  endadornment?: any;
};

const Input: React.FC<ExtendedTextFieldProps> = ({
  startadornment,
  endadornment,
  ...props
}) => {
  const theme = useTheme();
  const [showPassword, setShowPassword] = useState(false);

  const passwordToggle = (
    <InputAdornment position="end">
      <IconButton
        edge="end"
        aria-label={showPassword ? "Ocultar contraseña" : "Mostrar contraseña"}
        onClick={() => setShowPassword(!showPassword)}
      >
        {showPassword ? <PiEyeSlashBold /> : <PiEyeBold />}
      </IconButton>
    </InputAdornment>
  );

  return (
    <TextField
      variant="outlined"
      {...props}
      type={props.type === "password" && showPassword ? "text" : props.type}
      InputLabelProps={{
        sx: { color: theme.palette.text.secondary },
        shrink: true,
      }}
      InputProps={{
        startAdornment: startadornment && (
          <InputAdornment position="start">{startadornment}</InputAdornment>
        ),
        endAdornment: props.type === "password" ? passwordToggle : endadornment,
        ...props.InputProps,
      }}
      sx={{
        "& .MuiInputBase-input": { color: theme.palette.secondary.main },
        ...props.sx,
      }}
    />
  );
};

export default Input;
