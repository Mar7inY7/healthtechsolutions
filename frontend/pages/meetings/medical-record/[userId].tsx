import SpecialityChip from "@/components/specialityChip";
import React, { useEffect, useState } from "react";
import Layout from "@/components/layout";
import withAuth from "@/lib/withAuth";
import { Auth } from "../../../types";

import Table from "@mui/material/Table";
import TableBody from "@mui/material/TableBody";
import TableCell from "@mui/material/TableCell";
import TableContainer from "@mui/material/TableContainer";
import TableHead from "@mui/material/TableHead";
import TableRow from "@mui/material/TableRow";
import Paper from "@mui/material/Paper";
import axios from "axios";
import { MedicalRecordResponse } from "@/components/dto/medical-record.dto";
import moment from "moment";
import "moment/locale/es";
import { fontBold } from "@/lib/fonts";
import {
  FaFile,
  FaPaperclip,
} from "react-icons/fa6";
import { useRouter } from "next/router";
import { IoAdd } from "react-icons/io5";
import Link from "next/link";
import {
  Alert,
  Autocomplete,
  Box,
  Chip,
  Fade,
  Modal,
  Snackbar,
} from "@mui/material";
import Button from "@/components/button";
import { MeetingResponseDto } from "@/components/dto/meeting.dto";
import { showDni } from "@/lib/dni";
import { UserResponseDto } from "@/components/dto/user.dto";
import Avatar from "@/components/avatar";
import Input from "@/components/input";
import { FaEdit } from "react-icons/fa";
import HealthInsurance from "@/components/healthInsurance";
import Paginator from "@/components/paginator";

interface MedicalRecordI {
  medicalRecords: MedicalRecordResponse[];
  user: UserResponseDto;
  pages: number;
  meetings: MeetingResponseDto[];
  auth: Auth;
}

export default function MedicalRecord(props: MedicalRecordI) {
  const router = useRouter();

  const [detail, setDetail] = useState<string>("");
  const [observations, setObservations] = useState<string>("");
  const [meeting, setMeeting] = useState<any>();
  const [file, setFile] = useState<any>();
  const [files, setFiles] = useState<boolean>(false);
  const [filesU, setFilesU] = useState<any[]>([]);
  const [error, setError] = useState<boolean>(false);
  const [message, setMessage] = useState<string>("");
  const [success, setSuccess] = useState<boolean>(false);
  const [id, setId] = useState<number>();
  const [medicalRecordId, setMedicalRecordId] = useState<number>();
  const [modal, setModal] = useState<boolean>(false);
  const [add, setAdd] = useState<boolean>(false);
  const [upload, setUpload] = useState<boolean>(false);

  useEffect(() => {
    moment.locale("es");
  }, []);

  const handleClickAdd = async () => {
    let success = false;

    if (detail.length === 0) {
      setMessage("El detalle es requerido");
      setError(true);
      return;
    }

    if (detail.length > 500) {
      setMessage("El detalle debe tener como máximo 500 caracteres");
      setError(true);
      return;
    }

    if (observations.length > 120) {
      setMessage("Las observaciones deben tener como máximo 120 caracteres");
      setError(true);
      return;
    }

    if (add) {
      if (detail && meeting) {
        await axios.post(
          `${process.env.NEXT_PUBLIC_API_URL}/medicalRecord`,
          {
            datetime: new Date(),
            detail,
            observations,
            userId: router.query.userId,
            startDatetime: meeting,
          },
          {
            withCredentials: true,
            headers: { Authorization: `Bearer ${props.auth.token}` },
          }
        );

        success = true;
        setSuccess(true);
        setMessage("Se ha agregado el registro médico correctamente");
        setAdd(false);
      } else {
        setError(true);
        setMessage(
          "Por favor, indique la reunión y el detalle de la misma. Las observaciones son opcionales"
        );
      }
    } else {
      await axios.patch(
        `${process.env.NEXT_PUBLIC_API_URL}/medicalRecord/${medicalRecordId}`,
        {
          detail,
          observations,
        },
        {
          withCredentials: true,
          headers: { Authorization: `Bearer ${props.auth.token}` },
        }
      );

      success = true;
      setSuccess(true);
      setMessage("Se ha actualizado el registro médico correctamente");
    }

    if (success) {
      setModal(false);
      setDetail("");
      setObservations("");
      router.push(`/meetings/medical-record/${router.query.userId}`);
    }
  };

  const handleClickAddFile = async () => {
    if (
      file.type?.includes("office") ||
      file.type?.includes("pdf") ||
      file.type?.includes("jpg") ||
      file.type?.includes("jpeg") ||
      file.type?.includes("png")
    ) {
      const formData = new FormData();
      formData.append("file", file);
      formData.append("type", file.type);
      await axios.post(
        `${process.env.NEXT_PUBLIC_API_URL}/medicalRecord/${id}/file`,
        formData,
        {
          withCredentials: true,
          headers: {
            Authorization: `Bearer ${props.auth.token}`,
            "Content-Type": "multipart/form-data",
          },
        }
      );

      setSuccess(true);
      setMessage("Se ha agregado el archivo correctamente");
      setFile(null);
      setModal(false);
      const f = document.querySelector("#file") as HTMLInputElement;
      f.value = "";
    } else {
      setError(true);
      setMessage("Por favor, seleccione un archivo válido");
    }

    setFile(null);
    router.push(`/meetings/medical-record/${router.query.userId}`);
  };

  async function handleClick(url: string, name: string, type: string) {
    await axios({
      url: `${process.env.NEXT_PUBLIC_API_URL}/uploads/medical-record/${url}`,
      method: "GET",
      responseType: "blob",
    }).then((response) => {
      if (type.includes("office")) {
        const url = window.URL.createObjectURL(new Blob([response.data]));
        const link = document.createElement("a");
        link.href = url;
        link.setAttribute("download", `${name}`);
        document.body.appendChild(link);
        link.click();
      }
    });
  }

  return (
    <Layout auth={props.auth}>
      <section className="px-4 md:px-8 pb-10 pt-4 md:pt-0 max-w-7xl w-full mx-auto">
        <div className="card rounded-leaf p-6 mb-6 flex flex-wrap items-center gap-6">
          <Avatar
            labelProps={{ className: "hidden" }}
            name={props.user.name}
            surname={props.user.surname}
            size={112}
            photo={props.user.image || undefined}
          />
          <div>
            <p className="text-muted">Historia clínica</p>
            <h1 className="heading text-3xl">
              {props.user.name} {props.user.surname}
            </h1>
            <p className="mt-1">
              DNI {props.user.dni && showDni(props.user.dni)} ·{" "}
              {moment().diff(props.user.birthday, "years")} años ·{" "}
              {props.user.gender ? "Femenino" : "Masculino"}
            </p>
          </div>
          <HealthInsurance
            className="md:ml-auto"
            healthInsurances={props.user.healthInsurances}
          />
        </div>
        <div>
          <div className="flex justify-between items-center gap-2 text-primary mb-6">
            <div className="flex items-center gap-2">
              <Button
                onClick={() => {
                  setModal(true);
                  setAdd(true);
                  setUpload(false);
                }}
                startIcon={<IoAdd />}
                className="mr-auto"
              >
                Nueva historia clínica
              </Button>
            </div>
            <Paginator
              pages={props.pages}
              route={`/meetings/medical-record/${router.query.userId}`}
            ></Paginator>
          </div>
          <TableContainer component={Paper}>
            <Table aria-label="medical record table">
              <TableHead>
                <TableRow>
                  <TableCell
                    align="center"
                  >
                    Médico
                  </TableCell>
                  <TableCell
                    align="center"
                  >
                    Especialidad
                  </TableCell>
                  <TableCell
                    align="center"
                  >
                    Fecha de la reunión
                  </TableCell>
                  <TableCell
                    align="center"
                  >
                    Detalle
                  </TableCell>
                  <TableCell
                    align="center"
                  >
                    Observaciones
                  </TableCell>
                  <TableCell
                    align="center"
                  >
                    Operaciones
                  </TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {props.medicalRecords.map((row, idx) => (
                  <TableRow
                    key={idx}
                    sx={{ "&:last-child td, &:last-child th": { border: 0 } }}
                  >
                    <TableCell
                      className="text-sm"
                      align="center"
                     
                    >
                      {row.meeting.doctor.user.surname +
                        ", " +
                        row.meeting.doctor.user.name}
                    </TableCell>
                    <TableCell
                      className="text-sm"
                      align="center"
                     
                    >
                      <div className="flex justify-center gap-2">
                        {row.meeting.doctor.specialities.map((s: any) => (
                <SpecialityChip key={s.id} id={s.id} name={s.name} />
              ))}
                      </div>
                    </TableCell>
                    <TableCell
                      className="text-sm"
                      align="center"
                     
                    >
                      {moment(row.meeting.startDatetime).format("LLL")}
                    </TableCell>
                    <TableCell
                      className="text-sm"
                      align="center"
                     
                    >
                      <div className="flex justify-center items-center gap-2 xl:break-words">
                        {row.detail}
                      </div>
                    </TableCell>
                    <TableCell
                      className="text-sm"
                      align="center"
                     
                    >
                      <div className="xl:break-words">
                        {row.observations ? row.observations : "-"}
                      </div>
                    </TableCell>
                    <TableCell
                      className="text-sm"
                      align="center"
                     
                    >
                      {props.auth.id === row.meeting.doctor.user.id ? (
                        <div className="flex justify-center items-center gap-2">
                          <FaEdit
                            className="text-primary text-lg hover:cursor-pointer hover:opacity-70"
                            onClick={() => {
                              setModal(true);
                              setUpload(false);
                              setDetail(row.detail);
                              setObservations(row.observations ?? "");
                              setMedicalRecordId(row.id);
                            }}
                          />
                          <FaFile
                            onClick={() => {
                              setId(row.id);
                              setModal(true);
                              setUpload(true);
                              setAdd(false);
                              setFilesU(row.files);
                            }}
                            className="text-primary text-lg hover:cursor-pointer hover:opacity-70"
                          />
                        </div>
                      ) : '-'}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
          {props.medicalRecords.length === 0 && (
            <p className="text-center text-xl text-slate-400 mt-4">
              No se encontraron resultados
            </p>
          )}
        </div>
        <input
          type="file"
          name="file"
          id="file"
          className="hidden"
          onChange={($e: any) => {
            setFile($e?.target?.files[0]);
          }}
        />
        {files && (
          <div className="flex justify-center items-center gap-2 text-xl p-4">
            {props.medicalRecords.map((mr, idx) => {
              return (
                <div key={idx}>
                  {mr.files[0]?.type.includes("office") ? (
                    <p
                      className="text-primary mt-[2px] p-[2px] rounded-sm hover:cursor-pointer hover:opacity-70 underline"
                      onClick={() =>
                        handleClick(
                          mr.files[0].url,
                          mr.files[0].name,
                          mr.files[0].type
                        )
                      }
                    >
                      {mr.files[0]?.name}
                    </p>
                  ) : (
                    <Link
                      className="flex items-center"
                      target="_blank"
                      href={`${process.env.NEXT_PUBLIC_API_URL}/uploads/medical-record/${mr.files[0]?.url}`}
                    >
                      <p className="text-primary mt-[2px] p-[2px] rounded-sm hover:cursor-pointer hover:opacity-70 underline">
                        {mr.files[0]?.name}
                      </p>
                    </Link>
                  )}
                </div>
              );
            })}
          </div>
        )}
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
        <Modal
          open={modal}
          onClose={() => {
            setModal(false);
            setAdd(false);
            setDetail("");
            setFile(false);
            setObservations("");
          }}
        >
          <Fade in={modal}>
            <Box
              className="w-10/12 sm:w-8/12 md:w-6/12 lg:w-4/12"
              sx={{
                position: "absolute" as "absolute",
                top: "50%",
                left: "50%",
                outline: "none",
                transform: "translate(-50%, -50%)",
                bgcolor: "background.paper",
                boxShadow: 24,
                p: 4,
              }}
            >
              <div className={`flex flex-col ${upload ? "gap-2" : "gap-6"}`}>
                <h2
                  className={`${fontBold.className} text-primary text-xl mb-2`}
                >
                  {!upload
                    ? add
                      ? "Agregar historia clínica"
                      : "Editar historia clínica"
                    : "Archivos"}
                </h2>
                {!upload ? (
                  <>
                    {add && (
                      <Autocomplete
                        onChange={(event, newValue: any) =>
                          setMeeting(newValue ? newValue.id : null)
                        }
                        disablePortal
                        noOptionsText="No hay reuniones realizadas"
                        options={props.meetings.map(
                          (meeting: MeetingResponseDto) => ({
                            id: moment(meeting.startDatetime).format(
                              "YYYY-MM-DDTHH:mm:ss"
                            ),
                            label: moment(meeting.startDatetime).format("LLL"),
                          })
                        )}
                        renderInput={(params: any) => (
                          <Input
                            variant="outlined"
                            onChange={() => { }}
                            name="healthInsuranceId"
                            {...params}
                            label="Reunión"
                          />
                        )}
                      />
                    )}
                    <div className="flex flex-col gap-2">
                      <Input
                        onChange={($e) => setDetail($e.target.value)}
                        label="Detalle"
                        multiline
                        inputProps={{
                          "maxlength": 500,
                        }}
                        rows={9}
                        fullWidth
                        color="primary"
                        variant="outlined"
                        value={detail}
                      />
                      <span className={`self-end ${detail.length === 500 ? 'text-error' : ''}`}>{detail.length}/500</span>
                    </div>
                    <Input
                      onChange={($e) => setObservations($e.target.value)}
                      label="Observaciones"
                      fullWidth
                      value={observations}
                      variant="outlined"
                    />
                    <Button onClick={handleClickAdd}>ACEPTAR</Button>
                  </>
                ) : (
                  <>
                    <div>
                      <div className="flex flex-col gap-2 flex-wrap xl:flex-nowrap items-start xl:justify-between xl:items-center xl:flex-row xl:gap-0">
                        <Button
                          startIcon={<IoAdd />}
                          onClick={() => {
                            const file = document.getElementById("file");
                            setFiles(false);
                            file?.click();
                          }}
                        >
                          SUBIR ARCHIVO
                        </Button>
                        {file && (
                          <>
                            {file?.type.includes("office") ? (
                              <p className="text-primary mt-[2px] p-[2px] rounded-sm underline text-center">
                                {file?.name}
                              </p>
                            ) : (
                              <p className="text-primary mt-[2px] p-[2px] rounded-sm underline text-center">
                                {file?.name}
                              </p>
                            )}
                            <Button
                              size="small"
                              variant="outlined"
                              startIcon={<FaPaperclip />}
                              onClick={handleClickAddFile}
                            >
                              Agregar
                            </Button>
                          </>
                        )}
                      </div>
                    </div>
                    <div className="flex flex-col gap-3 mt-2">
                      {filesU.length > 0 ? (
                        filesU.map((f, idx) => {
                          return (
                            <a
                              key={idx}
                              target="_blank"
                              href={`${process.env.NEXT_PUBLIC_API_URL}/uploads/medical-record/${f.url}`}
                            >
                              <Chip
                                size="medium"
                                variant="outlined"
                                color="primary"
                                className={`${fontBold.className} hover:bg-primary hover:text-white`}
                                label={f.name}
                              />
                            </a>
                          );
                        })
                      ) : (
                        <p>
                          Aún no has cargado ningún archivo a esta historia
                          clínica
                        </p>
                      )}
                    </div>
                  </>
                )}
              </div>
            </Box>
          </Fade>
        </Modal>
      </section>
    </Layout>
  );
}

export const getServerSideProps = withAuth(
  async (auth: Auth | null, context: any) => {
    const { userId, page } = context.query;

    let medicalRecords = await axios.get(
      `${process.env.NEXT_PUBLIC_API_URL}/medicalRecord/user/${userId}?page=${page}`,
      {
        withCredentials: true,
        headers: { Authorization: `Bearer ${context.req.cookies.token}` },
      }
    );

    medicalRecords = medicalRecords.data;

    let user = await axios.get(
      `${process.env.NEXT_PUBLIC_API_URL}/user/id/${userId}`,
      {
        withCredentials: true,
        headers: { Authorization: `Bearer ${context.req.cookies.token}` },
      }
    );

    user = user.data;

    let pages = await axios.get(
      `${process.env.NEXT_PUBLIC_API_URL}/medicalRecord/user/pages/${userId}`,
      {
        withCredentials: true,
        headers: { Authorization: `Bearer ${context.req.cookies.token}` },
      }
    );

    pages = pages.data;

    let meetings = await axios.get(
      `${process.env.NEXT_PUBLIC_API_URL}/meeting/medicalRecord/${userId}/${auth?.id}`,
      {
        withCredentials: true,
        headers: { Authorization: `Bearer ${context.req.cookies.token}` },
      }
    );

    meetings = meetings.data;

    return {
      props: {
        auth,
        medicalRecords,
        user,
        pages,
        meetings,
      },
    };
  },
  { protected: true, roles: ['doctor'] }
);
