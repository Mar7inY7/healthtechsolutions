import Layout from "@/components/layout";
import withAuth from "@/lib/withAuth";
import { Auth } from "../../../types";
import axios from "axios";
import { useEffect, useState } from "react";
import { useRouter } from "next/router";
import { fontBold } from "@/lib/fonts";
import Message from "@/components/message";
import Button from "@/components/button";
import { pesos } from "@/lib/formatCurrency";
import { Link } from "@mui/material";
import { DoctorResponseDto } from "@/components/dto/doctor.dto";

const isDemo = process.env.NEXT_PUBLIC_PAYMENT_MODE === "demo";

export default function PlanId(props: any) {
  const router = useRouter();
  const [mp, setMP] = useState<any>();
  const [success, setSuccess] = useState<boolean>(false);
  const [id, setId] = useState<any>();

  let redirectTimeout: any = null;

  useEffect(() => {
    const { id } = router.query;
    setId(id);

    if (isDemo) return;

    const initMP = async () => {
      const MP = await import("@mercadopago/sdk-react");
      setMP(MP);
      return MP;
    };

    initMP().then((res) => {
      res.initMercadoPago("TEST-42764678-3204-404e-8181-56af419d0dcc", { locale: 'es-AR' });
    });
  }, []);

  useEffect(() => {
    async function redirectToConfig() {
      // Una vez que el pago se efectuó
      if (success) {
        // Esperar 5 segundos para redirigir a config
        await new Promise((res) => redirectTimeout = setTimeout(() => res(1), 5000));
        router.push("/config");
      }
    };

    redirectToConfig();
    
    return () => { clearTimeout(redirectTimeout); redirectTimeout = null }

    // Si se efectuó el pago de forma exitosa
  }, [success])

  const acquirePlan = async () => {
    await axios.patch(
      `${process.env.NEXT_PUBLIC_API_URL}/doctor/${props.auth.id}`,
      { planId: id, userId: props.auth.id, planLastPayment: new Date() },
      {
        withCredentials: true,
        headers: { Authorization: `Bearer ${props.auth.token}` },
      }
    );

    setSuccess(true);
  };

  return (
    <Layout auth={props.auth}>
      <div className="p-10">
        <div className={`bg-white p-4 shadow-md rounded-md ${success ? 'pb-10' : ''}`}>
          <h2 className={`text-primary text-2xl mb-4 ${fontBold.className} ${success ? 'mb-10' : ''}`}>{props.doctor.planId?.toString() === id ? "Renovar" : "Adquirir"} plan de trabajo - {props.plan.name}</h2>
          {isDemo && !success ? (
            <div className="flex flex-col gap-4 items-start">
              <p className="bg-amber-100 text-amber-900 rounded-md px-4 py-3 text-sm">
                <b>Pago simulado.</b> Modo demostración: no se cobra dinero ni se piden datos de tarjeta.
              </p>
              <p className="text-xl">Total mensual: <b className="text-primary">{pesos.format(props.plan.price)}</b></p>
              <Button onClick={acquirePlan}>Simular pago aprobado</Button>
            </div>
          ) : mp?.CardPayment && !success ? (
            <mp.CardPayment
              initialization={{ amount: props.plan.price }}
              onSubmit={acquirePlan}
            />
          ) : !success ? null : <Message message={<p>Serás redirigido automáticamente a la <Link href={"/config"}>configuración</Link></p>} title="Plan adquirido con éxito" />}
        </div>
      </div>
    </Layout>
  );
}

export const getServerSideProps = withAuth(
  async (auth: Auth | null, context: any) => {

    if (!context.query.id) return {
      redirect: {
        destination: "/config",
        permanent: false,
      },
    };

    let d = await axios.get<DoctorResponseDto>(
      `${process.env.NEXT_PUBLIC_API_URL}/doctor/user/${auth?.id}`,
      {
        withCredentials: true,
        headers: { Authorization: `Bearer ${context.req.cookies.token}` },
      }
    );

    const doctor = d.data;

    let plan = await axios.get(`${process.env.NEXT_PUBLIC_API_URL}/plan/${context.query.id}`, {
      withCredentials: true,
      headers: { Authorization: `Bearer ${context.req.cookies.token}` },
    });

    plan = plan.data;

    return {
      props: {
        auth,
        doctor,
        plan,
      },
    };
  },
  { protected: true, roles: ['doctor'] }
);
