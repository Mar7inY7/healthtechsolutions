import moment from "moment";
import "moment/locale/es";
import { NotificationResponseDto } from "@/components/dto/notification.dto";

const when = (date?: Date) =>
  date ? moment(date).locale("es").format("D [de] MMMM [a las] HH:mm") : "";

const meetingPath = (userId?: number, startDatetime?: Date) =>
  userId && startDatetime
    ? `/meetings/${btoa(
        `${userId}.${moment(startDatetime).format("YYYY-MM-DDTHH:mm:ss")}`
      )}`
    : "";

export const notificationText = (n: NotificationResponseDto): string => {
  const who = `${n.userSend.name} ${n.userSend.surname}`;

  switch (n.type) {
    case "verification":
      return `${who} solicitó la verificación de su cuenta profesional`;
    case "comment":
      return `${who} dejó un comentario en la reunión del ${when(
        n.meeting?.startDatetime
      )}`;
    case "verificationHiRequest":
      return `${who} solicitó la verificación de la obra social ${n.healthInsurance?.name}`;
    case "verificationHi":
      return `${who} verificó tu obra social ${n.healthInsurance?.name}`;
    case "meeting":
      return `${who} reservó una reunión para el ${when(
        n.meeting?.startDatetime
      )}`;
    case "verificationDoc":
      return `${who} verificó tu cuenta profesional`;
    case "cancel":
      return `${who} canceló la reunión del ${when(n.meeting?.startDatetime)}`;
    case "rdatetime":
      return `${who} pasó la reunión del ${when(n.mStartDOld)} al ${when(
        n.mStartDNew
      )}`;
    default:
      return "";
  }
};

export const notificationHref = (n: NotificationResponseDto): string => {
  switch (n.type) {
    case "comment":
    case "meeting":
    case "cancel":
      return meetingPath(n.meeting?.userId, n.meeting?.startDatetime);
    case "rdatetime":
      return meetingPath(n.userIdSend, n.mStartDNew);
    case "verification":
    case "verificationHiRequest":
      return "/admin/users";
    case "verificationHi":
    case "verificationDoc":
      return "/profile";
    default:
      return "";
  }
};
