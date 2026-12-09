import React, { ReactNode } from "react";
import { PiCheckBold, PiCrownSimpleFill } from "react-icons/pi";
import { TubeDivider } from "./tube";
import { PlanResponseDto } from "./dto/plan.dto";
import { pesos } from "@/lib/formatCurrency";

const PREMIUM_ID = 3;

const PlanCard: React.FC<{ plan: PlanResponseDto; children?: ReactNode }> = ({
  plan,
  children,
}) => {
  const premium = plan.id === PREMIUM_ID;

  return (
    <article
      className={`bg-white w-full max-w-xs flex flex-col rounded-leaf overflow-hidden border border-line ${
        premium ? "gold-glow" : ""
      }`}
    >
      <div className="p-6 grow flex flex-col">
        <h3 className="heading text-2xl text-center flex items-center justify-center gap-2">
          {premium && <PiCrownSimpleFill className="text-gold" aria-hidden />}
          {plan.name}
        </h3>
        <TubeDivider />
        <ul className="flex flex-col gap-3 grow">
          {plan.benefits.map((benefit) => (
            <li key={benefit.id} className="flex items-start gap-3">
              <PiCheckBold className="text-brand-500 mt-1 shrink-0" aria-hidden />
              {benefit.name}
            </li>
          ))}
        </ul>
        <div className="mt-6 flex justify-center">{children}</div>
      </div>
      <p className="panel-lit text-white text-center py-4">
        <span className="heading text-xl">{pesos.format(plan.price)}</span>
        <span className="text-brand-200"> / mes</span>
      </p>
    </article>
  );
};

export default PlanCard;
