import React, { useId } from "react";

/**
 * El motivo del logo: el tubo del estetoscopio que termina en su campana.
 * Reemplaza a la linea con punto que separaba las secciones.
 */
export const TubeDivider: React.FC<{ className?: string }> = ({ className }) => (
  <div
    aria-hidden
    className={`flex items-center w-3/4 mx-auto my-3 ${className ?? ""}`}
  >
    <span className="h-px grow bg-gradient-to-r from-transparent to-brand-300" />
    <span className="mx-2 size-3 rounded-full border-2 border-brand-500 grid place-items-center">
      <span className="size-1 rounded-full bg-brand-500" />
    </span>
    <span className="h-px grow bg-gradient-to-l from-transparent to-brand-300" />
  </div>
);

const TUBE =
  "M54 -10V62c0 44 32 70 70 70s70-26 70-70V-10M124 132v28c0 46 34 74 78 74s78-28 78-74v-34c0-34 24-56 56-56";

// El tramo que recorre el pulso: del cuerpo a la campana
const PULSE =
  "M124 132v28c0 46 34 74 78 74s78-28 78-74v-34c0-34 24-56 56-56";

/**
 * Tubo grande que se dibuja solo. Decorativo: va detras del contenido. Con
 * `live`, un pulso de luz recorre el tubo hasta la campana.
 */
export const TubeArt: React.FC<{ className?: string; live?: boolean }> = ({
  className,
  live,
}) => {
  const id = useId();

  return (
    <svg
      aria-hidden
      viewBox="0 0 420 260"
      fill="none"
      preserveAspectRatio="xMaxYMid meet"
      className={`overflow-visible ${className ?? ""}`}
    >
      <defs>
        <linearGradient id={`${id}t`} gradientUnits="userSpaceOnUse" x1="54" y1="0" x2="384" y2="90">
          <stop stopColor="#0c7a4d" />
          <stop offset=".55" stopColor="#27ae68" />
          <stop offset="1" stopColor="#9ff0c0" />
        </linearGradient>
        <radialGradient id={`${id}g`}>
          <stop stopColor="#9ff0c0" stopOpacity=".55" />
          <stop offset=".45" stopColor="#4fbd83" stopOpacity=".2" />
          <stop offset="1" stopColor="#4fbd83" stopOpacity="0" />
        </radialGradient>
      </defs>
      <circle cx="360" cy="70" r="150" fill={`url(#${id}g)`} />
      <path
        className="tube-path motion-safe:animate-draw"
        pathLength={1}
        d={TUBE}
        stroke={`url(#${id}t)`}
        strokeWidth="7"
        strokeLinecap="round"
      />
      {live && (
        <path
          className="tube-pulse hidden motion-safe:block"
          pathLength={1}
          d={PULSE}
          stroke="#e9fff2"
          strokeWidth="5"
          strokeLinecap="round"
        />
      )}
      <circle cx="360" cy="70" r="24" stroke="#9ff0c0" strokeWidth="7" />
      <circle
        cx="360"
        cy="70"
        r="8"
        fill="#e9fff2"
        className={live ? "motion-safe:animate-beat" : ""}
        style={{ transformBox: "fill-box", transformOrigin: "center" }}
      />
    </svg>
  );
};
