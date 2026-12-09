import Layout from "@/components/layout";
import withAuth from "@/lib/withAuth";
import PlanCard from "@/components/planCard";
import { Auth } from "../../../types";
import axios from "axios";
import { PlanResponseDto } from "@/components/dto/plan.dto";
import { Chip } from "@mui/material";
import Button from "@/components/button";
import { useRouter } from "next/router";
import { DoctorResponseDto } from "@/components/dto/doctor.dto";
import moment from "moment";

export default function Plan(props: any) {

    const router = useRouter();

    const planExpiration = () => {
        if (!(props.auth.role === "doctor") || !props.doctor.plan) return;
        const lastPayment = moment(props.doctor.planLastPayment);
        const planExpiration = lastPayment.add(1, 'months');
    
        const diff = moment().diff(planExpiration, 'days');
    
        // Si luego de un mes del último pago, pasaron más de N días, entonces el plan expirará cuando N = 5, o sea, pasaron 5 días luego
        // de que haya pasado un mes del último pago
        if (diff >= 0) return planExpiration.add(5, 'days');
    
      };

    return (
        <Layout auth={props.auth}>
            <section className="px-4 md:px-8 pb-10 pt-4 md:pt-0 max-w-6xl w-full mx-auto">
                <h1 className="heading text-3xl mb-1">Planes de trabajo</h1>
                <p className="text-muted mb-8">Elegí cómo querés trabajar en la plataforma.</p>
                <div className="flex flex-wrap gap-6">
                    {props.plans.map((p: PlanResponseDto) => (
                        <PlanCard key={p.id} plan={p}>
                            {p.id === props.doctor.plan?.id && !planExpiration() ? (
                                <Chip color="primary" label="Plan actual" />
                            ) : (
                                <Button onClick={() => router.push("/config/plan/" + p.id)}>
                                    {p.id === props.doctor.plan?.id ? "Renovar plan" : "Elegir plan"}
                                </Button>
                            )}
                        </PlanCard>
                    ))}
                </div>
            </section>
        </Layout>
    );
}

export const getServerSideProps = withAuth(
    async (auth: Auth | null, context: any) => {

        let doctor = await axios.get<DoctorResponseDto>(
            `${process.env.NEXT_PUBLIC_API_URL}/doctor/user/${auth?.id}`,
            {
                withCredentials: true,
                headers: { Authorization: `Bearer ${context.req.cookies.token}` },
            }
        );

        let plans = await axios.get(`${process.env.NEXT_PUBLIC_API_URL}/plan`, {
            withCredentials: true,
            headers: { Authorization: `Bearer ${auth?.token}` },
        });

        plans = plans.data;

        return {
            props: {
                doctor: doctor.data,
                auth,
                plans,
            },
        };
    },
    { protected: true, roles: ['doctor'] }
);
