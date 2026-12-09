import React from "react";
import { Auth } from "../types";
import withAuth from "@/lib/withAuth";
import Layout from "@/components/layout";
import { PiCaretDownBold } from "react-icons/pi";
import faq from '../public/faq.json';

export default function Faq(props: any) {
    const type = props.auth.role === 'doctor' ? 'doctor' : 'user';

    return (
        <Layout auth={props.auth}>
            <section className="px-4 md:px-8 pb-10 pt-4 md:pt-0 max-w-4xl w-full mx-auto">
                <h1 className="heading text-3xl mb-6">Preguntas frecuentes</h1>
                <div className="flex flex-col gap-3">
                    {[...faq.both, ...faq[type]].map(q => (
                        <details key={q.id} className="group card rounded-leaf-sm open:shadow-md transition-shadow">
                            <summary className="flex items-center justify-between gap-4 min-h-[60px] px-5 py-3 cursor-pointer list-none font-semibold [&::-webkit-details-marker]:hidden">
                                {q.question}
                                <PiCaretDownBold aria-hidden className="text-primary shrink-0 transition-transform group-open:rotate-180" />
                            </summary>
                            <p className="px-5 pb-5 text-muted max-w-[70ch]">{q.answer}</p>
                        </details>
                    ))}
                </div>
            </section>
        </Layout>
    );
}

export const getServerSideProps = withAuth(
    async (auth: Auth | null, context: any) => {

        return {
            props: {
                auth,
            },
        };
    },
    { protected: true, roles: ['user', 'doctor', 'admin'] }
);
