import {
  Alert,
  Dialog,
  DialogActions,
  DialogContent,
  DialogContentText,
  DialogTitle,
} from "@mui/material";
import axios from "axios";
import moment from "moment";
import { useRouter } from "next/router";
import { useState } from "react";
import { FaXmark } from "react-icons/fa6";
import Button from "./button";
import { MeetingResponseDto } from "./dto/meeting.dto";
import { pesos } from "@/lib/formatCurrency";
import { fontBold } from "@/lib/fonts";
import { Auth } from "../types";

interface CancelMeetingProps {
  auth: Auth;
  meeting: MeetingResponseDto;
}

const CancelMeeting: React.FC<CancelMeetingProps> = ({ auth, meeting }) => {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string>();
  const [result, setResult] = useState<{ refund: number; refundMode: string }>();

  const start = moment(meeting.startDatetime);
  const isPatient = auth.id === meeting.user.id;
  const refundable = !isPatient || start.diff(moment(), "hours", true) >= 24;
  const headers = { Authorization: `Bearer ${auth.token}` };

  if (!result && (meeting.status !== "Pagada" || start.isBefore(moment())))
    return null;

  const close = () => {
    setOpen(false);
    if (result) router.replace(router.asPath);
  };

  const cancel = async () => {
    setLoading(true);
    setError(undefined);
    const startDatetime = start.format("YYYY-MM-DDTHH:mm:ss");

    try {
      const { data } = await axios.patch(
        `${process.env.NEXT_PUBLIC_API_URL}/meeting/cancel/${meeting.user.id}/${startDatetime}`,
        {},
        { withCredentials: true, headers }
      );
      setResult(data);
    } catch (e: any) {
      setError(
        e.response?.data?.message ?? "No se pudo cancelar, intentá nuevamente"
      );
      setLoading(false);
      return;
    }

    // El aviso es secundario: si falla, la cancelación ya está hecha
    await axios
      .post(
        `${process.env.NEXT_PUBLIC_API_URL}/notification`,
        {
          userIdSend: auth.id,
          userIdReceive: isPatient ? meeting.doctor.user.id : meeting.user.id,
          meetingUserId: meeting.user.id,
          meetingStartDatetime: startDatetime,
          type: "cancel",
        },
        { withCredentials: true, headers }
      )
      .catch(console.log);
    setLoading(false);
  };

  return (
    <>
      <Button
        size="small"
        color="error"
        variant="outlined"
        startIcon={<FaXmark />}
        onClick={() => setOpen(true)}
      >
        Cancelar turno
      </Button>
      <Dialog open={open} onClose={close} aria-labelledby="cancel-title">
        <DialogTitle id="cancel-title" className={fontBold.className}>
          {result ? "Turno cancelado" : "Cancelar turno"}
        </DialogTitle>
        <DialogContent>
          <DialogContentText>
            {result
              ? result.refund > 0
                ? result.refundMode === "demo"
                  ? `Se simuló el reembolso de ${pesos.format(result.refund)}.`
                  : `Corresponde reembolsar ${pesos.format(result.refund)}. Se gestiona de forma manual.`
                : "El turno se canceló sin reembolso."
              : `¿Querés cancelar el turno del ${start.format("LLLL")}? ${
                  refundable
                    ? `Corresponde un reembolso de ${pesos.format(meeting.price)}.`
                    : "Faltan menos de 24 horas, por lo que no corresponde reembolso."
                }`}
          </DialogContentText>
          {error && (
            <Alert className="mt-4" severity="error">
              {error}
            </Alert>
          )}
        </DialogContent>
        <DialogActions>
          <Button variant="text" onClick={close} disabled={loading}>
            {result ? "Cerrar" : "Volver"}
          </Button>
          {!result && (
            <Button
              color="error"
              variant="outlined"
              onClick={cancel}
              disabled={loading}
            >
              {loading ? "Cancelando..." : "Cancelar turno"}
            </Button>
          )}
        </DialogActions>
      </Dialog>
    </>
  );
};

export default CancelMeeting;
