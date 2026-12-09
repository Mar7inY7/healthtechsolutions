import SpecialityChip from "./specialityChip";
import { Chip } from "@mui/material";
import React from "react";
import { useRouter } from "next/router";
import Link from "next/link";
import moment from "moment";
import {
  PiBriefcaseDuotone,
  PiCrownSimpleFill,
  PiStethoscopeDuotone,
} from "react-icons/pi";
import Rate from "./rate";
import Button from "./button";

export interface DoctorProps {
  fullName: string;
  photo?: string;
  description: string;
  id: number;
  rate: number;
  count: number;
  planId?: number;
  seniority: number;
  specialities: any[];
  experience: Date;
}

const Doctor: React.FC<DoctorProps> = (props) => {
  const router = useRouter();
  const years = moment().diff(moment(props.experience), "years");
  const premium = props.planId === 3;

  return (
    <article
      className={`group card card-hover w-full rounded-leaf p-4 sm:p-5 flex flex-col sm:flex-row gap-5 ${
        premium ? "gold-glow" : ""
      }`}
    >
      <div className="w-full sm:w-44 h-52 sm:h-44 shrink-0 rounded-leaf overflow-hidden bg-brand-100">
        {props.photo ? (
          <img
            src={`${process.env.NEXT_PUBLIC_API_URL}/uploads/user/images/${props.photo}`}
            alt={props.fullName}
            className="h-full w-full object-cover transition-transform duration-500 motion-safe:group-hover:scale-105"
          />
        ) : (
          <span className="h-full grid place-items-center text-6xl text-brand-700">
            <PiStethoscopeDuotone />
          </span>
        )}
      </div>
      <div className="grow min-w-0 flex flex-col gap-3">
        <div className="flex flex-wrap items-start justify-between gap-x-6 gap-y-2">
          <div>
            <h2 className="heading text-2xl">{props.fullName}</h2>
            <div className="flex flex-wrap gap-2 mt-2">
              {props.specialities.map((spec: any) => (
                <SpecialityChip key={spec.id} id={spec.id} name={spec.name} />
              ))}
              {premium && (
                <Chip
                  size="small"
                  icon={<PiCrownSimpleFill color="#8a6100" />}
                  label="Premium"
                  sx={{ background: "#fdf3d7", color: "#6b4b00" }}
                />
              )}
            </div>
          </div>
          <Rate rate={props.rate} count={props.count} />
        </div>
        <p className="line-clamp-2 text-muted max-w-[75ch]">
          {props.description || "Todavía no cargó una descripción"}
        </p>
        <div className="mt-auto flex flex-wrap items-center justify-between gap-3">
          <p className="flex items-center gap-2 text-muted">
            <PiBriefcaseDuotone className="text-primary text-xl" aria-hidden />
            {years > 0
              ? `${years} ${years === 1 ? "año" : "años"} de experiencia`
              : `Desde ${moment(props.experience).format("YYYY")}`}
          </p>
          <Link href={`${router.pathname}/${props.id}`} tabIndex={-1}>
            <Button>Ver turnos</Button>
          </Link>
        </div>
      </div>
    </article>
  );
};

export default Doctor;
