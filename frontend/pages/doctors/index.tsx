import withAuth from "@/lib/withAuth";
import { Auth } from "../../types";
import axios from "axios";
import Layout from "@/components/layout";
import {
  Fab,
  FormControl,
  FormControlLabel,
  FormLabel,
  IconButton,
  Pagination,
  Radio,
  RadioGroup,
  ToggleButton,
  ToggleButtonGroup,
  useTheme,
} from "@mui/material";
import Doctor from "@/components/doctor";
import Input from "@/components/input";
import Button from "@/components/button";
import Slider from "@/components/slider";
import Autocomplete from "@mui/material/Autocomplete";
import { useFormik } from "formik";
import { useRouter } from "next/router";
import React, { useState, useRef, RefObject } from "react";
import {
  FaArrowDownShortWide,
  FaArrowUpWideShort,
  FaUserDoctor,
} from "react-icons/fa6";
import { FaFilter } from "react-icons/fa";
import { IoStar } from "react-icons/io5";
import { IoMdTime, IoMdSearch } from "react-icons/io";
import { IoIosCloseCircleOutline } from "react-icons/io";

export default function Doctors(props: any) {
  const [openedFilters, setOpenedFilters] = useState(false);

  const router = useRouter();
  const ref: RefObject<any> = useRef(null);

  const onPageChange = async (ev: React.ChangeEvent<unknown>, page: number) => {
    const queryWPage = new URLSearchParams({
      ...router.query,
      page: page.toString(),
    }).toString();
    await router.push(`${router.pathname}?${queryWPage}`);
    ref.current.scrollIntoView({ behavior: "smooth" });
  };

  return (
    <Layout auth={props.auth}>
      <section className="px-4 md:px-8 pb-10 pt-4 md:pt-0 flex flex-col xl:flex-row gap-6 max-w-7xl w-full mx-auto items-start">
        <Filters
          setOpenedFilters={setOpenedFilters}
          openedFilters={openedFilters}
          healthInsurances={props.healthInsurances}
          specialities={props.specialities}
        />
        <div className="w-full min-w-0 grow flex flex-col items-center gap-4 relative">
          <h1 className="heading text-3xl self-start mb-1">Profesionales</h1>
          <p className="absolute invisible top-[-4rem]" ref={ref}>
            q
          </p>
          {props.doctors.items?.length === 0 ? (
            <h2 className="text-lg text-muted self-start card rounded-lg p-6 w-full">
              No encontramos profesionales con esos filtros. Probá quitando alguno.
            </h2>
          ) : (
            props.doctors.items?.map((doctor: any) => (
              <Doctor
                key={doctor.id}
                fullName={`${doctor.user.name} ${doctor.user.surname}`}
                specialities={doctor.specialities}
                description={doctor.description}
                rate={Number(doctor.avgRate)}
                count={Number(doctor.count)}
                id={doctor.id}
                photo={doctor.user.image}
                seniority={doctor.seniority}
                experience={doctor.employmentDate}
                planId={doctor.planId}
              />
            ))
          )}
          {props.doctors.items?.length > 0 && (
            <div className="pt-4 w-full flex justify-center">
              <Pagination
                page={Number(props.doctors.currentPage)}
                color="primary"
                count={props.doctors.totalPages}
                onChange={onPageChange}
                shape="rounded"
              />
            </div>
          )}
        </div>
        <Fab
          onClick={() => setOpenedFilters(true)}
          variant="extended"
          color="primary"
          className="fixed z-[9] bottom-5 right-5 xl:hidden"
        >
          <FaFilter className="mr-2" />
          Filtros
        </Fab>
      </section>
    </Layout>
  );
}

interface FiltersProps {
  specialities: any;
  healthInsurances: any;
  openedFilters: boolean;
  setOpenedFilters: any;
}

const Filters: React.FC<FiltersProps> = (props) => {
  const theme = useTheme();
  const router = useRouter();

  const filtersForm = useFormik({
    initialValues: {
      name: "",
      specialityId: "",
      healthInsuranceId: "",
      avgRate: "",
      seniority: "",
      orderByField: "none",
    },
    onSubmit: async (values, { setSubmitting }) => {
      const valuesCpy = { ...values, orderBy: "" };
      valuesCpy.orderBy =
        values.orderByField === "none"
          ? ""
          : `${values.orderByField}_${orderDirection}`;
      router.push(
        `${router.pathname}?${new URLSearchParams(valuesCpy).toString()}`
      );
      props.setOpenedFilters(false);
      setSubmitting(false);
    },
  });

  const [orderDirection, setOrderDirection] = useState("asc");
  const handleOrderChange = (
    event: React.MouseEvent<HTMLElement>,
    nextOrderDirection: string
  ) => {
    if (nextOrderDirection !== null) {
      setOrderDirection(nextOrderDirection);
    }
  };

  return (
    <div
      className={`bg-white transition-[right] duration-300 ease-out top-0 ${
        props.openedFilters ? "right-0" : "-right-full"
      } z-20 fixed h-full w-full sm:w-96 overflow-y-auto shadow-lg border-line p-5 xl:sticky xl:top-20 xl:right-auto xl:z-0 xl:h-auto xl:w-72 xl:shrink-0 xl:rounded-lg xl:border xl:shadow-none`}
    >
      <span className="flex items-center justify-between mb-4">
        <h2 className="heading text-xl">Filtros</h2>
        <IconButton
          onClick={() => props.setOpenedFilters(false)}
          className="xl:hidden"
          aria-label="Cerrar filtros"
        >
          <IoIosCloseCircleOutline size="28" />
        </IconButton>
      </span>
      <div className="w-full">
        <form
          onSubmit={filtersForm.handleSubmit}
          className="flex flex-col gap-6"
        >
          <Input
            name="name"
            onChange={filtersForm.handleChange}
            startadornment={<FaUserDoctor color={theme.palette.primary.main} />}
            fullWidth
            label="Nombre"
          />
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
          <Autocomplete
            onChange={(event, newValue: any) => {
              filtersForm.setFieldValue(
                "healthInsuranceId",
                newValue ? newValue.id : ""
              );
            }}
            disablePortal
            noOptionsText="Obra Social no encontrada"
            options={props.healthInsurances.map((hi: any) => ({
              id: hi.id,
              label: hi.name,
            }))}
            renderInput={(params: any) => (
              <Input
                onChange={filtersForm.handleChange}
                name="healthInsuranceId"
                {...params}
                label="Obra Social"
              />
            )}
          />
          <Slider
            name="avgRate"
            onChange={filtersForm.handleChange}
            icon={<IoStar />}
            label="Puntuación mayor que"
            marks={[
              { value: 0, label: "0" },
              { value: 2.4, label: "2.4" },
              { value: 4.8, label: "4.8" },
            ]}
            defaultValue={0}
            step={0.1}
            max={4.8}
            aria-label="Default"
            valueLabelDisplay="auto"
          />
          <Slider
            name="seniority"
            onChange={filtersForm.handleChange}
            icon={<IoMdTime />}
            label="Experiencia mayor que"
            marks={[
              { value: 0, label: "0" },
              { value: 15, label: "15" },
              { value: 30, label: "30" },
            ]}
            defaultValue={0}
            max={30}
            aria-label="Default"
            valueLabelDisplay="auto"
          />
          <div className="flex justify-between items-center">
            <FormControl>
              <FormLabel id="demo-radio-buttons-group-label">
                Ordenar por
              </FormLabel>
              <RadioGroup
                defaultValue="none"
                onChange={filtersForm.handleChange}
                aria-labelledby="radio order"
                name="orderByField"
              >
                <FormControlLabel
                  value="none"
                  control={<Radio size="small" />}
                  label="Ninguno"
                />
                <FormControlLabel
                  value="name"
                  control={<Radio size="small" />}
                  label="Nombre"
                />
                <FormControlLabel
                  value="rate"
                  control={<Radio size="small" />}
                  label="Puntuación"
                />
                <FormControlLabel
                  value="seniority"
                  control={<Radio size="small" />}
                  label="Años de Experiencia"
                />
              </RadioGroup>
            </FormControl>
            <ToggleButtonGroup
              sx={{
                ".MuiButtonBase-root.MuiToggleButton-root.Mui-selected": {
                  background: theme.palette.primary.light,
                },
              }}
              orientation="vertical"
              value={orderDirection}
              onChange={handleOrderChange}
              exclusive
            >
              <ToggleButton value="asc" aria-label="asc">
                <FaArrowUpWideShort />
              </ToggleButton>
              <ToggleButton value="desc" aria-label="desc">
                <FaArrowDownShortWide />
              </ToggleButton>
            </ToggleButtonGroup>
          </div>
          <Button
            className="xl:mt-0"
            type="submit"
            size="large"
            startIcon={<IoMdSearch />}
          >
            Buscar
          </Button>
        </form>
      </div>
    </div>
  );
};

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

    query['page'] = query['page'] ?? 1;

    try {
      let doctors = await axios.get(
        `${process.env.NEXT_PUBLIC_API_URL}/doctor?${new URLSearchParams(
          query
        ).toString()}`,
        {
          withCredentials: true,
          headers: { Authorization: `Bearer ${context.req.cookies.token}` },
        }
      );

      doctors = doctors.data;

      let healthInsurances = await axios.get(
        `${process.env.NEXT_PUBLIC_API_URL}/healthInsurance`,
        {
          withCredentials: true,
          headers: { Authorization: `Bearer ${context.req.cookies.token}` },
        }
      );

      healthInsurances = healthInsurances.data;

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
          doctors,
          auth,
          specialities,
          healthInsurances,
        },
      };
    } catch {
      return {
        props: {
          doctors: { items: [] },
          auth,
        },
      };
    }
  },
  { protected: true, roles: ['user', 'admin'] }
);
