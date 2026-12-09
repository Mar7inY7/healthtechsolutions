import { Chip } from "@mui/material";

// Cada especialidad conserva siempre su tono, en toda la aplicacion
const TONES = [
  { background: "#e1f4e9", color: "#0a5f3d", borderColor: "#b5e0c6" },
  { background: "#e2eefb", color: "#1d4f86", borderColor: "#bcd6f2" },
  { background: "#fdecd9", color: "#7d430d", borderColor: "#f5d1a6" },
  { background: "#ece6fb", color: "#553a94", borderColor: "#d2c5f1" },
  { background: "#fde5ea", color: "#8e2c46", borderColor: "#f6c3cf" },
  { background: "#daf2f2", color: "#0f5b5a", borderColor: "#aedede" },
];

const SpecialityChip: React.FC<{ id: number; name: string }> = ({ id, name }) => (
  <Chip
    size="small"
    variant="outlined"
    label={name}
    sx={TONES[id % TONES.length]}
  />
);

export default SpecialityChip;
