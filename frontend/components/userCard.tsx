import React from "react";
import Link from "next/link";
import moment from "moment";
import {
  PiCakeDuotone,
  PiGenderFemaleDuotone,
  PiGenderMaleDuotone,
  PiIdentificationCardDuotone,
} from "react-icons/pi";
import { MeetingResponseDto } from "./dto/meeting.dto";
import Avatar from "./avatar";
import Button from "./button";
import HealthInsurance from "./healthInsurance";
import { TubeDivider } from "./tube";
import { showDni } from "@/lib/dni";

const UserCard: React.FC<MeetingResponseDto> = ({ user }) => (
  <div className="card rounded-leaf p-6 flex flex-col items-center">
    <Avatar
      size={144}
      name={user.name}
      surname={user.surname}
      photo={user.image}
      labelProps={{ className: "hidden" }}
    />
    <h2 className="heading text-2xl text-center mt-4">
      {user.name} {user.surname}
    </h2>
    <p className="text-muted">Paciente</p>
    <TubeDivider />
    <div className="w-full flex flex-col gap-3">
      <p className="flex items-center gap-3">
        <PiIdentificationCardDuotone className="text-primary text-xl" aria-hidden />
        {showDni(user.dni)}
      </p>
      <p className="flex items-center gap-3">
        <PiCakeDuotone className="text-primary text-xl" aria-hidden />
        {moment().diff(user.birthday, "years")} años
      </p>
      <p className="flex items-center gap-3">
        {user.gender ? (
          <PiGenderFemaleDuotone className="text-primary text-xl" aria-hidden />
        ) : (
          <PiGenderMaleDuotone className="text-primary text-xl" aria-hidden />
        )}
        {user.gender ? "Femenino" : "Masculino"}
      </p>
      <HealthInsurance healthInsurances={user.healthInsurances} />
    </div>
    <Link href={`/meetings/medical-record/${user.id}`} className="mt-6 w-full">
      <Button variant="outlined" fullWidth>
        Ver historia clínica
      </Button>
    </Link>
  </div>
);

export default UserCard;
