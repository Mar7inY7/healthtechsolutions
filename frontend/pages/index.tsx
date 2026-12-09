import SpecialityChip from "@/components/specialityChip";
import React, { useEffect } from "react";
import Layout from "@/components/layout";
import { isOngoing } from "@/lib/meeting";
import withAuth from "@/lib/withAuth";
import { Auth } from "../types";
import Button from "@/components/button";
import moment from "moment";
import "moment/locale/es";
import axios from "axios";
import { useRouter } from "next/router";
import { Chip } from "@mui/material";
import { DoctorResponseDto } from "@/components/dto/doctor.dto";
import Avatar from "@/components/avatar";
import Link from "@mui/material/Link";
import { NotificationResponseDto } from "@/components/dto/notification.dto";
import {
  PiArrowRightBold,
  PiBellDuotone,
  PiGearSixDuotone,
  PiShieldCheckDuotone,
  PiTagDuotone,
} from "react-icons/pi";
import { PlanResponseDto } from "@/components/dto/plan.dto";
import PlanCard from "@/components/planCard";
import { TubeArt } from "@/components/tube";
import { notificationHref, notificationText } from "@/lib/notifications";
import Alert from "@mui/material/Alert";
import Rate from "@/components/rate";

export default function Home(props: any) {
  const router = useRouter();

  useEffect(() => {
    moment.locale("es");
  }, []);

  const [plans, setPlans] = React.useState<PlanResponseDto[]>([]);

  const incompleteDoctorData =
    props.doctor &&
    (!props.doctor.cbu ||
      !props.doctor.priceMeeting ||
      !props.doctor.durationMeeting);

  const markAsRead = async (id: number) => {
    await axios.patch(
      `${process.env.NEXT_PUBLIC_API_URL}/notification/${id}`,
      {},
      {
        withCredentials: true,
        headers: { Authorization: `Bearer ${props.auth.token}` },
      }
    );
  };

  useEffect(() => {
    if (props.doctor) {
      setPlans(
        props.plans.filter((plan: any) => plan.id > props.doctor.planId || plan.id === 3)
      );
    }
  }, []);

  const planExpiration = () => {
    if (!(props.auth.role === "doctor") || !props.doctor.plan) return;
    const lastPayment = moment(props.doctor.planLastPayment);
    const planExpiration = lastPayment.add(1, 'months');

    const diff = moment().diff(planExpiration, 'days');

    // Si luego de un mes del último pago, pasaron más de N días, entonces el plan expirará cuando N = 5, o sea, pasaron 5 días luego
    // de que haya pasado un mes del último pago
    if (diff >= 0) return planExpiration.add(5, 'days');

  };

  const { auth, lastMeeting } = props;
  const isDoctor = auth.role === "doctor";
  const ongoing = Boolean(lastMeeting) && isOngoing(lastMeeting);
  const person = isDoctor ? lastMeeting?.user : lastMeeting?.doctor?.user;
  const hasPremium = props.doctor?.plan?.id === 3;

  const openMeeting = () =>
    router.push(
      `/meetings/${btoa(
        `${lastMeeting.user?.id ?? auth.id}.${moment(
          lastMeeting.startDatetime
        ).format("YYYY-MM-DDTHH:mm:ss")}`
      )}`
    );

  const openNotification = (n: NotificationResponseDto) => {
    markAsRead(n.id).catch(console.log);
    const href = notificationHref(n);
    if (href) router.push(href);
  };

  return (
    <Layout auth={auth}>
      <section className="px-4 md:px-8 pt-4 md:pt-0 pb-10 flex flex-col gap-6 max-w-7xl w-full mx-auto">
        {planExpiration() && (
          <Alert severity="error">
            Tu plan expirará el {planExpiration()?.format("LLL")} hs. Renovalo en{" "}
            <Link href="/config">configuración</Link>
          </Alert>
        )}
        {isDoctor && !props.doctor.plan ? (
          <Alert severity="warning">
            Para realizar reuniones necesitás un{" "}
            <Link href="/config/plan">plan de trabajo</Link>
          </Alert>
        ) : incompleteDoctorData ? (
          <Alert severity="warning">
            Para realizar reuniones completá los datos obligatorios de tu{" "}
            <Link href="/config">configuración</Link>
          </Alert>
        ) : props.doctor && props.doctor.schedules.length === 0 ? (
          <Alert severity="warning">
            Para realizar reuniones registrá al menos un rango horario en{" "}
            <Link href="/config">configuración</Link>
          </Alert>
        ) : null}

        <div className="relative overflow-hidden rounded-leaf-lg panel-lit text-white p-6 sm:p-10 min-h-[15rem] flex flex-col justify-center">
          <TubeArt
            live={ongoing}
            className="absolute right-0 top-0 h-full w-auto max-w-[70%] opacity-30 md:opacity-100"
          />
          <div className="relative max-w-xl">
            <h1 className="heading text-3xl sm:text-4xl">Hola, {auth.name}</h1>
            {lastMeeting?.startDatetime ? (
              <>
                <p className="mt-3 text-lg text-brand-100">
                  {ongoing ? "Tenés una consulta en curso con " : "Tu próxima consulta es con "}
                  <b className="text-white">
                    {person?.name} {person?.surname}
                  </b>
                  <span className="block first-letter:uppercase">
                    {moment(lastMeeting.startDatetime)
                      .locale("es")
                      .format("dddd D [de] MMMM, HH:mm [hs]")}
                  </span>
                </p>
                <Button
                  className="mt-6"
                  onClick={openMeeting}
                  endIcon={<PiArrowRightBold size={16} />}
                  sx={heroButton}
                >
                  {ongoing ? "Ir a la consulta" : "Ver reunión"}
                </Button>
              </>
            ) : (
              <>
                <p className="mt-3 text-lg text-brand-100">
                  No tenés consultas pendientes.
                </p>
                {!isDoctor && (
                  <Button
                    className="mt-6"
                    onClick={() => router.push("/doctors")}
                    endIcon={<PiArrowRightBold size={16} />}
                    sx={heroButton}
                  >
                    Reservar un turno
                  </Button>
                )}
              </>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 xl:grid-cols-3 gap-6 items-start">
          <section className="xl:col-span-2">
            {!isDoctor ? (
              <>
                <h2 className="heading text-2xl mb-4">Profesionales recomendados</h2>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  {props.doctors.map((doctor: DoctorResponseDto) => (
                    <article
                      key={doctor.id}
                      className="card rounded-leaf p-5 flex flex-col items-center text-center gap-3 card-hover"
                    >
                      <Avatar
                        labelProps={{ className: "hidden" }}
                        name={doctor.user.name}
                        surname={doctor.user.surname}
                        size={120}
                        photo={doctor.user.image || undefined}
                      />
                      <h3 className="heading text-xl">
                        {doctor.user.name} {doctor.user.surname}
                      </h3>
                      <div className="flex flex-wrap justify-center gap-2">
                        {doctor.specialities.map((spec: any) => (
                <SpecialityChip key={spec.id} id={spec.id} name={spec.name} />
              ))}
                      </div>
                      <Rate rate={Number(doctor.avgRate)} size="small" />
                      <Button
                        variant="outlined"
                        fullWidth
                        className="mt-auto"
                        onClick={() => router.push(`/doctors/${doctor.id}`)}
                      >
                        Ver turnos
                      </Button>
                    </article>
                  ))}
                </div>
              </>
            ) : (
              <>
                <h2 className="heading text-2xl mb-1">
                  {!props.doctor.plan
                    ? "Elegí un plan de trabajo para comenzar"
                    : hasPremium
                    ? "Tenés el plan Premium"
                    : "Mejorá tu plan"}
                </h2>
                <p className="text-muted mb-4">
                  {hasPremium
                    ? "Ya disfrutás todos los beneficios de la plataforma."
                    : "Ganá visibilidad y recibí más pacientes."}
                </p>
                <div className="flex flex-wrap gap-4">
                  {plans.map((p: PlanResponseDto) => (
                    <PlanCard key={p.id} plan={p}>
                      {hasPremium ? (
                        <Chip color="primary" label="Plan actual" />
                      ) : (
                        <Button onClick={() => router.push("/config/plan/" + p.id)}>
                          Elegir plan
                        </Button>
                      )}
                    </PlanCard>
                  ))}
                </div>
              </>
            )}
          </section>

          <aside className="flex flex-col gap-4">
            <h2 className="heading text-2xl">Novedades</h2>
            <div className="card rounded-lg divide-y divide-line overflow-hidden">
              {props.notifications.length === 0 && (
                <p className="p-5 text-muted flex items-center gap-3">
                  <PiBellDuotone className="text-2xl text-primary" aria-hidden />
                  Estás al día
                </p>
              )}
              {props.notifications.slice(0, 5).map((n: any) => (
                <button
                  key={n.id}
                  onClick={() => openNotification(n)}
                  className="w-full text-left p-5 hover:bg-brand-50 transition-colors"
                >
                  {notificationText(n)}
                  <span className="block text-sm text-muted mt-1">
                    {moment(n.created_at).locale("es").fromNow()}
                  </span>
                </button>
              ))}
            </div>
            {auth.role === "user" &&
              lastMeeting?.user?.healthInsurances.length === 0 && (
                <Shortcut
                  icon={<PiTagDuotone />}
                  title="Sumá tu obra social"
                  text="Accedé a descuentos con los profesionales."
                  onClick={() => router.push("/profile")}
                />
              )}
            {isDoctor && (
              <Shortcut
                icon={<PiGearSixDuotone />}
                title="Tu consultorio"
                text="Horarios, precio de la consulta y obras sociales."
                onClick={() => router.push("/config")}
              />
            )}
            {auth.role === "admin" && (
              <Shortcut
                icon={<PiShieldCheckDuotone />}
                title="Administración"
                text="Usuarios, planes, especialidades y facturación."
                onClick={() => router.push("/admin")}
              />
            )}
          </aside>
        </div>
      </section>
    </Layout>
  );
}

const heroButton = {
  "&.MuiButton-containedPrimary": {
    background: "#fff",
    color: "primary.main",
    "&:hover": { background: "#d9f0e2" },
  },
};

const Shortcut: React.FC<{
  icon: React.ReactElement;
  title: string;
  text: string;
  onClick: () => void;
}> = ({ icon, title, text, onClick }) => (
  <button
    onClick={onClick}
    className="group card rounded-leaf p-5 flex items-center gap-4 text-left card-hover"
  >
    <span className="size-12 shrink-0 grid place-items-center rounded-leaf-sm bg-brand-50 text-primary text-2xl">
      {icon}
    </span>
    <span className="grow">
      <span className="heading text-lg block">{title}</span>
      <span className="text-muted text-sm">{text}</span>
    </span>
    <PiArrowRightBold
      aria-hidden
      className="text-primary transition-transform motion-safe:group-hover:translate-x-1"
    />
  </button>
);

export const getServerSideProps = withAuth(
  async (auth: Auth | null, context: any) => {
    let lastMeeting;
    let id = auth?.id;

    let doctor;

    if (auth?.role === "doctor") {
      doctor = await axios.get(
        `${process.env.NEXT_PUBLIC_API_URL}/doctor/user/${auth?.id}`,
        {
          withCredentials: true,
          headers: { Authorization: `Bearer ${context.req.cookies.token}` },
        }
      );
      doctor = doctor.data;
      id = doctor.id;
    }

    lastMeeting = await axios.get(
      `${process.env.NEXT_PUBLIC_API_URL}/meeting/lastMeeting/${id}`,
      {
        withCredentials: true,
        headers: { Authorization: `Bearer ${context.req.cookies.token}` },
      }
    );

    lastMeeting = lastMeeting.data;

    let doctors;

    try {
      doctors = await axios.get(
        `${process.env.NEXT_PUBLIC_API_URL}/doctor/advertised_doctors`,
        {
          withCredentials: true,
          headers: { Authorization: `Bearer ${context.req.cookies.token}` },
        }
      );

      doctors = doctors.data;
    } catch (error) {
      doctors = [];
    }

    const not = await axios.get(
      `${process.env.NEXT_PUBLIC_API_URL}/notification/${auth?.id}`,
      {
        withCredentials: true,
        headers: { Authorization: `Bearer ${auth?.token}` },
      }
    );

    const notifications = not.data;

    let plans = await axios.get(`${process.env.NEXT_PUBLIC_API_URL}/plan`, {
      withCredentials: true,
      headers: { Authorization: `Bearer ${auth?.token}` },
    });

    plans = plans.data;

    if (!doctor) {
      doctor = null;
    }

    return {
      props: {
        auth,
        lastMeeting,
        doctors,
        doctor,
        notifications: notifications.filter((n: NotificationResponseDto) => {
          if (n.type === "meeting" && !n.meeting) return false;

          return n.readed === false;
        }),
        plans,
      },
    };
  },
  { protected: true, roles: ['user', 'doctor', 'admin'] }
);
