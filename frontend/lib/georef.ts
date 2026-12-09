import axios from "axios";

// API publica de datos.gob.ar. Puede estar caida: nunca debe romper una pagina.
const georef = axios.create({
  baseURL: "https://apis.datos.gob.ar/georef/api",
  timeout: 6000,
});

/** Departamento y provincia de un usuario, o un objeto vacio si no responde. */
export const getDepartment = async (
  id: number
): Promise<{ department?: string; province?: string }> => {
  try {
    const { data } = await georef.get("/departamentos", { params: { id } });
    const [found] = data.departamentos;
    return { department: found?.nombre, province: found?.provincia?.nombre };
  } catch {
    return {};
  }
};

const toOption = ({ id, nombre }: any) => ({ id: parseInt(id), label: nombre });

export const getProvinces = async () =>
  (await georef.get("/provincias")).data.provincias.map(toOption);

export const getCities = async (provincia: number | string) =>
  (
    await georef.get("/departamentos", { params: { provincia, max: 135 } })
  ).data.departamentos.map(toOption);
