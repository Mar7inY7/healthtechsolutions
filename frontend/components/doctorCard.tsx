import SpecialityChip from "./specialityChip";
import React from "react";
import { MeetingResponseDto } from "./dto/meeting.dto";
import Avatar from "./avatar";
import Rate from "./rate";
import { TubeDivider } from "./tube";

const DoctorCard: React.FC<MeetingResponseDto> = ({ doctor }) => (
  <div className="card rounded-leaf p-6 flex flex-col items-center">
    <Avatar
      size={144}
      name={doctor.user.name}
      surname={doctor.user.surname}
      photo={doctor.user.image}
      labelProps={{ className: "hidden" }}
    />
    <h2 className="heading text-2xl text-center mt-4">
      {doctor.user.name} {doctor.user.surname}
    </h2>
    <div className="flex flex-wrap justify-center gap-2 my-2">
      {doctor.specialities.map((s: any) => (
                <SpecialityChip key={s.id} id={s.id} name={s.name} />
              ))}
    </div>
    <Rate rate={doctor.avgRate} />
    <TubeDivider />
    <p className="text-muted line-clamp-6">
      {doctor.description || "Todavía no cargó una descripción"}
    </p>
  </div>
);

export default DoctorCard;
