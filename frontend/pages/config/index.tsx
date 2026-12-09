import SpecialityChip from "@/components/specialityChip";
import React, { useEffect, useState } from "react";
import Layout from "@/components/layout";
import { PiTrashBold, PiXBold } from "react-icons/pi";
import { TubeDivider } from "@/components/tube";
import withAuth from "@/lib/withAuth";
import { Auth } from "../../types";
import axios from "axios";
import Avatar from "@/components/avatar";
import {
  FaBuildingColumns,
  FaMoneyBill1Wave,
  FaMoneyBillTransfer,
  FaStopwatch,
} from "react-icons/fa6";
import { fontBold } from "@/lib/fonts";
import Button from "@/components/button";
import {
  Alert,
  Autocomplete,
  Dialog,
  DialogActions,
  DialogContent,
  DialogContentText,
  DialogTitle,
  IconButton,
  MenuItem,
  Select,
  Snackbar,
} from "@mui/material";
import { UserResponseDto } from "@/components/dto/user.dto";
import { useRouter } from "next/router";
import { DoctorResponseDto } from "@/components/dto/doctor.dto";
import Rate from "@/components/rate";
import { ScheduleResponseDto } from "@/components/dto/schedule.dto";
import Input from "@/components/input";
import { useFormik } from "formik";
import { HealthInsuranceResponseDto } from "@/components/dto/healthInsurance.dto";
import Link from "next/link";
import { NotificationResponseDto } from "@/components/dto/notification.dto";
import moment from "moment";
import "moment/locale/es";
import { pesos } from "@/lib/formatCurrency";
import { PlanResponseDto } from "@/components/dto/plan.dto";
import { validCBU } from "@/lib/cbuValidator";

interface ConfigProps {
  user: UserResponseDto;
  doctor: DoctorResponseDto;
  schedules: ScheduleResponseDto[];
  healthInsurances: HealthInsuranceResponseDto[];
  notification: NotificationResponseDto;
  plans: PlanResponseDto[];
  auth: Auth;
  token: string;
}

export default function Config(props: ConfigProps) {
  const router = useRouter();
  const days = [
    {
      day: -1,
      d: "",
    },
    {
      day: 1,
      d: "Lunes",
    },
    {
      day: 2,
      d: "Martes",
    },
    {
      day: 3,
      d: "Miércoles",
    },
    {
      day: 4,
      d: "Jueves",
    },
    {
      day: 5,
      d: "Viernes",
    },
    {
      day: 6,
      d: "Sábado",
    },
    {
      day: 0,
      d: "Domingo",
    },
  ];

  const minutesFrom = [
    "",
    "01:00",
    "02:00",
    "03:00",
    "04:00",
    "05:00",
    "06:00",
    "07:00",
    "08:00",
    "09:00",
    "10:00",
    "11:00",
    "12:00",
    "13:00",
    "14:00",
    "15:00",
    "16:00",
    "17:00",
    "18:00",
    "19:00",
    "20:00",
    "21:00",
    "22:00",
    "23:00",
    "24:00",
  ];


  const [modify, setModify] = useState(false);
  const [minutesTo, setMinutesTo] = useState<string[]>([]);
  const [healthInsurance, setHealthInsurance] = useState<any>({
    id: 0,
    label: "",
  });
  const [duration, setDuration] = useState<number>(
    props.doctor.durationMeeting ?? ""
  );
  const [day, setDay] = useState<number>(-1);
  const [from, setFrom] = useState<string>("");
  const [to, setTo] = useState<string>("");

  const [error, setError] = useState<boolean>(false);
  const [success, setSuccess] = useState<boolean>(false);
  const [message, setMessage] = useState<string>("");

  const [confirmSchedule, setConfirmSchedule] = useState<boolean>(false);
  const [confirmUpdate, setConfirmUpdate] = useState<boolean>(false);
  const [confirmCancelPlan, setConfirmCancelPlan] = useState<boolean>(false);
  const [confirmDeleteSchedule, setConfirmDeleteSchedule] = useState<any>(null);
  const [confirmHealthInsurance, setConfirmHealthInsurance] =
    useState<boolean>(false);
  const [description, setDescription] = useState<string>("");
  const [hiToDelete, setHiToDelete] = useState<number>(-1);
  const [confirmDeleteHi, setConfirmDeleteHi] = useState<boolean>(false);

  const healthInsurances = props.healthInsurances.filter((hi: any) => {
    return !props.doctor.user.healthInsurances
      .map((h: any) => h.healthInsuranceId)
      .includes(hi.id);
  });

  useEffect(() => {
    moment.locale("es");

    addEventListener("resize", () => {
      setModify(false);
    });

    setDescription(props.doctor.description ?? "");
  }, []);


  const incompleteDoctorData =
    !props.doctor.cbu ||
    !props.doctor.priceMeeting ||
    !props.doctor.durationMeeting;

  const updateForm = useFormik({
    initialValues: {
      durationMeeting: duration,
      priceMeeting: props.doctor.priceMeeting ?? "",
      phone: props.doctor.user.phone ?? "",
      cbu: props.doctor.cbu ?? "",
      alias: props.doctor.alias ?? "",
    },
    onSubmit: async (values, { setSubmitting }) => {
      if (values.priceMeeting.toString().length === 0) {
        setMessage("Ingrese un valor para el precio de la reunión");
        setError(true);
        return;
      }

      if (!duration) {
        setMessage("Ingrese un valor para la duración de la reunión");
        setError(true);
        return;
      }

      if (values.cbu && !validCBU(values.cbu)) {
        setMessage("CBU inválido");
        setError(true);
        return;
      }

      values.durationMeeting = duration;
      await axios.patch(
        `${process.env.NEXT_PUBLIC_API_URL}/user/${props.doctor.user.id}`,
        values,
        {
          withCredentials: true,
          headers: { Authorization: `Bearer ${props.auth.token}` },
        }
      );

      await axios.patch(
        `${process.env.NEXT_PUBLIC_API_URL}/doctor/${props.doctor.id}`,
        { ...values, description },
        {
          withCredentials: true,
          headers: { Authorization: `Bearer ${props.auth.token}` },
        }
      );

      setModify(false);

      setMessage("Datos actualizados correctamente!");
      setSuccess(true);

      router.push(`/config`);
    },
  });

  const addScheduleForm = useFormik({
    initialValues: {
      day: 0,
      start_hour: 0,
      end_hour: 0,
      doctorId: props.doctor.id,
    },
    onSubmit: async (values, { setSubmitting }) => {
      if (day > -1 && from && to) {
        values.day = day;
        values.start_hour = Number(from);
        values.end_hour = Number(to);

        try {
          if (values.end_hour != 0) {
            await axios.post(
              `${process.env.NEXT_PUBLIC_API_URL}/schedule`,
              values,
              {
                withCredentials: true,
                headers: { Authorization: `Bearer ${props.auth.token}` },
              }
            );

            setMessage("Rango horario agregado con éxito!");
            setSuccess(true);

            setDay(-1);
            setFrom("");
            setTo("");
          }
        } catch (e: any) {
          setMessage(e.response.data.message);
          setError(true);
        }
      } else {
        setMessage("Debe cargar todos los datos");
        setError(true);
      }

      router.push(`/config`);
    },
  });

  const handleChange = ($e: any) => {
    setMinutesTo(
      minutesFrom
        .map((m) => m.split(":")[0])
        .filter((m) => m > $e.target.value)
        .map((m) => m.concat(":00"))
    );

    setFrom($e.target.value);
  };

  const handleClickHealthInsurance = async () => {
    if (!healthInsurance.id) {
      setMessage("Obra social requerida!");
      setError(true);

      return;
    }

    await axios.patch(
      `${process.env.NEXT_PUBLIC_API_URL}/user/healthInsurance/${props.doctor.user.id}`,
      {
        healthInsuranceId: healthInsurance.id,
      },
      {
        withCredentials: true,
        headers: { Authorization: `Bearer ${props.auth.token}` },
      }
    );

    setMessage("Obra social agregada con éxito!");
    setSuccess(true);
    setHealthInsurance(null);

    router.push("/config");
  };

  const handleClickDeleteSchedule = async () => {

    try {
      let results: any = await axios.delete(
        `${process.env.NEXT_PUBLIC_API_URL}/schedule/${confirmDeleteSchedule.id}`,
        {
          withCredentials: true,
          headers: { Authorization: `Bearer ${props.auth.token}` },
        }
      );

      results = results.data;

      setMessage("Se eliminó el rango horario con éxito");
      setSuccess(true);

      router.push("/config");

    }
    catch {
      setMessage('Se ha producido un error al eliminar el rango horario')
      setError(true);
    }
  };

  const onConfirmClick = () => {
    if (confirmSchedule) {
      addScheduleForm.handleSubmit();
      setConfirmSchedule(false);
    } else if (confirmUpdate) {
      updateForm.handleSubmit();
      setConfirmUpdate(false);
    } else if (confirmCancelPlan) {
      handleClickCancelPlan();
      setConfirmCancelPlan(false);
    } else if (confirmHealthInsurance) {
      handleClickHealthInsurance();
      setConfirmHealthInsurance(false);
    } else if (confirmDeleteHi) {
      handleClickDeleteHi();
      setConfirmDeleteHi(false);
    } else if (confirmDeleteSchedule) {
      handleClickDeleteSchedule();
      setConfirmDeleteSchedule(null);
    }
  };

  const handleClickDeleteHi = async () => {
    await axios.delete(
      `${process.env.NEXT_PUBLIC_API_URL}/user/unsetHI/${hiToDelete}`,
      {
        withCredentials: true,
        headers: { Authorization: `Bearer ${props.auth.token}` },
      }
    );

    setMessage("Obra social eliminada con éxito!");
    setSuccess(true);

    setHiToDelete(-1);

    router.push("/config");
  };

  const handleClickCancelPlan = async () => {
    await axios.patch(
      `${process.env.NEXT_PUBLIC_API_URL}/doctor/plan/${props.doctor.id}`,
      {},
      {
        withCredentials: true,
        headers: { Authorization: `Bearer ${props.auth.token}` },
      }
    );

    setMessage("Plan cancelado con éxito!");
    setSuccess(true);

    router.push("/config");
  };

  const formatRange = () => {
    let dayStr = moment().day(confirmDeleteSchedule.day).format('dddd');
    dayStr = dayStr.charAt(0).toUpperCase() + dayStr.slice(1);

    const startHour = `${confirmDeleteSchedule.start_hour.toString().padStart(2, '0')}:00hs`;
    const endHour = `${confirmDeleteSchedule.end_hour.toString().padStart(2, '0')}:00hs`;

    return `${dayStr} desde las ${startHour} hasta las ${endHour}`;

  };

  const planExpiration = () => {
    if (!(props.auth.role === "doctor") || !props.doctor.plan) return;
    const lastPayment = moment(props.doctor.planLastPayment);
    const planExpiration = lastPayment.add(1, 'months');

    const diff = moment().diff(planExpiration, 'days');

    // Si luego de un mes del último pago, pasaron más de N días, entonces el plan expirará cuando N = 5, o sea, pasaron 5 días luego
    // de que haya pasado un mes del último pago
    if (diff >= 0) return planExpiration.add(5, 'days');

  };

  return (
    <Layout auth={props.auth}>
      <section className="px-4 md:px-8 pb-10 pt-4 md:pt-0 max-w-7xl w-full mx-auto">
        <div className="grid grid-cols-1 lg:grid-cols-[20rem_minmax(0,1fr)] gap-6 items-start">
          <div className="card rounded-leaf p-6 flex flex-col items-center">
            <Avatar
              labelProps={{ className: "hidden" }}
              name={props.doctor.user.name}
              surname={props.doctor.user.surname}
              size={144}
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
            <Rate
              rate={Number(props.doctor.avgRate)}
              count={Number(props.doctor.count)}
            />
            <TubeDivider />
            <p className="text-muted line-clamp-[8]">
              {props.doctor.description || "Todavía no cargaste una descripción"}
            </p>
            <dl className="w-full mt-5 flex flex-col divide-y divide-line">
              {[
                ["Precio", props.doctor.priceMeeting ? pesos.format(props.doctor.priceMeeting) : "-"],
                ["Duración", props.doctor.durationMeeting ? `${props.doctor.durationMeeting} minutos` : "-"],
                ["CBU / CVU", props.doctor.cbu || "-"],
                ["Alias", props.doctor.alias || "-"],
              ].map(([name, value]) => (
                <div key={name} className="flex justify-between gap-4 py-2.5">
                  <dt className="text-muted shrink-0">{name}</dt>
                  <dd className="font-medium text-right break-all">{value}</dd>
                </div>
              ))}
            </dl>
            <Button
              className="mt-5"
              fullWidth
              variant="outlined"
              onClick={() => setModify(!modify)}
            >
              {modify ? "Volver" : "Modificar datos"}
            </Button>
          </div>
          <div className="min-w-0">
            <div>
              {!modify && (
                <div className="card rounded-leaf divide-y divide-line">
                  <div className="p-6">
                    <h2 className="heading text-xl mb-4">Obras sociales</h2>
                    <div className="flex flex-col sm:flex-row gap-3 sm:items-end mb-4">
                      <Autocomplete
                        className="w-full sm:w-72"
                        value={healthInsurance}
                        onChange={(event, newValue: any) => {
                          setHealthInsurance(newValue);
                        }}
                        disablePortal
                        noOptionsText="Obra social no encontrada"
                        options={healthInsurances.map((hi: any) => ({
                          id: hi.id,
                          label: hi.name,
                        }))}
                        renderInput={(params: any) => (
                          <Input
                            onChange={() => {}}
                            name="healthInsuranceId"
                            {...params}
                            label="Obra social"
                          />
                        )}
                      />
                      <Button onClick={() => setConfirmHealthInsurance(true)}>
                        Agregar
                      </Button>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {props.doctor.user.healthInsurances.length > 0 ? (
                        props.doctor.user.healthInsurances.map((hi: any) => (
                          <div
                            key={hi.healthInsurance.id}
                            className="flex items-center gap-1 bg-brand-50 rounded-leaf-sm pl-4"
                          >
                            <span className="font-medium">{hi.healthInsurance.name}</span>
                            <IconButton
                              aria-label={`Quitar ${hi.healthInsurance.name}`}
                              onClick={() => {
                                setHiToDelete(hi.healthInsurance.id);
                                setConfirmDeleteHi(true);
                              }}
                            >
                              <PiTrashBold size={18} className="text-error" />
                            </IconButton>
                          </div>
                        ))
                      ) : (
                        <p className="text-muted">Todavía no trabajás con ninguna obra social.</p>
                      )}
                    </div>
                  </div>
                  <div className="p-6">
                    <h2 className="heading text-xl mb-4">Plan de trabajo</h2>
                    {planExpiration() && (
                      <Alert className="mb-4" severity="error">
                        Tu plan expirará el {planExpiration()?.format("LLL")} hs. Renovalo para seguir operando.
                      </Alert>
                    )}
                    {props.auth.role === "doctor" && !props.doctor.plan && (
                      <Alert className="mb-4" severity="warning">
                        Para realizar reuniones necesitás un plan de trabajo.
                      </Alert>
                    )}
                    <div className="panel-lit text-white rounded-leaf p-5 flex flex-wrap items-center justify-between gap-4">
                      <div>
                        <p className="heading text-xl">
                          {props.doctor.plan ? `Plan ${props.doctor.plan.name}` : "Sin plan"}
                        </p>
                        {props.doctor.plan && props.doctor.planSince && (
                          <p className="text-brand-200 text-sm">
                            Desde el {moment(props.doctor.planSince).format("LL")}
                          </p>
                        )}
                      </div>
                      <div className="flex flex-wrap gap-2">
                        {props.doctor.plan ? (
                          <>
                            {planExpiration() && (
                              <Link href={`/config/plan/${props.doctor.planId}`}>
                                <Button size="small" sx={lightButton}>Renovar</Button>
                              </Link>
                            )}
                            <Link href="/config/plan">
                              <Button size="small" sx={lightButton}>
                                {Math.max(...props.plans.map((a) => a.id)) !== props.doctor.plan.id ? "Mejorar plan" : "Cambiar plan"}
                              </Button>
                            </Link>
                            <Button
                              size="small"
                              variant="text"
                              sx={{ color: "#ffd0cb" }}
                              onClick={() => setConfirmCancelPlan(true)}
                            >
                              Cancelar plan
                            </Button>
                          </>
                        ) : (
                          <Link href="/config/plan">
                            <Button size="small" sx={lightButton}>Elegir plan</Button>
                          </Link>
                        )}
                      </div>
                    </div>
                  </div>
                  <div className="p-6">
                    <h2 className="heading text-xl mb-4">Horarios de atención</h2>
                    {props.schedules.length === 0 && (
                      <Alert className="mb-4" severity="warning">
                        Para realizar reuniones registrá al menos un rango horario.
                      </Alert>
                    )}
                    <form
                      className="grid grid-cols-1 sm:grid-cols-[1fr_1fr_1fr_auto] gap-3 sm:items-end mb-6"
                      onSubmit={($e: any) => {
                        $e.preventDefault();
                        setConfirmSchedule(true);
                      }}
                    >
                      <label className="flex flex-col gap-1 text-sm text-muted">
                        Día
                        <Select value={day} onChange={($e: any) => setDay($e.target.value)}>
                          {days.map((d) => (
                            <MenuItem key={d.day} value={d.day}>
                              {d.d}
                            </MenuItem>
                          ))}
                        </Select>
                      </label>
                      <label className="flex flex-col gap-1 text-sm text-muted">
                        Desde
                        <Select value={from} onChange={handleChange}>
                          {minutesFrom.map((m, idx) => (
                            <MenuItem key={idx} value={m.split(":")[0]}>
                              {m}
                            </MenuItem>
                          ))}
                        </Select>
                      </label>
                      <label className="flex flex-col gap-1 text-sm text-muted">
                        Hasta
                        <Select value={to} onChange={($e: any) => setTo($e.target.value)}>
                          {minutesTo.map((m, idx) => (
                            <MenuItem key={idx} value={m.split(":")[0]}>
                              {m}
                            </MenuItem>
                          ))}
                        </Select>
                      </label>
                      <Button type="submit" size="large">
                        Agregar
                      </Button>
                    </form>
                    <ul className="flex flex-col divide-y divide-line">
                      {days
                        .filter((d) => d.day >= 0)
                        .map((d) => {
                          const ranges = props.schedules.filter((r) => r.day === d.day);
                          return (
                            <li key={d.day} className="py-2.5 flex flex-wrap items-center gap-x-4 gap-y-2 min-h-[60px]">
                              <span className="w-28 font-medium">{d.d}</span>
                              {ranges.length === 0 && <span className="text-muted">No atiende</span>}
                              {ranges.map((r) => (
                                <span
                                  key={r.id}
                                  className="flex items-center gap-1 bg-brand-50 rounded-leaf-sm pl-4"
                                >
                                  {String(r.start_hour).padStart(2, "0")}:00 a{" "}
                                  {String(r.end_hour).padStart(2, "0")}:00
                                  <IconButton
                                    aria-label={`Quitar horario del ${d.d}`}
                                    onClick={() => setConfirmDeleteSchedule(r)}
                                  >
                                    <PiXBold size={16} className="text-error" />
                                  </IconButton>
                                </span>
                              ))}
                            </li>
                          );
                        })}
                    </ul>
                  </div>
                </div>
              )}
              <div
                className={`card rounded-leaf p-6 ${
                  modify ? "" : "hidden"
                }`}
              >
                <form
                  onSubmit={($e: any) => {
                    $e.preventDefault();
                    setConfirmUpdate(true);
                  }}
                >
                  <div className="flex justify-center">
                    <div className="w-full">
                      <h3
                        className={`text-xl ${fontBold.className}`}
                      >
                        Parámetros
                      </h3>
                      {incompleteDoctorData && (
                        <Alert
                          className="w-full shadow-md rounded-md my-2"
                          severity="warning"
                        >
                          Para realizar reuniones debes de completar los datos
                          obligatorios de tu configuración (*)
                        </Alert>
                      )}
                      <div className="flex flex-col md:flex-row gap-10 mt-4 md:mt-0 justify-between items-center">
                        <div className="w-full xl:w-1/2">
                          <h4 className="flex items-center gap-2 text-muted mb-1">
                            <FaStopwatch /> Duración (*)
                          </h4>
                          <Select
                            className="w-full"
                            value={duration}
                            onChange={($e: any) => setDuration($e.target.value)}
                          >
                            {[10, 15, 30, 45, 60].map((d, idx) => (
                              <MenuItem key={idx} value={d}>
                                {d} min
                              </MenuItem>
                            ))}
                          </Select>
                        </div>
                        <div className="w-full xl:w-1/2">
                          <h4 className="flex items-center gap-2 text-muted mb-1">
                            <FaMoneyBill1Wave /> Precio (*)
                          </h4>
                          <Input
                            className="w-full"
                            type="text"
                            name="priceMeeting"
                            onChange={updateForm.handleChange}
                            onBlur={updateForm.handleBlur}
                            value={updateForm.values.priceMeeting}
                          />
                        </div>
                      </div>
                      <div className="my-4">
                        <h3 className="text-muted mb-1">
                          Descripción
                        </h3>
                        <textarea
                          onChange={($e) => setDescription($e.target.value)}
                          rows={8}
                          className="border border-[#c9d5ce] rounded-md w-full resize-none focus:outline-none focus:border-primary p-3"
                          value={description}
                        ></textarea>
                      </div>
                      <div className="flex flex-col md:flex-row gap-10 mt-4 md:mt-0 justify-between items-center">
                        <div className="w-full xl:w-1/2">
                          <h4 className="flex items-center gap-2 text-muted mb-1">
                            <FaBuildingColumns /> CBU/CVU (*)
                          </h4>
                          <div className="flex items-center">
                            <Input
                              className="w-full"
                              type="text"
                              name="cbu"
                              onChange={updateForm.handleChange}
                              onBlur={updateForm.handleBlur}
                              value={updateForm.values.cbu}
                            />
                          </div>
                        </div>
                        <div className="w-full xl:w-1/2">
                          <h4 className="flex items-center gap-2 text-muted mb-1">
                            <FaMoneyBillTransfer /> Alias
                          </h4>
                          <div className="flex items-center">
                            <Input
                              className="w-full"
                              type="text"
                              name="alias"
                              onChange={updateForm.handleChange}
                              onBlur={updateForm.handleBlur}
                              value={updateForm.values.alias}
                            />
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                  <div className="flex justify-center mt-4">
                    <Button type="submit">Guardar cambios</Button>
                  </div>
                </form>
              </div>
            </div>
          </div>
          <Dialog
            open={
              confirmSchedule ||
              confirmUpdate ||
              confirmCancelPlan ||
              confirmHealthInsurance ||
              confirmDeleteHi ||
              Boolean(confirmDeleteSchedule)
            }
            onClose={() => {
              setConfirmSchedule(false);
              setConfirmUpdate(false);
              setConfirmCancelPlan(false);
              setConfirmHealthInsurance(false);
              setConfirmDeleteHi(false);
              setConfirmDeleteSchedule(null);
            }}
            aria-labelledby="alert-dialog-title"
            aria-describedby="alert-dialog-description"
          >
            <DialogTitle
              id="alert-dialog-title"
              className={`${fontBold.className} text-primary text-lg`}
            >
              {confirmSchedule
                ? "Rango horario"
                : confirmUpdate
                  ? "Datos personales"
                  : confirmCancelPlan
                    ? "Cancelar plan"
                    : confirmHealthInsurance
                      ? "Confirmar obra social"
                      : confirmDeleteHi
                        ? "Eliminar obra social"
                        : Boolean(confirmDeleteSchedule)
                          ? "Eliminar rango horario"
                          : ""}
            </DialogTitle>
            <DialogContent>
              <DialogContentText id="alert-dialog-description">
                {confirmSchedule
                  ? "¿Desea agregar el rango horario?"
                  : confirmUpdate
                    ? "¿Desea actualizar los datos?"
                    : confirmCancelPlan
                      ? "¿Desea cancelar su plan actual?"
                      : confirmHealthInsurance
                        ? "¿Desea agregar la obra social?"
                        : confirmDeleteHi
                          ? "¿Estás seguro que deseas eliminar la obra social?"
                          : Boolean(confirmDeleteSchedule) ? <>¿Estás seguro que deseas eliminar el rango horario del día <span className="font-bold">{formatRange()}</span>?</>
                            : ""}
              </DialogContentText>
            </DialogContent>
            <DialogActions>
              <Button
                color="error"
                variant="text"
                onClick={() => {
                  setConfirmSchedule(false);
                  setConfirmUpdate(false);
                  setConfirmCancelPlan(false);
                  setConfirmHealthInsurance(false);
                  setConfirmDeleteHi(false);
                  setConfirmDeleteSchedule(null);
                }}
              >
                Cancelar
              </Button>
              <Button onClick={onConfirmClick} autoFocus>
                Confirmar
              </Button>
            </DialogActions>
          </Dialog>
          <Snackbar
            open={error || success}
            anchorOrigin={{ vertical: "top", horizontal: "center" }}
            autoHideDuration={4000}
            onClose={() => {
              setError(false);
              setSuccess(false);
            }}
          >
            <Alert
              elevation={6}
              variant="filled"
              severity={error ? "error" : "success"}
            >
              {message}
            </Alert>
          </Snackbar>
        </div>
      </section>
    </Layout>
  );
}

const lightButton = {
  "&.MuiButton-containedPrimary": {
    background: "#fff",
    color: "primary.main",
    "&:hover": { background: "#d9f0e2" },
  },
};

export const getServerSideProps = withAuth(
  async (auth: Auth | null, context: any) => {
    let d = await axios.get<DoctorResponseDto>(
      `${process.env.NEXT_PUBLIC_API_URL}/doctor/user/${auth?.id}`,
      {
        withCredentials: true,
        headers: { Authorization: `Bearer ${context.req.cookies.token}` },
      }
    );

    const doctor = d.data;

    let s = await axios.get<ScheduleResponseDto[]>(
      `${process.env.NEXT_PUBLIC_API_URL}/schedule/${doctor.id}`,
      {
        withCredentials: true,
        headers: { Authorization: `Bearer ${context.req.cookies.token}` },
      }
    );

    const schedules = s.data;

    let healthInsurances = await axios.get(
      `${process.env.NEXT_PUBLIC_API_URL}/healthInsurance`,
      {
        withCredentials: true,
        headers: { Authorization: `Bearer ${context.req.cookies.token}` },
      }
    );

    healthInsurances = healthInsurances.data;

    let notification = await axios.get(
      `${process.env.NEXT_PUBLIC_API_URL}/notification/verification/${auth?.id}`,
      {
        withCredentials: true,
        headers: { Authorization: `Bearer ${context.req.cookies.token}` },
      }
    );

    notification = notification.data;

    let plans = await axios.get(`${process.env.NEXT_PUBLIC_API_URL}/plan`, {
      withCredentials: true,
      headers: { Authorization: `Bearer ${auth?.token}` },
    });

    plans = plans.data;

    return {
      props: {
        doctor,
        schedules: schedules,
        healthInsurances,
        notification,
        auth,
        plans,
      },
    };
  },
  { protected: true, roles: ['doctor'] }
);
