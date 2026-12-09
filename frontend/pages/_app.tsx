import '@/styles/globals.css';
import '@/styles/videocall.css';
import type { AppProps } from 'next/app'
import Head from 'next/head';
import { ThemeProvider } from '@mui/material';
import theme from '@/lib/theme';
import { font } from '@/lib/fonts';
import NextNProgress from 'nextjs-progressbar';
import { LocalizationProvider } from '@mui/x-date-pickers';
import { AdapterDayjs } from '@mui/x-date-pickers/AdapterDayjs'
import 'dayjs/locale/es';

const titles: Record<string, string> = {
  "/": "Inicio",
  "/login": "Ingresar",
  "/register": "Crear cuenta",
  "/register_doctor": "Registro profesional",
  "/doctors": "Profesionales",
  "/doctors/[id]": "Solicitar turno",
  "/demo-checkout": "Pago",
  "/meetings": "Mis reuniones",
  "/meetings/[id]": "Reunión",
  "/meetings/[id]/videocall": "Videollamada",
  "/meetings/medical-record/[userId]": "Historia clínica",
  "/medical-record": "Mi historia clínica",
  "/profile": "Perfil",
  "/config": "Configuración",
  "/config/plan": "Planes",
  "/config/plan/[id]": "Adquirir plan",
  "/analytics": "Análisis",
  "/faq": "Preguntas frecuentes",
};

const getTitle = (pathname: string) => {
  const title = pathname.startsWith("/admin") ? "Administración" : titles[pathname];
  return title ? `${title} | HealthTech` : "HealthTech";
};

export default function App({ Component, pageProps, router }: AppProps) {
  return (
    <LocalizationProvider dateAdapter={AdapterDayjs} adapterLocale="es">
      <ThemeProvider theme={theme}>
        <Head>
          <title>{getTitle(router.pathname)}</title>
          <meta name="viewport" content="width=device-width, initial-scale=1" />
        </Head>
        <style jsx global>{`
          body {
            font-family: ${font.style.fontFamily};
          }
        `}</style>
        <NextNProgress options={{ showSpinner: false }} color="#27ae68" height={3} />
        <Component {...pageProps} />
      </ThemeProvider>
    </LocalizationProvider>
  );
}
