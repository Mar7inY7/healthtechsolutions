import moment from "moment";

interface MeetingTime {
  startDatetime: Date | string;
  status: string;
  doctor: { durationMeeting: number };
}

/** Se puede entrar desde 10 minutos antes hasta 10 minutos después del turno. */
export const isOngoing = (meeting: MeetingTime) =>
  meeting.status === "Pagada" &&
  moment().isBetween(
    moment(meeting.startDatetime).subtract(10, "minutes"),
    moment(meeting.startDatetime).add(
      meeting.doctor.durationMeeting + 10,
      "minutes"
    )
  );
