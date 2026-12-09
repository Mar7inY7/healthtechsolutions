import React from "react";
import Rating, { RatingProps } from "@mui/material/Rating";
import { PiStarFill } from "react-icons/pi";

interface RateProps extends RatingProps {
  rate: number;
  count?: number;
  hideNumber?: boolean;
  className?: string;
}

const Rate: React.FC<RateProps> = ({
  rate,
  count,
  hideNumber,
  className,
  ...props
}) => (
  <div className={`flex items-center gap-2 ${className ?? ""}`}>
    <Rating
      sx={{ "& .MuiRating-iconFilled, & .MuiRating-iconHover": { color: "#d99a00" } }}
      icon={<PiStarFill />}
      emptyIcon={<PiStarFill color="#dfe7e2" />}
      value={Number(rate)}
      precision={0.5}
      readOnly
      {...props}
    />
    {!hideNumber && (
      <p className="select-none whitespace-nowrap">
        <span className="font-semibold">
          {Number(rate).toLocaleString("es-AR")}
        </span>
        {Number(count) >= 0 && (
          <span className="text-muted text-sm"> ({count} valoraciones)</span>
        )}
      </p>
    )}
  </div>
);

export default Rate;
