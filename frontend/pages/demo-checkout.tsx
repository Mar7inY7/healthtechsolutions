import Layout from "@/components/layout";
import withAuth from "@/lib/withAuth";
import axios from "axios";
import moment from "moment";
import "moment/locale/es";
import { useRouter } from "next/router";
import { useState } from "react";
import { Alert } from "@mui/material";
import { FaCalendarDays, FaFlask, FaReceipt } from "react-icons/fa6";
import Button from "@/components/button";
import Message from "@/components/message";
import { fontBold } from "@/lib/fonts";
import { pesos } from "@/lib/formatCurrency";
import { Auth } from "../types";

interface DemoCheckoutProps {
  auth: Auth;
  token: string;
  detail: {
    title: string;
    doctorId: number;
    startDatetime: string;
    price: number;
  } | null;
}

/** Reemplaza al checkout de Mercado Pago cuando el backend usa PAYMENT_MODE=demo. */
export default function DemoCheckout({ auth, token, detail }: DemoCheckoutProps) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(false);

  const finish = (params: Record<string, string>) =>
    router.push(
      `/doctors/${detail!.doctorId}?${new URLSearchParams({
        preference_id: "demo",
        ...params,
      })}`
    );

  const approve = async () => {
    setLoading(true);
    setError(false);
    try {
      const { data } = await axios.post(
        `${process.env.NEXT_PUBLIC_API_URL}/meeting/demo-payment/approve`,
        { token },
        {
          withCredentials: true,
          headers: { Authorization: `Bearer ${auth.token}` },
        }
      );
      await finish({ status: "approved", payment_id: data.paymentId });
    } catch {
      setError(true);
      setLoading(false);
    }
  };

  if (!detail) {
    return (
      <Layout auth={auth}>
        <Message
          title="El pago ya no es válido"
          message="Volvé a elegir el turno para generar uno nuevo"
          buttonText="Ver profesionales"
          error={true}
          handleClick={() => router.push("/doctors")}
        />
      </Layout>
    );
  }

  return (
    <Layout auth={auth}>
      <section className="p-4 md:p-10 flex justify-center">
        <div className="bg-white w-full max-w-lg rounded-md shadow-md overflow-hidden">
          <div className="bg-amber-100 text-amber-900 px-6 py-3 flex items-center gap-3">
            <FaFlask className="shrink-0" />
            <p className="text-sm">
              <b>Pago simulado.</b> Modo demostración: no se cobra dinero ni se
              piden datos de tarjeta.
            </p>
          </div>
          <div className="p-6 flex flex-col gap-5">
            <h2 className={`text-2xl text-secondary ${fontBold.className}`}>
              Resumen del pago
            </h2>
            <p className="flex items-start gap-3">
              <FaReceipt className="text-primary mt-1 shrink-0" />
              {detail.title}
            </p>
            <p className="flex items-center gap-3">
              <FaCalendarDays className="text-primary shrink-0" />
              {moment(detail.startDatetime).locale("es").format("LLLL")}
            </p>
            <div className="border-t pt-4 flex justify-between items-center">
              <span>Total</span>
              <span className={`text-2xl text-primary ${fontBold.className}`}>
                {pesos.format(detail.price)}
              </span>
            </div>
            {error && (
              <Alert severity="error">
                No se pudo procesar el pago, intentá nuevamente
              </Alert>
            )}
            <div className="flex flex-col sm:flex-row gap-3 justify-end">
              <Button
                variant="text"
                color="error"
                disabled={loading}
                onClick={() => finish({ status: "rejected" })}
              >
                Simular rechazo
              </Button>
              <Button disabled={loading} onClick={approve}>
                {loading ? "Procesando..." : "Simular pago aprobado"}
              </Button>
            </div>
          </div>
        </div>
      </section>
    </Layout>
  );
}

export const getServerSideProps = withAuth(
  async (auth: Auth | null, context: any) => {
    const token = context.query.token ?? "";

    try {
      const { data } = await axios.get(
        `${process.env.NEXT_PUBLIC_API_URL}/meeting/demo-payment/detail`,
        {
          params: { token },
          headers: { Authorization: `Bearer ${context.req.cookies.token}` },
        }
      );
      return { props: { auth, token, detail: data } };
    } catch {
      return { props: { auth, token, detail: null } };
    }
  },
  { protected: true, roles: ["user", "admin"] }
);
