import { Chip } from "@mui/material";
import Link from "next/link";
import moment from "moment";
import "moment/locale/es";
import Avatar from "./avatar";
import Button from "./button";
import { MeetingResponseDto } from "./dto/meeting.dto";
import { isOngoing } from "@/lib/meeting";
import { fontBold } from "@/lib/fonts";
import { Auth } from "../types";

interface MeetingAgendaProps {
  auth: Auth;
  meetings: MeetingResponseDto[];
}

const statusColor: Record<string, "success" | "default" | "error"> = {
  Pagada: "success",
  Finalizada: "default",
  Cancelada: "error",
};

const groupByDay = (meetings: MeetingResponseDto[]) => {
  const days = new Map<string, MeetingResponseDto[]>();
  meetings.forEach((meeting) => {
    const day = moment(meeting.startDatetime).format("YYYY-MM-DD");
    days.set(day, [...(days.get(day) ?? []), meeting]);
  });
  return Array.from(days.entries());
};

const time = (meeting: MeetingResponseDto) =>
  moment(meeting.startDatetime).valueOf();

const MeetingRow: React.FC<{ auth: Auth; meeting: MeetingResponseDto }> = ({
  auth,
  meeting,
}) => {
  const person = auth.role === "doctor" ? meeting.user : meeting.doctor.user;
  const start = moment(meeting.startDatetime);
  const ongoing = isOngoing(meeting);

  return (
    <li className="flex flex-col sm:flex-row sm:items-center gap-3 sm:gap-6 p-4">
      <div className="sm:w-28 shrink-0">
        <p className={`text-xl text-secondary ${fontBold.className}`}>
          {start.format("HH:mm")}
        </p>
        <p className="text-sm text-muted">
          {meeting.doctor.durationMeeting} min
        </p>
      </div>
      <div className="grow flex flex-col gap-1">
        <Avatar
          name={person.name}
          surname={person.surname}
          photo={person.image}
          size={48}
          labelProps={{ className: "text-lg text-secondary" }}
        />
        {auth.role !== "doctor" && (
          <p className="text-sm text-muted pl-14">
            {meeting.doctor.specialities?.map((s) => s.name).join(" · ")}
          </p>
        )}
      </div>
      <Chip
        className="self-start sm:self-center"
        size="small"
        color={ongoing ? "primary" : statusColor[meeting.status] ?? "default"}
        variant={ongoing ? "filled" : "outlined"}
        label={ongoing ? "En curso" : meeting.status}
      />
      <Link
        href={`/meetings/${btoa(
          `${meeting.user.id}.${start.format("YYYY-MM-DDTHH:mm:ss")}`
        )}`}
      >
        <Button
          size="small"
          className="w-full sm:w-auto"
          variant={ongoing ? "contained" : "outlined"}
        >
          {ongoing ? "Ir a la consulta" : "Ver detalle"}
        </Button>
      </Link>
    </li>
  );
};

const Section: React.FC<{
  title: string;
  empty?: string;
  auth: Auth;
  meetings: MeetingResponseDto[];
}> = ({ title, empty, auth, meetings }) => {
  if (!meetings.length && !empty) return null;

  return (
    <section className="flex flex-col gap-4">
      <h2 className={`text-xl text-secondary ${fontBold.className}`}>
        {title}
      </h2>
      {!meetings.length && (
        <p className="bg-white rounded-md border border-line p-4 text-muted">
          {empty}
        </p>
      )}
      {groupByDay(meetings).map(([day, items]) => (
        <div key={day}>
          <h3 className="text-sm text-muted mb-1 first-letter:uppercase">
            {moment(day).locale("es").format("dddd D [de] MMMM [de] YYYY")}
          </h3>
          <ul className="bg-white rounded-leaf border border-line divide-y divide-line">
            {items.map((meeting) => (
              <MeetingRow
                key={`${meeting.user.id}-${meeting.startDatetime}`}
                auth={auth}
                meeting={meeting}
              />
            ))}
          </ul>
        </div>
      ))}
    </section>
  );
};

const MeetingAgenda: React.FC<MeetingAgendaProps> = ({ auth, meetings }) => {
  const upcoming = meetings
    .filter((m) => m.status === "Pagada")
    .sort((a, b) => time(a) - time(b));
  const past = meetings
    .filter((m) => m.status !== "Pagada")
    .sort((a, b) => time(b) - time(a));

  return (
    <div className="flex flex-col gap-8">
      <Section
        title="Próximas reuniones"
        empty="No hay reuniones próximas para mostrar"
        auth={auth}
        meetings={upcoming}
      />
      <Section title="Historial" auth={auth} meetings={past} />
    </div>
  );
};

export default MeetingAgenda;
