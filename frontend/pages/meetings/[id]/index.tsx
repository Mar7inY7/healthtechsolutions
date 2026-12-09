import withAuth from "@/lib/withAuth";
import { Auth } from "@/types";
import axios from "axios";
import Layout from "@/components/layout";
import { Alert, Box, Chip, Fade, IconButton, Modal, Snackbar, Typography } from "@mui/material";
import { useRouter } from "next/router";
import { MeetingResponseDto } from "@/components/dto/meeting.dto";
import { SpecialityResponseDto } from "@/components/dto/speciality.dto";
import Comment from "@/components/comment";
import { CommentResponseDto } from "@/components/dto/comment.dto";
import Input from "@/components/input";
import {
  PiArrowsClockwiseBold,
  PiPaperPlaneTiltFill,
  PiPaperclipBold,
  PiStarFill,
  PiVideoCameraDuotone,
  PiXBold,
} from "react-icons/pi";
import { useEffect, useState } from "react";
import moment from "moment";
import "moment/locale/es";
import { fontBold } from "@/lib/fonts";
import Button from "@/components/button";
import UserCard from "@/components/userCard";
import DoctorCard from "@/components/doctorCard";
import Rate from "@/components/rate";
import CancelMeeting from "@/components/cancelMeeting";
import { isOngoing } from "@/lib/meeting";

interface MeetingI {
  meeting: MeetingResponseDto;
  comments: CommentResponseDto[];
  specialities: SpecialityResponseDto[];
  auth: Auth;
}

export default function DetailMeeting(props: MeetingI) {
  const router = useRouter();

  const [text, setText] = useState("");
  const [file, setFile] = useState<any>();
  const [type, setType] = useState<string>("");
  const [rate, setRate] = useState<number>(props.meeting.rate ?? 0);
  const [rateModal, setRateModal] = useState<boolean>(false);
  const [successfulRated, setSuccessfulRated] = useState<boolean>(false);
  const [rated,setRated] = useState<boolean>(false);

  const isJoinable = isOngoing(props.meeting);

  async function handleClickComment() {
    const token = props.auth.token;
    const { id } = router.query;

    if (id && typeof id === "string") {
      const [t, startDatetime] = atob(id).split(".");
      let sent: boolean = false;

      if (text.length > 0) {
        const comment = {
          datetime: new Date(),
          meetingUserId: t,
          meetingStartDatetime: startDatetime,
          comment: text,
          userCommentId: props.auth.id,
        };
        await axios.post(
          `${process.env.NEXT_PUBLIC_API_URL}/comment`,
          comment,
          {
            withCredentials: true,
            headers: { Authorization: `Bearer ${token}` },
          }
        );

        setText("");
        sent = true;
      } else {
        if (
          type.includes("office") ||
          type.includes("pdf") ||
          type.includes("jpg") ||
          type.includes("jpeg") ||
          type.includes("png")
        ) {
          const comment = {
            datetime: new Date(),
            meetingUserId: t,
            meetingStartDatetime: startDatetime,
            comment: "",
            userCommentId: props.auth.id,
          };
          const res = await axios.post(
            `${process.env.NEXT_PUBLIC_API_URL}/comment`,
            comment,
            {
              withCredentials: true,
              headers: { Authorization: `Bearer ${token}` },
            }
          );

          const c = await axios.get(
            `${process.env.NEXT_PUBLIC_API_URL}/comment/${res.data.id}`,
            {
              withCredentials: true,
              headers: { Authorization: `Bearer ${token}` },
            }
          );

          const formData = new FormData();
          formData.append("file", file);
          formData.append("type", type);
          formData.append("commentId", res.data.id);
          await axios.post(
            `${process.env.NEXT_PUBLIC_API_URL}/comment/${t}/${moment(
              c.data.datetime
            ).format("YYYY-MM-DDTHH:mm:ss")}/file`,
            formData,
            {
              withCredentials: true,
              headers: {
                Authorization: `Bearer ${token}`,
                "Content-Type": "multipart/form-data",
              },
            }
          );

          sent = true;
        }
      }

      // Sin mensaje ni archivo valido no hay nada que notificar
      if (!sent) return;

      router.push(`/meetings/${id}`);

      setTimeout(() => {
        const scrollBar = document.getElementById("scroll");
        if (scrollBar) {
          scrollBar.scrollTop = 20000;
        }
      }, 240);

      setFile("");

      await axios.post(
        `${process.env.NEXT_PUBLIC_API_URL}/notification`,
        {
          userIdSend: props.auth.id,
          userIdReceive:
            props.auth.role === "user"
              ? props.meeting.doctor.user.id
              : props.meeting.user.id,
          type: "comment",
          meetingUserId: t,
          meetingStartDatetime: startDatetime,
        },
        {
          withCredentials: true,
          headers: { Authorization: `Bearer ${props.auth.token}` },
        }
      );
    }
  }

  function handleClickFile() {
    const file = document.getElementById("file");
    file?.click();
  }

  function handleChange($e: any) {
    if ($e.target.files && $e.target.files[0]) {
      setFile($e.target.files[0]);
      setType($e.target.files[0].type);
    }
  }

  function xHandleClick() {
    setFile("");
  }

  function handleSubmit(e: any) {
    e.preventDefault();
    handleClickComment();
  }

  useEffect(() => {

    moment.locale("es");

    const scrollBar = document.getElementById("scroll");
    if (scrollBar) {
      scrollBar.scrollTop = 20000;
    }

    if (props.auth.role === 'user' && props.meeting.status === "Finalizada" && !props.meeting.rate) {
      setRateModal(true);
    };

  }, []);

  const handleRateClick = async () => {

    const { id } = router.query;

    if (id && typeof id === "string") {

      const startDatetime = atob(id).split(".")[1];
      
      await axios.patch(
        `${process.env.NEXT_PUBLIC_API_URL}/meeting/${props.auth.id}/${startDatetime}`,
        {
          rate: rate,
        },
        {
          withCredentials: true,
          headers: { Authorization: `Bearer ${props.auth.token}` },
        }
      );

      setRateModal(false);
      setRated(true);
      setSuccessfulRated(true);

      router.push(`/meetings/${id}`);

    }
  };

  return (
    <Layout auth={props.auth}>
      <>
        <div className="px-4 md:px-8 pb-6 pt-4 md:pt-0 max-w-7xl w-full mx-auto grid grid-cols-1 lg:grid-cols-[20rem_minmax(0,1fr)] gap-6 items-start">
          {props.auth.role === "user" ? (
            <DoctorCard
              startDatetime={props.meeting.startDatetime}
              doctor={props.meeting.doctor}
              user={props.meeting.user}
              specialities={props.specialities}
              status={props.meeting.status}
              tpc={props.meeting.tpc}
              price={props.meeting.price}
            />
          ) : (
            <UserCard
              startDatetime={props.meeting.startDatetime}
              doctor={props.meeting.doctor}
              user={props.meeting.user}
              status={props.meeting.status}
              tpc={props.meeting.tpc}
              price={props.meeting.price}
            />
          )}
          <div className="flex flex-col gap-6 min-w-0 order-first lg:order-none">
            <section className="card rounded-leaf p-6">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <p className="text-muted first-letter:uppercase">
                    {moment(props.meeting.startDatetime).locale("es").format("dddd D [de] MMMM [de] YYYY")}
                  </p>
                  <p className="heading text-4xl mt-1">
                    {moment(props.meeting.startDatetime).format("HH:mm")}
                    <span className="text-lg text-muted font-normal"> a {moment(props.meeting.startDatetime).add(props.meeting.doctor.durationMeeting, "minutes").format("HH:mm")} hs</span>
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  {((props.auth.role === "user" && props.meeting.rate && props.meeting.status === "Finalizada") || rated) && (
                    <Rate size="small" rate={rate} />
                  )}
                  <Chip
                    color={isJoinable || props.meeting.status === "Pagada" ? "primary" : "default"}
                    variant={isJoinable ? "filled" : "outlined"}
                    label={isJoinable ? "En curso" : props.meeting.status}
                  />
                </div>
              </div>
              <div className="flex flex-wrap gap-3 mt-6">
                <Button
                  startIcon={<PiVideoCameraDuotone />}
                  disabled={props.meeting.status !== "Pagada" || !isJoinable}
                  onClick={() => router.push(`/meetings/${router.query.id}/videocall`)}
                >
                  {props.auth.role === "user" ? "Unirse a la consulta" : "Iniciar consulta"}
                </Button>
                {props.auth.role === "user" && props.meeting.status === "Finalizada" && !props.meeting.rate && !rated && (
                  <Button
                    variant="outlined"
                    startIcon={<PiStarFill />}
                    onClick={() => setRateModal(true)}
                  >
                    Calificar
                  </Button>
                )}
                {props.auth.role === "user" && props.meeting.status === "Pagada" && (
                  <Button
                    variant="outlined"
                    startIcon={<PiArrowsClockwiseBold />}
                    onClick={() => {
                      localStorage.setItem("repr", JSON.stringify(props.meeting.startDatetime));
                      router.push(`/doctors/${props.meeting.doctor.id}`);
                    }}
                    disabled={props.meeting.repr}
                  >
                    Reprogramar
                  </Button>
                )}
                <CancelMeeting auth={props.auth} meeting={props.meeting} />
              </div>
              {props.meeting.status === "Pagada" && !isJoinable && (
                <p className="text-sm text-muted mt-4">
                  Vas a poder entrar desde 10 minutos antes del horario.
                </p>
              )}
            </section>
            <section className="card rounded-leaf flex flex-col h-[26rem] overflow-hidden">
              <h2 className="heading text-lg px-6 py-4 border-b border-line">Mensajes</h2>
              <div className="grow overflow-y-auto py-3" id="scroll">
                {props.comments.length === 0 && (
                  <p className="text-muted px-6 py-4">
                    Todavía no hay mensajes. Podés escribir o adjuntar estudios.
                  </p>
                )}
                {props.comments.map((comment: CommentResponseDto, idx: number) => (
                  <Comment
                    key={idx}
                    comment={comment.comment}
                    datetime={comment.datetime}
                    user={comment.user}
                    auth={props.auth}
                    files={comment.files}
                  />
                ))}
              </div>
              <form
                className="flex items-center gap-1 border-t border-line p-3"
                onSubmit={handleSubmit}
              >
                <IconButton aria-label="Adjuntar archivo" onClick={handleClickFile}>
                  <PiPaperclipBold />
                </IconButton>
                {file ? (
                  <div className="grow min-w-0 min-h-[40px] flex items-center justify-between gap-2 bg-brand-50 rounded-md pl-4">
                    <span className="truncate">{file.name}</span>
                    <IconButton aria-label="Quitar archivo" onClick={xHandleClick}>
                      <PiXBold size={16} />
                    </IconButton>
                  </div>
                ) : (
                  <Input
                    className="grow"
                    size="small"
                    placeholder="Escribí un mensaje"
                    value={text}
                    onChange={(e) => setText(e.target.value)}
                  />
                )}
                <input type="file" id="file" className="hidden" onChange={handleChange} />
                <IconButton type="submit" aria-label="Enviar" color="primary" disabled={!text && !file}>
                  <PiPaperPlaneTiltFill />
                </IconButton>
              </form>
            </section>
          </div>
          <Modal
            open={rateModal}
            onClose={() => {
              setRateModal(false)
            }}
          >
            <Fade in={rateModal}>
              <Box sx={{
                position: "absolute" as "absolute",
                top: "50%",
                left: "50%",
                transform: "translate(-50%, -50%)",
                bgcolor: "background.paper",
                outline: "none",
                boxShadow: 24,
                px: 4,
                py: 3,
                borderRadius: "26px 8px 26px 8px",
                width: "min(26rem, 92vw)",
              }}>
                <Typography
                  variant="h6"
                  component="h6"
                  className={`text-center text-primary text-md ${fontBold.className}`}
                >
                  Califica tu experiencia con {props.meeting.doctor.user.name} {props.meeting.doctor.user.surname}
                </Typography>
                <div className="flex flex-col">
                  <Rate size="large" rate={rate} onChange={(e, v: any) => { setRate(v) }} readOnly={false} hideNumber className="my-4" precision={0.5} />
                  <Button onClick={handleRateClick} disabled={!Boolean(rate)} className="w-4/12 self-end">Aceptar</Button>
                </div>
              </Box>
            </Fade>
          </Modal>
          <Snackbar
            open={successfulRated}
            anchorOrigin={{ vertical: "top", horizontal: "center" }}
            autoHideDuration={4000}
            onClose={() => {
              setSuccessfulRated(false);
            }}
          >
            <Alert elevation={6} variant="filled" severity="success">
              Has calificado la reunión con éxito!
            </Alert>
          </Snackbar>
        </div>
      </>
    </Layout >
  );
}

export const getServerSideProps = withAuth(
  async (auth: Auth | null, context: any) => {
    let { id } = context.query;

    const [t, startDatetime] = atob(id).split(".");

    try {
      let meeting = await axios.get(
        `${process.env.NEXT_PUBLIC_API_URL}/meeting/${t}/${startDatetime}`,
        {
          withCredentials: true,
          headers: { Authorization: `Bearer ${context.req.cookies.token}` },
        }
      );

      meeting = meeting.data;

      let comments = await axios.get(
        `${process.env.NEXT_PUBLIC_API_URL}/comment/meeting/${t}/${startDatetime}`,
        {
          withCredentials: true,
          headers: { Authorization: `Bearer ${context.req.cookies.token}` },
        }
      );

      comments = comments.data;

      let specialities = await axios.get(
        `${process.env.NEXT_PUBLIC_API_URL}/speciality`,
        {
          withCredentials: true,
          headers: { Authorization: `Bearer ${context.req.cookies.token}` },
        }
      );

      specialities = specialities.data;

      return {
        props: {
          meeting,
          comments,
          specialities,
          auth,
        },
      };
    } catch {
      return {
        redirect: {
          destination: "/meetings",
          permanent: false,
        },
      };
    }
  },
  { protected: true, roles: ['user', 'doctor', 'admin'] }
);
