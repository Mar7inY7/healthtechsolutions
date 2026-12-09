import React, { useState, useEffect } from "react";
import axios from "axios";
import { getDepartment } from "@/lib/georef";
import Avatar from "@/components/avatar";
import moment from "moment";
import "moment/locale/es";
import Input from "@/components/input";
import { useFormik } from "formik";
import * as Yup from "yup";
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
  Snackbar,
} from "@mui/material";
import { useRouter } from "next/router";
import { Auth } from "../types";
import { HealthInsuranceResponseDto } from "../components/dto/healthInsurance.dto";
import withAuth from "@/lib/withAuth";
import Layout from "@/components/layout";
import { TubeDivider } from "@/components/tube";
import {
  PiBuildingsDuotone,
  PiCakeDuotone,
  PiCameraBold,
  PiEnvelopeSimpleDuotone,
  PiGenderFemaleDuotone,
  PiGenderMaleDuotone,
  PiIdentificationCardDuotone,
  PiKeyDuotone,
  PiMapPinDuotone,
  PiPhoneDuotone,
  PiTrashBold,
} from "react-icons/pi";
import { font } from "@/lib/fonts";

export default function ProfileView(props: any) {
  const router = useRouter();

  const [change, setChange] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const [updated, setUpdated] = useState(false);
  const [error, setError] = useState(false);
  const [user, setUser] = useState<any>(null);
  const [healthInsurances, setHealthInsurances] = useState<
    HealthInsuranceResponseDto[]
  >([]);
  const [healthInsurance, setHealthInsurance] = useState<any>({
    id: 0,
    label: "",
  });

  const [success, setSuccess] = useState<boolean>(false);
  const [message, setMessage] = useState<string>("");
  const [confirmDeleteHi, setConfirmDeleteHi] = useState<boolean>(false);
  const [confirmHealthInsurance, setConfirmHealthInsurance] =
    useState<boolean>(false);
  const [cod, setCod] = useState<string>("");
  const [hiToDelete, setHiToDelete] = useState<number>(-1);

  useEffect(() => {
    moment.locale("es");
  }, []);

  function showDni() {
    let dni = user.dni;

    dni = dni
      .split("")
      .map((l: string, i: number) => {
        if (i === 2 || i === 5) {
          return "." + l;
        }

        return l;
      })
      .join("");

    return dni;
  }

  function handleChangeFile($e: any) {
    if ($e.target.files && $e.target.files[0]) {
      handleChange($e);
    }
  }

  const changePass = useFormik({
    initialValues: {
      newPassword: "",
      repeatPassword: "",
    },
    validationSchema: Yup.object({
      newPassword: Yup.string().required("Debes ingresar tu contraseña"),
      repeatPassword: Yup.string().required("Debes re-ingresar tu contraseña"),
    }),
    onSubmit: async (values, { setSubmitting }) => {
      if (values.newPassword.length < 8 || values.repeatPassword.length < 8) {
        setError(true);
        setMessage("La contraseña debe tener al menos 8 caracteres");
        return;
      }

      try {
        if (values.newPassword === values.repeatPassword) {
          await axios.patch(
            `${process.env.NEXT_PUBLIC_API_URL}/user/${props.auth.id}`,
            {
              password: values.newPassword,
            },
            {
              withCredentials: true,
              headers: { Authorization: `Bearer ${props.auth.token}` },
            }
          );

          setChange(false);
          setUpdated(true);
          setMessage("Contraseña actualizada con éxito!");
          setSuccess(true);
          changePass.resetForm();
        } else {
          setError(true);
          setMessage("Las contraseñas deben ser iguales!");
        }
      } catch (error: any) {
        console.error(error);
      }
    },
  });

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
  };

  const onConfirmClick = async () => {
    if (confirm) {
      await changePass.submitForm();
      setConfirm(false);
    } else if (confirmHealthInsurance) {
      handleClickHealthInsurance();
      setConfirmHealthInsurance(false);
    } else if (confirmDeleteHi) {
      handleClickDeleteHi();
      setConfirmDeleteHi(false);
    }
  };

  function handleClickFile($e: any, hi?: boolean) {
    if (hi) {
      const file = document.getElementById("file2");
      file?.click();
    } else {
      const file = document.getElementById("file");
      file?.click();
    }
  }

  async function handleChange($e: any) {
    if (
      $e.target.files &&
      $e.target.files[0] &&
      ($e.target.files[0].type.includes("jpg") ||
        $e.target.files[0].type.includes("jpeg") ||
        $e.target.files[0].type.includes("png"))
    ) {
      const fd = new FormData();
      fd.append("file", $e.target.files[0]);

      await axios.post(
        `${process.env.NEXT_PUBLIC_API_URL}/user/${user.dni}/image`,
        fd,
        {
          withCredentials: true,
          headers: { Authorization: `Bearer ${props.auth.token}` },
        }
      );

      const u = await axios.get(
        `${process.env.NEXT_PUBLIC_API_URL}/user/${user.dni}`,
        {
          withCredentials: true,
          headers: { Authorization: `Bearer ${props.auth.token}` },
        }
      );

      setSuccess(true);
      setMessage("Imágen actualizada con éxito!");
      setUser({ ...user, image: u.data.image });

      localStorage.setItem('refreshSession', '1');

      router.push(router.pathname);
    } else {
      setError(true);
      setMessage("Debes seleccionar una imagen!");
    }
  }

  useEffect(() => {
    const fetchUser = async () => {
      const user = await axios.get(
        `${process.env.NEXT_PUBLIC_API_URL}/user/${props.auth.dni}`,
        {
          withCredentials: true,
          headers: { Authorization: `Bearer ${props.auth.token}` },
        }
      );

      setHealthInsurances(
        props.healthInsurances.filter((hi: any) => {
          return !user.data.healthInsurances
            .map((h: any) => h.healthInsuranceId)
            .includes(hi.id);
        })
      );

      setUser({ ...user.data, ...(await getDepartment(user.data.city)) });
    };

    fetchUser();
  }, [healthInsurance, hiToDelete]);

  const handleClickHealthInsurance = async () => {
    if (healthInsurance.id === 0) {
      setMessage("Debes seleccionar una obra social!");
      setError(true);
      return;
    }

    if (props.auth.role !== "doctor" && !cod) {
      setMessage("Debes ingresar un número de afiliado!");
      setError(true);
      return;
    }

    await axios.patch(
      `${process.env.NEXT_PUBLIC_API_URL}/user/healthInsurance/${props.auth.id}`,
      {
        healthInsuranceId: healthInsurance.id,
        cod,
      },
      {
        withCredentials: true,
        headers: { Authorization: `Bearer ${props.auth.token}` },
      }
    );

    setMessage("Obra social agregada con éxito!");
    setSuccess(true);

    setHealthInsurance(null);
    setCod("");
  };

  return (
    <Layout auth={props.auth}>
      <section className={`flex ${font.className}`}>
        {user && (
          <div className="px-4 md:px-8 pb-10 pt-4 md:pt-0 max-w-6xl w-full mx-auto grid grid-cols-1 lg:grid-cols-[20rem_minmax(0,1fr)] gap-6 items-start">
            <section className="card rounded-leaf p-6 flex flex-col items-center">
              <button
                type="button"
                aria-label="Cambiar foto de perfil"
                onClick={handleClickFile}
                className="relative group"
              >
                <Avatar
                  labelProps={{ className: "hidden" }}
                  name={user.name}
                  surname={user.surname}
                  size={152}
                  photo={user.image || undefined}
                />
                <span className="absolute -bottom-2 -right-2 size-11 grid place-items-center rounded-leaf-sm bg-primary text-white border-4 border-white transition-transform motion-safe:group-hover:scale-110">
                  <PiCameraBold aria-hidden />
                </span>
              </button>
              <input type="file" id="file" className="hidden" onChange={handleChangeFile} />
              <h1 className="heading text-2xl text-center mt-5">
                {user.name} {user.surname}
              </h1>
              <TubeDivider />
              <ul className="w-full flex flex-col gap-3">
                {[
                  [<PiEnvelopeSimpleDuotone key="i" />, user.email],
                  [<PiBuildingsDuotone key="i" />, [user.department, user.province].filter(Boolean).join(", ")],
                  [<PiMapPinDuotone key="i" />, user.address],
                  [<PiIdentificationCardDuotone key="i" />, showDni()],
                  [<PiPhoneDuotone key="i" />, user.phone],
                  [<PiCakeDuotone key="i" />, `${moment().diff(user.birthday, "years")} años`],
                  [
                    user.gender ? <PiGenderFemaleDuotone key="i" /> : <PiGenderMaleDuotone key="i" />,
                    user.gender ? "Femenino" : "Masculino",
                  ],
                ].map(([icon, text], idx) =>
                  text ? (
                    <li key={idx} className="flex items-start gap-3 break-words min-w-0">
                      <span className="text-primary text-xl mt-0.5 shrink-0">{icon}</span>
                      <span className="min-w-0 break-words">{text}</span>
                    </li>
                  ) : null
                )}
              </ul>
            </section>
            <section className="card rounded-leaf p-6 sm:p-8 min-w-0">
              {props.auth.role !== "doctor" && (
                <div className="flex flex-col w-full">
                  <h4 className="heading text-2xl">
                    Obras sociales
                  </h4>
                  <div className="flex flex-col sm:flex-row sm:items-end gap-4 mt-5 mb-4 w-full">
                    <Autocomplete
                      className={"w-full"}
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
                          onChange={() => { }}
                          name="healthInsuranceId"
                          {...params}
                          label="Obra social"
                        />
                      )}
                    />
                    <Input
                      className="w-full"
                      label="Número de afiliado"
                      onChange={($e) => setCod($e.target.value)}
                      value={cod}
                    ></Input>
                    <Button
                      className="shrink-0"
                      onClick={() => {
                        setConfirmHealthInsurance(true);
                      }}
                    >
                      Agregar
                    </Button>
                  </div>
                  <div>
                    {user.healthInsurances.map((h: any, idx: number) => {
                      return (
                        <div className="p-1" key={idx}>
                          {h.healthInsurance?.name ? (
                            <div className="flex items-center justify-between gap-3 bg-brand-50 rounded-leaf-sm pl-4 pr-1 py-1">
                              <p>
                                <b>{h.healthInsurance.name}</b>{" "}
                                <span className="text-muted">N.º {h.cod}</span>
                              </p>
                              <IconButton
                                size="small"
                                onClick={() => {
                                  setHiToDelete(h.healthInsurance.id);
                                  setConfirmDeleteHi(true);
                                }}
                              >
                                <PiTrashBold className="text-error" size={18} aria-label="Eliminar" />
                              </IconButton>
                            </div>
                          ) : (
                            ""
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
              <div className={props.auth.role !== "doctor" ? "mt-8 pt-8 border-t border-line" : ""}>
                <h4 className="heading text-2xl">
                  Contraseña
                </h4>
                <div className="flex flex-col">
                  {!change && (
                    <Button
                      variant="outlined"
                      className="self-start mt-4"
                      startIcon={<PiKeyDuotone />}
                      onClick={() => setChange(true)}
                    >
                      Cambiar contraseña
                    </Button>
                  )}
                  {change && (
                    <div className="mt-5">
                      <form
                        className="flex flex-col items-start gap-4 max-w-sm"
                        onSubmit={changePass.handleSubmit}
                      >
                        <Input
                          className="w-full"
                          type="password"
                          name="newPassword"
                          onChange={changePass.handleChange}
                          onBlur={changePass.handleBlur}
                          value={changePass.values.newPassword}
                          label="Nueva contraseña"
                          error={Boolean(
                            changePass.touched.newPassword &&
                            changePass.errors.newPassword
                          )}
                          helperText={
                            changePass.errors.newPassword &&
                            changePass.touched.newPassword &&
                            changePass.errors.newPassword
                          }
                        />
                        <Input
                          className="w-full"
                          type="password"
                          name="repeatPassword"
                          onChange={changePass.handleChange}
                          onBlur={changePass.handleBlur}
                          value={changePass.values.repeatPassword}
                          label="Repita la contraseña"
                          error={Boolean(
                            changePass.touched.repeatPassword &&
                            changePass.errors.repeatPassword
                          )}
                          helperText={
                            changePass.errors.repeatPassword &&
                            changePass.touched.repeatPassword &&
                            changePass.errors.repeatPassword
                          }
                        />
                        <Button onClick={() => setConfirm(true)}>
                          Guardar contraseña
                        </Button>
                      </form>
                    </div>
                  )}
                </div>
              </div>
            </section>
            <Dialog
              open={confirm || confirmHealthInsurance || confirmDeleteHi}
              onClose={() => {
                setConfirm(false);
                setConfirmHealthInsurance(false);
                setConfirmDeleteHi(false);
              }}
              aria-labelledby="alert-dialog-title"
              aria-describedby="alert-dialog-description"
            >
              <DialogTitle id="alert-dialog-title">
                {confirm
                  ? "Confirmar cambio"
                  : confirmHealthInsurance
                    ? "Confirmar obra social"
                    : confirmDeleteHi
                      ? "Confirmar eliminación"
                      : ""}
              </DialogTitle>
              <DialogContent>
                <DialogContentText id="alert-dialog-description">
                  {confirm
                    ? "¿Estás seguro que deseas cambiar la contraseña?"
                    : confirmHealthInsurance
                      ? "Estás seguro que deseas agregar la obra social?"
                      : confirmDeleteHi
                        ? "Estás seguro que deseas eliminar esta obra social?"
                        : ""}
                </DialogContentText>
              </DialogContent>
              <DialogActions>
                <Button
                  color="error"
                  variant="text"
                  onClick={() => {
                    setConfirm(false);
                    setConfirmHealthInsurance(false);
                    setConfirmDeleteHi(false);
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
              open={updated || success}
              anchorOrigin={{ vertical: "top", horizontal: "center" }}
              autoHideDuration={4000}
              onClose={() => {
                setUpdated(false);
                setSuccess(false);
              }}
            >
              <Alert elevation={6} variant="filled" severity="success">
                {message}
              </Alert>
            </Snackbar>
            <Snackbar
              open={error}
              anchorOrigin={{ vertical: "top", horizontal: "center" }}
              autoHideDuration={4000}
              onClose={() => setError(false)}
            >
              <Alert elevation={6} variant="filled" severity="error">
                {message}
              </Alert>
            </Snackbar>
          </div>
        )}
      </section>
    </Layout>
  );
}

export const getServerSideProps = withAuth(
  async (auth: Auth | null, context: any) => {
    let healthInsurances = await axios.get(
      `${process.env.NEXT_PUBLIC_API_URL}/healthInsurance`,
      {
        withCredentials: true,
        headers: { Authorization: `Bearer ${context.req.cookies.token}` },
      }
    );

    healthInsurances = healthInsurances.data;
    return {
      props: {
        auth,
        healthInsurances,
      },
    };
  },
  { protected: true, roles: ['user', 'doctor', 'admin'] }
);
