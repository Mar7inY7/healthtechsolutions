import React from "react";
import { TubeArt } from "./tube";

// Panel del login y el registro: el video con el velo verde, ahora con la
// forma de hoja y el tubo del logo
const AuthPanel: React.FC<{ video: number; className?: string }> = ({
  video,
  className,
}) => (
  <aside
    className={`hidden md:block relative overflow-hidden m-4 rounded-[56px_14px_56px_14px] bg-brand-900 ${
      className ?? ""
    }`}
  >
    <video
      className="absolute inset-0 h-full w-full object-cover"
      autoPlay
      muted
      loop
      playsInline
      aria-hidden
    >
      <source src={`/${video}.mp4`} type="video/mp4" />
    </video>
    <div className="absolute inset-0 bg-gradient-to-t from-brand-900 via-brand-900/70 to-brand-700/40" />
    <div className="absolute inset-0 bg-[radial-gradient(34rem_26rem_at_86%_8%,rgba(79,189,131,.5),transparent_65%),radial-gradient(30rem_22rem_at_10%_100%,rgba(38,168,172,.4),transparent_65%)]" />
    <TubeArt className="absolute -top-2 right-6 w-[70%]" />
    <div className="absolute inset-x-0 bottom-0 p-10 lg:p-14 text-white">
      <p className="heading text-4xl lg:text-5xl leading-[1.08] max-w-[13ch]">
        Tu médico, a una videollamada.
      </p>
      <p className="mt-4 text-lg text-brand-100 max-w-[38ch]">
        Elegí profesional, reservá tu turno y atendete desde donde estés.
      </p>
    </div>
  </aside>
);

export default AuthPanel;
