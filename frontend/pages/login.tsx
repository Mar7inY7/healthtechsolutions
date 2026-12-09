import Layout from "@/components/layout";
import { TubeDivider } from "@/components/tube";
import { useFormik } from "formik";
import Input from "@/components/input";
import Button from "@/components/button";
import Image from "next/image";
import AuthPanel from "@/components/authPanel";
import Link from "next/link";
import withAuth from "@/lib/withAuth";
import { Auth } from "../types";
import axios from "axios";
import * as Yup from 'yup';
import Alert from "@mui/material/Alert";
import Snackbar from "@mui/material/Snackbar";
import { useState } from "react";
import { useRouter } from "next/router";

export default function Login(props: any) {

    const router = useRouter();
    const [formError, setFormError] = useState(false);
    const [passwordHelp, setPasswordHelp] = useState(false);
    const loginForm = useFormik({
        initialValues: {
            email: '',
            password: '',
        },
        validationSchema: Yup.object({
            email: Yup.string().required('Debes ingresar tu e-mail').email('Debes ingresar un mail válido'),
            password: Yup.string().required('Debes ingresar tu contraseña'),

        }),
        onSubmit: async (values, { setSubmitting }) => {
            try {
                let loginReq = await axios.post(`${process.env.NEXT_PUBLIC_API_URL}/auth/login`, values, { withCredentials: true });
                loginReq = loginReq.data;
                router.push(`/`);
            }
            catch (error: any) {
                if ([404, 401].includes(error.response?.status)) {
                    loginForm.errors.email = "Las credenciales ingresadas no coinciden con ningún usuario";
                    loginForm.values.password = "";
                } else {
                    setFormError(true);
                };
            }
            finally {
                setSubmitting(false);
            }
        },
    });

    return (
        <Layout auth={props.auth} renderNavbar={false} renderSidebar={false}>
            <section className="h-screen flex bg-white">
                <div className="h-full grow flex flex-col items-center justify-center overflow-y-auto py-8">
                    <Image src="/logo.png" width={300} height={67} alt="HealthTech" priority unoptimized />
                    <div className="px-6 w-full sm:px-0 sm:w-[24rem]">
                        <h1 className="heading text-3xl mt-10 mb-1">Ingresá a tu cuenta</h1>
                        <p className="text-muted mb-8">Reservá turnos y atendete por videollamada.</p>
                        <Snackbar open={formError} anchorOrigin={{ vertical: "top", horizontal: "center" }} autoHideDuration={4000} onClose={() => { setFormError(false) }}>
                            <Alert elevation={6} variant="filled" severity="error">Se ha producido un error</Alert>
                        </Snackbar>
                        <form className="flex flex-col gap-y-5" onSubmit={loginForm.handleSubmit}>
                            <Input
                                type="email"
                                name="email"
                                onChange={loginForm.handleChange}
                                onBlur={loginForm.handleBlur}
                                value={loginForm.values.email}
                                label="E-Mail"
                                error={Boolean(loginForm.touched.email && loginForm.errors.email)}
                                helperText={loginForm.errors.email && loginForm.touched.email && loginForm.errors.email}
                            />
                            <Input
                                type="password"
                                name="password"
                                onChange={loginForm.handleChange}
                                onBlur={loginForm.handleBlur}
                                value={loginForm.values.password}
                                label="Contraseña"
                                error={Boolean(loginForm.touched.password && loginForm.errors.password)}
                                helperText={loginForm.errors.password && loginForm.touched.password && loginForm.errors.password}
                            />
                            <button
                                type="button"
                                className="self-end min-h-[40px] text-primary font-medium hover:underline"
                                onClick={() => setPasswordHelp(true)}
                            >
                                ¿Olvidaste tu contraseña?
                            </button>
                            {passwordHelp && (
                                <Alert severity="info">
                                    Contactá al administrador para restablecerla.
                                </Alert>
                            )}
                            <Button size="large" disabled={loginForm.isSubmitting} type="submit">
                                Ingresar
                            </Button>
                        </form>
                        <TubeDivider />
                        <p className="text-center">¿Todavía no tenés cuenta?
                            <Link className={`font-bold cursor-pointer text-primary  hover:underline mx-1`} href="/register">
                                Crear una cuenta
                            </Link>
                        </p>
                    </div>
                </div>

                <AuthPanel video={props.chosenVideo} className="w-5/12 lg:w-1/2 shrink-0" />
            </section>
        </Layout >
    );

};

export const getServerSideProps = withAuth(async (auth: Auth | null) => {

    if (auth) {
        return {
            redirect: {
                destination: '/',
                permanent: false
            }
        }
    }

    return {
        props: {
            auth,
            //Por el momento genera números del 1 al 4 porque en la carpeta public hay solo 4 videos
            chosenVideo: Math.floor(Math.random() * 4) + 1,
        },
    };

}, {protected:false})


