import React from "react";
import { PiFirstAidKitDuotone } from "react-icons/pi";
import { UserHealthInsuranceResponseDto } from "./dto/userHealthInsurance.dto";

interface HIProps {
  healthInsurances: UserHealthInsuranceResponseDto[];
  className?: string;
}

const HealthInsurance: React.FC<HIProps> = (props) => (
  <div className={`flex items-start gap-3 ${props.className ?? ""}`}>
    <PiFirstAidKitDuotone
      className="text-primary text-xl shrink-0 mt-0.5"
      aria-hidden
    />
    <div className="flex flex-col gap-0.5">
      {props.healthInsurances.length > 0
        ? props.healthInsurances.map((hi) => (
            <p key={hi.cod}>
              {hi.healthInsurance.name}{" "}
              <span className="text-muted text-sm">N.º {hi.cod}</span>
            </p>
          ))
        : "Sin obra social"}
    </div>
  </div>
);

export default HealthInsurance;
