import SpecialityChip from "@/components/specialityChip";
import React, { useEffect, useState } from "react";
import Layout from "@/components/layout";
import { PiFileTextDuotone } from "react-icons/pi";
import withAuth from "@/lib/withAuth";
import { Auth } from "../../types";

import { fontBold } from "@/lib/fonts";
import axios from "axios";
import { MedicalRecordResponse } from "@/components/dto/medical-record.dto";
import moment from "moment";
import "moment/locale/es";
import { Box, Chip, Fade, Modal } from "@mui/material";
import Button from "@/components/button";
import { MeetingResponseDto } from "@/components/dto/meeting.dto";
import { UserResponseDto } from "@/components/dto/user.dto";
import Avatar from "@/components/avatar";
import Paginator from "@/components/paginator";

interface MedicalRecordI {
  medicalRecords: MedicalRecordResponse[];
  user: UserResponseDto;
  pages: number;
  meetings: MeetingResponseDto[];
  auth: Auth;
}

export default function MedicalRecord(props: MedicalRecordI) {
  const [modal, setModal] = useState<boolean>(false);
  const [filesU, setFilesU] = useState<any[]>([]);

  useEffect(() => {
    moment.locale("es");
  }, []);

  return (
    <Layout auth={props.auth}>
      <section className="px-4 md:px-8 pb-10 pt-4 md:pt-0 max-w-5xl w-full mx-auto">
        <div className="flex flex-wrap items-end justify-between gap-4 mb-6">
          <div>
            <h1 className="heading text-3xl">Historia clínica</h1>
            <p className="text-muted">
              {props.user.name} {props.user.surname}
            </p>
          </div>
          <Paginator pages={props.pages} route="/medical-record" />
        </div>
        {props.medicalRecords.length === 0 ? (
          <p className="card rounded-lg p-6 text-muted">
            Todavía no hay registros. Van a aparecer después de tus consultas.
          </p>
        ) : (
          <ol className="relative pl-9 sm:pl-12">
            <span
              aria-hidden
              className="absolute left-[11px] sm:left-[15px] top-3 bottom-6 w-[3px] rounded-full bg-brand-200"
            />
            {props.medicalRecords.map((row, idx) => (
              <li key={idx} className="relative pb-5">
                <span
                  aria-hidden
                  className="absolute -left-9 sm:-left-12 top-5 size-6 sm:size-8 rounded-full bg-canvas border-[3px] border-brand-500 grid place-items-center"
                >
                  <span className="size-2 rounded-full bg-brand-500" />
                </span>
                <article className="card rounded-leaf p-5 sm:p-6">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <p className="text-sm text-muted">
                        {moment(row.meeting.startDatetime).locale("es").format("D [de] MMMM [de] YYYY, HH:mm [hs]")}
                      </p>
                      <h2 className="heading text-xl mt-1">{row.detail}</h2>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {row.meeting.doctor.specialities.map((s: any) => (
                <SpecialityChip key={s.id} id={s.id} name={s.name} />
              ))}
                    </div>
                  </div>
                  {row.observations && <p className="mt-3 max-w-[70ch]">{row.observations}</p>}
                  <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
                    <Avatar
                      size={36}
                      name={row.meeting.doctor.user.name}
                      surname={row.meeting.doctor.user.surname}
                      photo={row.meeting.doctor.user.image || undefined}
                      labelProps={{ className: "text-muted" }}
                    />
                    {row.files.length > 0 && (
                      <Button
                        size="small"
                        variant="outlined"
                        startIcon={<PiFileTextDuotone />}
                        onClick={() => {
                          setFilesU(row.files);
                          setModal(true);
                        }}
                      >
                        Ver archivos ({row.files.length})
                      </Button>
                    )}
                  </div>
                </article>
              </li>
            ))}
          </ol>
        )}
        <Modal
          open={modal}
          onClose={() => {
            setModal(false);
          }}
        >
          <Fade in={modal}>
            <Box
              className="w-10/12 sm:w-8/12 md:w-6/12 lg:w-4/12"
              sx={{
                position: "absolute" as "absolute",
                top: "50%",
                left: "50%",
                transform: "translate(-50%, -50%)",
                bgcolor: "background.paper",
                boxShadow: 24,
                p: 4,
                borderRadius: "26px 8px 26px 8px",
              }}
            >
              <div className="flex flex-col gap-2">
                <h2
                  className={`${fontBold.className} text-primary text-xl mb-2`}
                >
                  Archivos
                </h2>
                <div>
                  <div className="flex flex-col gap-3">
                    {filesU.map((f) => {
                      return (
                        <a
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
                    })}
                  </div>
                </div>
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
    const { page } = context.query;
    const userId = auth?.id;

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
  { protected: true, roles: ['user', 'admin'] }
);
