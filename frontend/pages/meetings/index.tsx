import withAuth from "@/lib/withAuth";
import { Auth } from "../../types";
import axios from "axios";
import Layout from "@/components/layout";
import { Autocomplete, useTheme } from "@mui/material";
import MeetingAgenda from "@/components/meetingAgenda";
import { useRouter } from "next/router";
import { FaUserDoctor } from "react-icons/fa6";
import Input from "@/components/input";
import { useFormik } from "formik";
import { MeetingResponseDto } from "@/components/dto/meeting.dto";
import { SpecialityResponseDto } from "@/components/dto/speciality.dto";
import Button from "@/components/button";
import { IoMdSearch } from "react-icons/io";
import Alert from "@mui/material/Alert";
import Link from "@mui/material/Link";
import moment from "moment";

interface Meeting {
  auth: Auth;
  meetings: MeetingResponseDto[];
  specialities: SpecialityResponseDto[];
  doctor: any;
}

export default function Meetings(props: Meeting) {
  const theme = useTheme();
  const router = useRouter();

  const incompleteDoctorData =
    props.doctor &&
    (!props.doctor.cbu ||
      !props.doctor.priceMeeting ||
      !props.doctor.durationMeeting);

  const filtersForm = useFormik({
    initialValues: {
      name: "",
      specialityId: "",
      status: "",
    },
    onSubmit: async (values, { setSubmitting }) => {
      router.push(`/meetings/?${new URLSearchParams(values).toString()}`);
      setSubmitting(false);
    },
  });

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
      <div className="max-w-6xl w-full mx-auto">
        <form
          className="mx-4 md:mx-8 mt-4 md:mt-0 flex flex-col sm:flex-row sm:items-end bg-white p-4 sm:p-5 border border-line rounded-lg gap-4"
          onSubmit={filtersForm.handleSubmit}
        >
          <div
            className={`${props.auth.role === "user" ? "w-full sm:w-1/3" : "w-full sm:w-1/2"
              }`}
          >
            <Input
              name="name"
              onChange={filtersForm.handleChange}
              startadornment={
                <FaUserDoctor color={theme.palette.primary.main} />
              }
              fullWidth
              label="Nombre"
            />
          </div>
          <div
            className={`${props.auth.role === "user" ? "w-full sm:w-1/3" : "hidden"
              }`}
          >
            <Autocomplete
              onChange={(event, newValue: any) => {
                filtersForm.setFieldValue(
                  "specialityId",
                  newValue ? newValue.id : ""
                );
              }}
              disablePortal
              noOptionsText="Especialidad no encontrada"
              options={props.specialities.map((spec: any) => ({
                id: spec.id,
                label: spec.name,
              }))}
              renderInput={(params: any) => (
                <Input
                  onChange={filtersForm.handleChange}
                  name="specialityId"
                  {...params}
                  label="Especialidad"
                />
              )}
            />
          </div>
          <div
            className={`${props.auth.role === "user" ? "w-full sm:w-1/3" : "w-full sm:w-1/2"
              }`}
          >
            <Autocomplete
              onChange={(event, newValue: any) => {
                filtersForm.setFieldValue(
                  "status",
                  newValue ? newValue.id : ""
                );
              }}
              disablePortal
              noOptionsText="Estado no encontrado"
              options={[
                { id: "Pagada", label: "Pagada" },
                { id: "Finalizada", label: "Finalizada" },
                { id: "Cancelada", label: "Cancelada" },
              ]}
              renderInput={(params: any) => (
                <Input
                  onChange={filtersForm.handleChange}
                  name="status"
                  {...params}
                  label="Estado"
                />
              )}
            />
          </div>
          <Button type="submit" size="large" startIcon={<IoMdSearch />}>
            Buscar
          </Button>
        </form>
        <section>
          <div className="px-4 md:px-8 mt-6">
            {planExpiration() &&
              <Alert className="w-full shadow-md rounded-md" severity="error">
                Tu plan expirará el {`${planExpiration()?.format('LLL')}hs`}. Por favor, renueva el mismo en <Link href="/config">configuración</Link>
              </Alert>}
            {props.auth.role === "doctor" && !props.doctor.plan ? (
              <Alert className="w-full shadow-md rounded-md" severity="warning">
                Para realizar reuniones debes solicitar un{" "}
                <Link href="/config/plan">plan de trabajo</Link>
              </Alert>
            ) : incompleteDoctorData ? (
              <Alert className="w-full shadow-md rounded-md" severity="warning">
                Para realizar reuniones debes de completar los datos
                obligatorios de tu <Link href="/config">configuración</Link>
              </Alert>
            ) : props.auth.role === "doctor" &&
              props.doctor.schedules.length === 0 ? (
              <Alert className="w-full shadow-md rounded-md" severity="warning">
                Para realizar reuniones debes registrar al menos un rango
                horario en <Link href="/config">configuración</Link>
              </Alert>
            ) : (
              ""
            )}
            <div className="my-6">
              <MeetingAgenda auth={props.auth} meetings={props.meetings} />
            </div>
          </div>
        </section>
      </div>
    </Layout>
  );
}

export const getServerSideProps = withAuth(
  async (auth: Auth | null, context: any) => {
    let { query } = context;

    try {
      let doctor = null;
      if (auth?.role === "doctor") {
        doctor = await axios.get(
          `${process.env.NEXT_PUBLIC_API_URL}/doctor/user/${auth?.id}`,
          {
            withCredentials: true,
            headers: { Authorization: `Bearer ${context.req.cookies.token}` },
          }
        );
        doctor = doctor.data;
      }

      let meetings;
      if (auth?.role !== "doctor") {
        meetings = await axios.get(
          `${process.env.NEXT_PUBLIC_API_URL}/meeting/user/${auth?.id
          }?${new URLSearchParams(query).toString()}`,
          {
            withCredentials: true,
            headers: { Authorization: `Bearer ${context.req.cookies.token}` },
          }
        );
      } else {
        meetings = await axios.get(
          `${process.env.NEXT_PUBLIC_API_URL}/meeting/doctor/${auth?.id
          }?${new URLSearchParams(query).toString()}`,
          {
            withCredentials: true,
            headers: { Authorization: `Bearer ${context.req.cookies.token}` },
          }
        );
      }

      meetings = meetings.data;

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
          meetings,
          specialities,
          auth,
          doctor,
        },
      };
    } catch {
      return {
        props: {
          meetings: [],
          specialities: [],
          doctor: null,
          auth,
        },
      };
    }
  },
  { protected: true, roles: ['user', 'doctor', 'admin'] }
);
