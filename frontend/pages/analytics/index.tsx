import React, { useEffect, useRef, useState } from "react";
import Layout from "@/components/layout";
import withAuth from "@/lib/withAuth";
import { Auth } from "../../types";
import Tabs from "@mui/material/Tabs";
import Tab from "@mui/material/Tab";
import { HiDocumentReport } from "react-icons/hi";
import { TfiStatsUp } from "react-icons/tfi";
import {
  Autocomplete,
  Box,
  Checkbox,
  Fade,
  Link,
  Modal,
  Typography,
  useTheme,
} from "@mui/material";
import { fontBold } from "@/lib/fonts";
import Input from "@/components/input";
import Chart from "chart.js/auto";
import { PRIMARY_COLOR } from "@/constants";
import { pesos } from "@/lib/formatCurrency";
import Table from "@mui/material/Table";
import TableBody from "@mui/material/TableBody";
import TableCell from "@mui/material/TableCell";
import TableContainer from "@mui/material/TableContainer";
import TableHead from "@mui/material/TableHead";
import TableRow from "@mui/material/TableRow";
import Paper from "@mui/material/Paper";
import axios from "axios";
import DatePicker from "@/components/dateInput";
import Button from "@/components/button";
import dayjs, { Dayjs } from "dayjs";
import "dayjs/locale/es";

interface AnalyticsProps {
  auth: Auth;
}

interface Report {
  id: string;
  name: string;
  description: string;
  path: string;
  input_needed: boolean;
  roles: ("doctor" | "admin")[];
}

export default function Analytics(props: AnalyticsProps) {
  const [tab, setTab] = useState<number>(0);

  dayjs.locale("es");

  return (
    <Layout auth={props.auth}>
      <section className="px-4 md:px-8 pb-10 pt-4 md:pt-0 max-w-7xl w-full mx-auto">
        <div className="w-full card rounded-leaf overflow-hidden flex flex-col">
          <Tabs
            sx={{
              borderBottom: "1px solid #dfe7e2",
              px: 2,
              ".MuiTab-root": { minHeight: 64, textTransform: "none", fontSize: "1rem", fontWeight: 600 },
              ".MuiTabs-indicator": { height: 3, borderRadius: "3px 3px 0 0" },
            }}
            value={tab}
            onChange={(e, newValue) => setTab(newValue)}
            variant="scrollable"
            scrollButtons={false}
            aria-label="scrollable prevent tabs example"
          >
            <Tab
              icon={<HiDocumentReport size={25} />}
              iconPosition="start"
              label="Reportes"
            />
            {props.auth.role === "admin" && (
              <Tab
                icon={<TfiStatsUp size={25} />}
                iconPosition="start"
                label="Estadísticas"
              />
            )}
          </Tabs>
          <div className="p-4 md:p-8">
            {tab === 0 ? <Reports {...props} /> : <Statistics {...props} />}
          </div>
        </div>
      </section>
    </Layout>
  );
}

const Reports = (props: AnalyticsProps) => {
  const [selectedReport, setSelectedReport] = useState<Report | null>(null);

  // IMPORTANTE:
  // SI input_needed es 'true' abrirá un modal donde hay que hacer las operaciones para imprimir el reporte. Si es 'false', abre una pestaña al path directamente.
  const reports: Report[] = [
    {
      id: "meeting",
      name: "Reporte de reuniones por obra social",
      description:
        "Este reporte muestra las reuniones que tuvo un médico/varios médicos para un determinado período y obra social",
      path: "reports/meeting",
      input_needed: true,
      roles: ["doctor", "admin"],
    },
    {
      id: "billing",
      name: "Reporte de pagos a médicos",
      description:
        "Este reporte muestra los pagos que se le realizaron a los profesionales médicos para todos los períodos disponibles con su respectivo monto",
      path: "reports/billing",
      input_needed: true,
      roles: ["admin"],
    },
  ];

  const theme = useTheme();

  // RENDERIZAR LOS REPORTES CUYA PROPIEDAD input_needed SEA 'true', ES DECIR, LOS QUE NO SE VAYAN A ABRIR EN UNA PESTAÑA, SINO EN UN MODAL.
  const renderReport = () => {
    if (!selectedReport) return;

    // AGREGAR UN COMPONENTE POR CADA REPORTE QUE SE NECESITE (NO OLVIDAR ESPECIFICAR)
    const reportsElements = {
      billing: <BillingReport report={null} props={props} />,
      meeting: <MeetingReport report={null} props={props} />,
    };

    return React.cloneElement(
      reportsElements[selectedReport.id as keyof typeof reportsElements],
      { report: selectedReport }
    );
  };

  return (
    <>
      <TableContainer className="h-full" component={Paper}>
        <Table aria-label="reports table">
          <TableHead className="sticky top-0">
            <TableRow>
              <TableCell
                align="center"
              >
                Nombre
              </TableCell>
              <TableCell
                align="center"
              >
                Descripción
              </TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {reports
              .filter((row) => row.roles.includes(props.auth.role as any))
              .map((row, idx) => (
                <TableRow
                  key={idx}
                  sx={{ "&:last-child td, &:last-child th": { border: 0 } }}
                >
                  <TableCell
                    className="text-sm whitespace-nowrap"
                    align="center"
                   
                  >
                    <div className="flex items-center gap-1">
                      <HiDocumentReport color={theme.palette.primary.main} size={15} />
                      {row.input_needed ? (
                        <Link
                          className="cursor-pointer"
                          onClick={() => setSelectedReport(row)}
                        >
                          {row.name}
                        </Link>
                      ) : (
                        <Link
                          className="cursor-pointer"
                          href={`${process.env.NEXT_PUBLIC_API_URL}/${row.path}`}
                          target="_blank"
                        >
                          {row.name}
                        </Link>
                      )}
                    </div>
                  </TableCell>
                  <TableCell
                    className="text-sm"
                    align="center"
                   
                  >
                    {row.description}
                  </TableCell>
                </TableRow>
              ))}
          </TableBody>
        </Table>
      </TableContainer>
      <Modal
        open={Boolean(selectedReport)}
        onClose={() => setSelectedReport(null)}
        aria-labelledby="report-title"
        aria-describedby="report-description"
      >
        <Fade in={Boolean(selectedReport)}>
          <Box
            className="w-11/12 sm:w-auto"
            sx={{
              position: "absolute" as "absolute",
              top: "50%",
              left: "50%",
              transform: "translate(-50%, -50%)",
              bgcolor: "background.paper",
              boxShadow: 24,
              p: 4,
              outline: "none",
            }}
          >
            <Typography
              id="modal-title"
              variant="h6"
              component="h2"
              className={`text-center text-primary text-lg ${fontBold.className} mb-5`}
            >
              {selectedReport?.name}
            </Typography>
            {renderReport()}
          </Box>
        </Fade>
      </Modal>
    </>
  );
};

// Una sola serie por grafico: un solo color, sin leyenda (la nombra el titulo)
const StatChart: React.FC<{
  title: string;
  type: "bar" | "line";
  data: { x: string | number; y: number }[];
  horizontal?: boolean;
  currency?: boolean;
  className?: string;
}> = ({ title, type, data, horizontal, currency, className }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const format = (value: number) =>
      currency ? pesos.format(value) : value.toLocaleString("es-AR");
    const valueAxis = {
      beginAtZero: true,
      border: { display: false },
      grid: { color: "#e5e7eb" },
      ticks: {
        color: "#52525b",
        maxTicksLimit: 6,
        ...(currency
          ? {
              callback: (value: any) =>
                `$ ${Number(value).toLocaleString("es-AR")}`,
            }
          : { precision: 0 }),
      },
    };
    const categoryAxis = {
      grid: { display: false },
      ticks: { color: "#52525b", autoSkip: false },
    };

    const chart = new Chart(canvasRef.current!, {
      type,
      data: {
        labels: data.map((row) => String(row.x)),
        datasets: [
          {
            data: data.map((row) => row.y),
            backgroundColor: PRIMARY_COLOR,
            borderColor: PRIMARY_COLOR,
            borderWidth: type === "line" ? 2 : 0,
            borderRadius: 4,
            maxBarThickness: 28,
            pointRadius: 4,
            pointHoverRadius: 6,
          } as any,
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        indexAxis: horizontal ? "y" : "x",
        interaction: {
          mode: "index",
          axis: horizontal ? "y" : "x",
          intersect: false,
        },
        plugins: {
          legend: { display: false },
          tooltip: {
            displayColors: false,
            callbacks: {
              label: (item) =>
                format(horizontal ? item.parsed.x! : item.parsed.y!),
            },
          },
        },
        scales: horizontal
          ? { x: valueAxis, y: categoryAxis }
          : { x: categoryAxis, y: valueAxis },
      },
    });

    return () => chart.destroy();
  }, [data, type, horizontal, currency]);

  return (
    <div className={`border rounded-md p-4 min-w-0 ${className ?? ""}`}>
      <h2 className={`text-secondary text-lg mb-4 ${fontBold.className}`}>
        {title}
      </h2>
      <div
        className="relative w-full"
        style={{ height: horizontal ? Math.max(260, data.length * 34) : 260 }}
      >
        <canvas ref={canvasRef} role="img" aria-label={title} />
      </div>
      <details className="mt-3 text-sm text-zinc-700">
        <summary className="cursor-pointer">Ver datos</summary>
        <table className="mt-2 w-full">
          <tbody>
            {data.map((row) => (
              <tr key={row.x} className="border-t">
                <td className="py-1">{row.x}</td>
                <td className="py-1 text-right">
                  {currency ? pesos.format(row.y) : row.y}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </div>
  );
};

const Statistics = (props: AnalyticsProps) => {
  const [charts, setCharts] = useState<any[]>();

  useEffect(() => {
    axios
      .get(`${process.env.NEXT_PUBLIC_API_URL}/meeting/charts`, {
        withCredentials: true,
        headers: { Authorization: `Bearer ${props.auth.token}` },
      })
      .then(({ data }) => setCharts(data));
  }, []);

  if (!charts) return null;

  const [specialities, meetings, money] = charts;

  return (
    <div className="p-4 md:p-0 grid grid-cols-1 xl:grid-cols-2 gap-6">
      <StatChart title="Reuniones por año" type="bar" data={meetings} />
      <StatChart title="Facturación por año" type="line" data={money} currency />
      <StatChart
        title="Especialidades con más reuniones"
        type="bar"
        data={specialities}
        horizontal
        className="xl:col-span-2"
      />
    </div>
  );
};

const MeetingReport: React.FC<{
  report: Report | null;
  props: AnalyticsProps;
}> = ({ report, props }) => {
  const [doctors, setDoctors] = useState<any>([]);
  const [healthInsurances, setHealthInsurances] = useState<any>([]);
  const [date, setDate] = useState<Dayjs>(dayjs());
  const [healthInsurance, setHealthInsurance] = useState<any>(null);
  const [doctor, setDoctor] = useState<any>(null);
  const [complete, setComplete] = useState<boolean>(false);

  useEffect(() => {
    async function fetchData() {
      let drs = await axios.get(`${process.env.NEXT_PUBLIC_API_URL}/doctor/`, {
        withCredentials: true,
        headers: { Authorization: `Bearer ${props.auth.token}` },
      });
      drs = await drs.data.items;
      setDoctors(drs);

      let hI = await axios.get(
        `${process.env.NEXT_PUBLIC_API_URL}/healthInsurance`,
        {
          withCredentials: true,
          headers: { Authorization: `Bearer ${props.auth.token}` },
        }
      );

      hI = await hI.data;
      setHealthInsurances(hI);
    }

    fetchData();
  }, []);

  const getReportPath = () => {
    let path = `${process.env.NEXT_PUBLIC_API_URL}/${report?.path}`;

    if (complete) return path;

    path += `?month=${date.month() + 1}&year=${date.year()}${
      doctor ? `&userId=${doctor.id}` : ""
    }${healthInsurance ? `&hi=${healthInsurance.id}` : ""}`;

    return path;
  };

  return (
    <>
      <div className="flex flex-col gap-5">
        {props.auth.role === "admin" && (
          <Autocomplete
            disabled={complete}
            className={"w-full"}
            onChange={(event, newValue: any) => {
              setDoctor(newValue);
            }}
            disablePortal
            noOptionsText="Médico no encontrado"
            options={doctors.map((dr: any) => ({
              id: dr.user.id,
              label: `${dr.user.name} ${dr.user.surname}`,
            }))}
            renderInput={(params: any) => (
              <Input {...params} label="Médico" variant="outlined" />
            )}
          />
        )}
        <DatePicker
          disabled={complete}
          label="Fecha de pago"
          views={["month", "year"]}
          value={date}
          onChange={(date: Dayjs) => {
            setDate(date);
          }}
        />
        <Autocomplete
          disabled={complete}
          className={"w-full"}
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
            <Input {...params} label="Obra social" variant="outlined" />
          )}
        />
        <div className="flex items-center mt-2">
          <Checkbox
            className="p-0 mr-1"
            onChange={(e) => setComplete(e.target.checked)}
          />
          <p className="text-sm">Generar reporte completo</p>
        </div>
        <a className="self-end mt-4" href={getReportPath()} target="_blank">
          <Button>Generar</Button>
        </a>
      </div>
    </>
  );
};

const BillingReport: React.FC<{
  report: Report | null;
  props: AnalyticsProps;
}> = ({ report, props }) => {
  const [date, setDate] = useState<Dayjs>(dayjs());
  const [complete, setComplete] = useState<boolean>(false);

  return (
    <div className="flex flex-col">
      <DatePicker
        disabled={complete}
        label="Fecha de pago"
        views={["month", "year"]}
        value={date}
        onChange={(date: Dayjs) => {
          setDate(date);
        }}
      />
      <div className="flex items-center mt-2">
        <Checkbox
          className="p-0 mr-1"
          onChange={(e) => setComplete(e.target.checked)}
        />
        <p className="text-sm">Generar reporte completo</p>
      </div>
      <a
        className="self-end mt-4"
        href={`${process.env.NEXT_PUBLIC_API_URL}/${report?.path}${
          !complete ? `?month=${date.month() + 1}&year=${date.year()}` : ""
        }`}
        target="_blank"
      >
        <Button>Generar</Button>
      </a>
    </div>
  );
};

export const getServerSideProps = withAuth(
  async (auth: Auth | null, context: any) => {
    return {
      props: {
        auth,
      },
    };
  },
  { protected: true, roles: ["doctor", "admin"] }
);
