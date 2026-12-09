import SpecialityChip from "@/components/specialityChip";
import Layout from "@/components/layout";
import withAuth from "@/lib/withAuth";
import React, { useEffect, useState } from "react";
import { Auth } from "../../types";
import axios from "axios";
import Avatar from "@/components/avatar";
import { fontBold } from "@/lib/fonts";
import {
  Alert,
  Dialog,
  DialogActions,
  DialogContent,
  DialogContentText,
  DialogTitle,
  Snackbar,
} from "@mui/material";
import Rate from "@/components/rate";
import Button from "@/components/button";
import { useRouter } from "next/router";
import moment from "moment";
import "moment/locale/es";
import Message from "@/components/message";
import { pesos } from "@/lib/formatCurrency";
import { UserHealthInsuranceResponseDto } from "@/components/dto/userHealthInsurance.dto";
import { HealthInsuranceResponseDto } from "@/components/dto/healthInsurance.dto";
import { v4 as uuid } from "uuid";
import SlotPicker from "@/components/slotPicker";
import { TubeDivider } from "@/components/tube";

export default function Doctor(props: any) {
  const router = useRouter();
  const [selectedDate, setSelectedDate] = useState("");
  const [confirmTurn, setConfirmTurn] = useState(false);
  const [meetingError, setMeetingError] = useState(false);
  const [init, setInit] = useState<string>();
  const [paid, setPaid] = useState<boolean>(false);
  const [detail, setDetail] = useState<any>();
  const [repr, setRepr] = useState<boolean>(false);
  const [date, setDate] = useState<Date>();
  const [message, setMessage] = useState<string>();

  useEffect(() => {
    moment.locale("es");
  }, []);

  useEffect(() => {
    const initMP = async () => {
      const MP = await import("@mercadopago/sdk-react");
      return MP;
    };

    initMP().then((res) => {
      res.initMercadoPago("TEST-e4d600dd-188e-4b56-8f2e-385a4621de19");
    });

    const payment = async () => {
      try {
        const selected = localStorage.getItem("selectedDate");
        if (
          router.query.preference_id &&
          router.query.status === "approved" &&
          selected
        ) {
          await axios.post(
            `${process.env.NEXT_PUBLIC_API_URL}/meeting`,
            {
              startDatetime: selected,
              doctorId: Number(router.query.id),
              specialityId: props.doctor.specialities[0].id,
              paymentId: router.query.payment_id,
            },
            {
              withCredentials: true,
              headers: { Authorization: `Bearer ${props.auth.token}` },
            }
          );

          await showDetail(selected);
          localStorage.removeItem("selectedDate");
          router.push("/doctors/" + router.query.id);
        } else if (
          router.query.preference_id &&
          router.query.status === "rejected" &&
          selected
        ) {
          setPaid(true);
        }
      } catch (error) {
        // paid sin detalle muestra el mensaje de error
        console.log(error);
        setPaid(true);
      }
    };

    payment();
    const dateT: Date = JSON.parse(localStorage.getItem("repr")!);
    setDate(dateT);

    return () => {
      localStorage.removeItem("repr");
    };
  }, []);

  const showDetail = async (selectedDate: string) => {
    try {
      const meeting = await axios.get(
        `${process.env.NEXT_PUBLIC_API_URL}/meeting/${props.auth.id}/${selectedDate}`,
        {
          withCredentials: true,
          headers: { Authorization: `Bearer ${props.auth.token}` },
        }
      );
      setDetail(meeting.data);

      setPaid(true);

      await axios.post(
        `${process.env.NEXT_PUBLIC_API_URL}/notification`,
        {
          userIdSend: props.auth.id,
          userIdReceive: props.doctor.user.id,
          meetingUserId: props.auth.id,
          meetingStartDatetime: selectedDate,
          type: "meeting",
        },
        {
          withCredentials: true,
          headers: { Authorization: `Bearer ${props.auth.token}` },
        }
      );
    } catch (error) {
      console.log(error);
    }
  };

  const handleDateChange = (
    event: React.MouseEvent<HTMLElement>,
    newDate: any
  ) => {
    if (!newDate) return;
    setSelectedDate(newDate);
    localStorage.setItem("selectedDate", newDate);
  };

  const getFormattedSelectedDate = () => {
    if (!selectedDate) return { day: "", time: "" };
    const selectedDateObj = props.doctorAvailability.filter(
      (da: any) => da.date === selectedDate.split("T")[0]
    )[0];
    let day = selectedDateObj.formattedDate;
    day = day.charAt(0).toUpperCase() + day.slice(1);
    return { day, time: selectedDate.split("T")[1].slice(0, -3) };
  };

  const onConfirmClick = async () => {
    if (!repr) {
      try {
        const idempotencyKey = uuid();

        const response = await axios.post(
          `${process.env.NEXT_PUBLIC_API_URL}/meeting/create-preference/${router.query.id}`,
          {
            startDatetime: selectedDate,
          },
          {
            withCredentials: true,
            headers: {
              Authorization: `Bearer ${props.auth.token}`,
              "Content-Type": "application/json",
              "X-Idempotency-Key": idempotencyKey,
            },
          }
        );

        setInit(response.data.init);
      } catch (error) {
        setConfirmTurn(false);
        setMessage(
          "Se ha producido un error al crear la reunión, inténtelo nuevamente más tarde"
        );
        setMeetingError(true);
      }
    } else {
      try {
        await axios.patch(
          `${process.env.NEXT_PUBLIC_API_URL}/meeting/repr/${props.auth.id
          }/${moment(date).format("YYYY-MM-DDTHH:mm:ss")}`,
          {
            startDatetime: selectedDate,
          },
          {
            withCredentials: true,
            headers: { Authorization: `Bearer ${props.auth.token}` },
          }
        );

        await axios.post(
          `${process.env.NEXT_PUBLIC_API_URL}/notification`,
          {
            userIdSend: props.auth.id,
            userIdReceive: props.doctor.user.id,
            type: "rdatetime",
            mStartDOld: moment(date).format("YYYY-MM-DDTHH:mm:ss"),
            mStartDNew: selectedDate,
            meetingUserId: props.auth.id,
            meetingStartDatetime: moment(selectedDate).format(
              "YYYY-MM-DDTHH:mm:ss"
            ),
          },
          {
            withCredentials: true,
            headers: { Authorization: `Bearer ${props.auth.token}` },
          }
        );

        router.push(
          `/meetings/${btoa(
            props.auth.id +
            "." +
            moment(new Date(selectedDate)).format("YYYY-MM-DDTHH:mm:ss")
          )}`
        );
      } catch (error: any) {
        setMessage(error.response.data.message);
        setMeetingError(true);
      } finally {
        localStorage.removeItem("repr");
        setRepr(false);
        setDate(undefined);
      }
    }
  };

  const getMax = (foundHealthInsurance: HealthInsuranceResponseDto[]) => {
    let max = foundHealthInsurance[0];
    foundHealthInsurance.forEach((hi: HealthInsuranceResponseDto) => {
      if (Number(hi.discount) > Number(max.discount)) {
        max = hi;
      }
    });

    return max;
  };

  const getDiscount = (): HealthInsuranceResponseDto => {
    const foundHealthInsurance = props.user.healthInsurances
      .filter((hi: UserHealthInsuranceResponseDto) =>
        props.doctor.user.healthInsurances
          .map((h: any) => h.healthInsuranceId)
          .includes(hi.healthInsurance.id)
      )
      .map((hi: UserHealthInsuranceResponseDto) => hi.healthInsurance);

    return getMax(foundHealthInsurance);
  };

  return (
    <Layout auth={props.auth}>
      <section className="px-4 md:px-8 pb-10 pt-4 md:pt-0 max-w-7xl w-full mx-auto">
        <div className="flex flex-col xl:flex-row gap-6 w-full items-start">
          <div className="w-full xl:w-80 shrink-0 card rounded-leaf p-6 flex flex-col items-center">
            <Avatar
              labelProps={{ className: "hidden" }}
              name={props.doctor.user.name}
              surname={props.doctor.user.surname}
              size={152}
              photo={props.doctor.user.image || undefined}
            />
            <h1 className="heading text-2xl text-center mt-4">
              {props.doctor.user.name} {props.doctor.user.surname}
            </h1>
            <div className="flex flex-wrap justify-center gap-2 my-2">
              {props.doctor.specialities.map((spec: any) => (
                <SpecialityChip key={spec.id} id={spec.id} name={spec.name} />
              ))}
            </div>
            <Rate rate={Number(props.doctor.avgRate)} />
            <TubeDivider />
            <p className="text-muted">
              {props.doctor.description || "Todavía no cargó una descripción"}
            </p>
          </div>
          {!paid ? (
            <div className="w-full min-w-0 grow card rounded-leaf relative">
              <div className="flex flex-wrap justify-between gap-4 pl-6 pr-6 pt-6">
                <div>
                  <h2 className="heading text-2xl">
                    {!date ? "Reservá tu turno" : "Reprogramá tu turno"}
                  </h2>
                  <p className="text-muted">
                    Consulta por videollamada de {props.doctor.durationMeeting} minutos
                  </p>
                </div>
                {!date && (
                  <div className="price-ribbon lit text-white w-full sm:w-52 -mt-6 px-5 pt-4 pb-8 text-center">
                    <p className="text-brand-100 text-sm">Precio de la consulta</p>
                    {Boolean(getDiscount()) && (
                      <p className="text-brand-200 line-through">
                        {pesos.format(props.doctor.priceMeeting)}
                      </p>
                    )}
                    <p className="heading text-2xl">
                      {pesos.format(
                        props.doctor.priceMeeting *
                          (1 - Number(getDiscount()?.discount ?? 0))
                      )}
                    </p>
                    {Boolean(getDiscount()) && (
                      <p className="text-sm">
                        {Math.round(Number(getDiscount().discount) * 100)}% con{" "}
                        {getDiscount().name}
                      </p>
                    )}
                  </div>
                )}
              </div>
              {props.doctorAvailability.length > 0 ? (
                <>
                  <SlotPicker
                    availability={props.doctorAvailability}
                    value={selectedDate}
                    onChange={(value) => handleDateChange(null as any, value)}
                  />
                  <div className="sticky bottom-0 bg-white/80 backdrop-blur-md border-t border-line rounded-b-md px-6 py-4 flex flex-wrap items-center justify-between gap-3">
                    <p className={selectedDate ? "" : "text-muted"}>
                      {selectedDate ? (
                        <>
                          <b>{getFormattedSelectedDate().day}</b> a las{" "}
                          <b>{getFormattedSelectedDate().time}</b>
                        </>
                      ) : (
                        "Elegí un día y un horario"
                      )}
                    </p>
                    {!date ? (
                      <Button
                        onClick={() => {
                          setConfirmTurn(true);
                          onConfirmClick();
                        }}
                        disabled={!Boolean(selectedDate)}
                      >
                        Continuar
                      </Button>
                    ) : (
                      <Button
                        disabled={!Boolean(selectedDate)}
                        onClick={() => setRepr(true)}
                      >
                        Reprogramar
                      </Button>
                    )}
                  </div>
                </>
              ) : (
                <div className="p-6 flex flex-col items-start gap-4">
                  <p className="text-lg">No hay horarios disponibles</p>
                  <Button onClick={() => router.push("/doctors")}>
                    Ver otros profesionales
                  </Button>
                </div>
              )}
            </div>
          ) : detail ? (
            <Message
              title="Operación realizada con éxito"
              message={[
                "Su reunión fue programada para el día ",
                <span className="text-primary font-bold">
                  {moment(detail.startDatetime).format("LLLL")}
                </span>,
              ]}
              buttonText="Ir a la reunión"
              handleClick={() =>
                router.push(
                  `/meetings/${btoa(
                    props.auth.id +
                    "." +
                    moment(detail.startDatetime).format("YYYY-MM-DDTHH:mm:ss")
                  )}`
                )
              }
            />
          ) : (
            <Message
              title="Ha ocurrido un error"
              message={"Su reunión no ha podido ser programada"}
              buttonText="Regresar"
              error={true}
              handleClick={() => {
                setPaid(false);
                router.push("/doctors/" + router.query.id);
              }}
            />
          )}
        </div>
        <Dialog
          open={confirmTurn || repr}
          onClose={() => {
            setConfirmTurn(false);
            setInit(undefined);
            setRepr(false);
          }}
          aria-labelledby="alert-dialog-title"
          aria-describedby="alert-dialog-description"
        >
          <DialogTitle
            className={`${fontBold.className} text-primary`}
            id="alert-dialog-title"
          >
            {confirmTurn
              ? "Confirmar turno"
              : repr
                ? "Reprogramar reunión"
                : ""}
          </DialogTitle>
          <DialogContent>
            <DialogContentText id="alert-dialog-description">
              {confirmTurn ? (
                <>
                  ¿Estás seguro que deseas sacar el turno para el{" "}
                  <b>{getFormattedSelectedDate().day}</b> a las{" "}
                  <b>{getFormattedSelectedDate().time}</b>?
                </>
              ) : repr ? (
                <>
                  ¿Estás seguro que deseas reprogramar la reunión del día{" "}
                  {moment(date).format("LLLL")} al{" "}
                  <b>{moment(selectedDate).format("LLLL")}</b>?
                </>
              ) : null}
            </DialogContentText>
          </DialogContent>
          <DialogActions>
            <Button
              color="error"
              variant="text"
              onClick={() => {
                setConfirmTurn(false);
                setInit(undefined);
                setRepr(false);
              }}
            >
              Cancelar
            </Button>
            {repr ? (
              <Button onClick={onConfirmClick} autoFocus>
                Confirmar
              </Button>
            ) : (
              <Button href={init} disabled={!init} autoFocus>
                {init ? "Ir a pagar" : "Preparando pago..."}
              </Button>
            )}
          </DialogActions>
        </Dialog>
        <Snackbar
          open={meetingError}
          anchorOrigin={{ vertical: "top", horizontal: "center" }}
          autoHideDuration={4000}
          onClose={() => setMeetingError(false)}
        >
          <Alert elevation={6} variant="filled" severity="error">
            {message}
          </Alert>
        </Snackbar>
      </section>
    </Layout>
  );
}

export const getServerSideProps = withAuth(
  async (auth: Auth | null, context: any) => {
    if (auth!.role === "doctor") {
      return {
        redirect: {
          destination: "/",
          permanent: false,
        },
      };
    }

    let { query } = context;

    try {
      let doctor = await axios.get(
        `${process.env.NEXT_PUBLIC_API_URL}/doctor/${query.id}`,
        {
          withCredentials: true,
          headers: { Authorization: `Bearer ${context.req.cookies.token}` },
        }
      );

      doctor = doctor.data;

      let doctorAvailability = await axios.get(
        `${process.env.NEXT_PUBLIC_API_URL}/schedule/doctor/${query.id}`,
        {
          withCredentials: true,
          headers: { Authorization: `Bearer ${context.req.cookies.token}` },
        }
      );

      doctorAvailability = doctorAvailability.data;

      let user = await axios.get(
        `${process.env.NEXT_PUBLIC_API_URL}/user/${auth?.dni}`,
        {
          withCredentials: true,
          headers: { Authorization: `Bearer ${context.req.cookies.token}` },
        }
      );

      user = user.data;

      return {
        props: {
          auth,
          doctor,
          doctorAvailability,
          user,
        },
      };
    } catch {
      return {
        props: {
          auth,
        },
      };
    }
  },
  { protected: true, roles: ['user', 'admin'] }
);
