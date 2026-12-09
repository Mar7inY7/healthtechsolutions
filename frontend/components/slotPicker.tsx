import React, { useState } from "react";
import moment from "moment";
import "moment/locale/es";
import { PiCloudSunDuotone, PiSunDuotone } from "react-icons/pi";

interface Slot {
  time: string;
  available: boolean;
}

interface SlotPickerProps {
  availability: { date: string; formattedDate: string; schedule: Slot[] }[];
  value: string;
  onChange: (value: string) => void;
}

const NOON = "13:00";

const SlotPicker: React.FC<SlotPickerProps> = ({
  availability,
  value,
  onChange,
}) => {
  const free = (day: { schedule: Slot[] }) =>
    day.schedule.filter((slot) => slot.available);

  const [active, setActive] = useState(
    Math.max(
      availability.findIndex((day) => free(day).length > 0),
      0
    )
  );

  const day = availability[active];
  const slots = free(day);
  const groups = [
    {
      name: "Mañana",
      icon: <PiSunDuotone />,
      slots: slots.filter((slot) => slot.time < NOON),
    },
    {
      name: "Tarde",
      icon: <PiCloudSunDuotone />,
      slots: slots.filter((slot) => slot.time >= NOON),
    },
  ].filter((group) => group.slots.length > 0);

  return (
    <div className="p-6 flex flex-col gap-6">
      <div className="grid grid-cols-4 sm:grid-cols-7 gap-2" role="tablist" aria-label="Días">
        {availability.map((item, idx) => {
          const count = free(item).length;
          const selected = idx === active;
          return (
            <button
              key={item.date}
              type="button"
              role="tab"
              aria-selected={selected}
              disabled={count === 0}
              onClick={() => setActive(idx)}
              className={`min-h-[84px] py-2 rounded-leaf-sm border flex flex-col items-center justify-center transition-colors ${
                selected
                  ? "lit border-transparent text-white"
                  : count === 0
                  ? "border-transparent bg-canvas text-[#8a978f] cursor-not-allowed"
                  : "border-line hover:border-brand-400 hover:bg-brand-50"
              }`}
            >
              <span className="text-sm first-letter:uppercase">
                {moment(item.date).locale("es").format("ddd").replace(".", "")}
              </span>
              <span className="heading text-2xl leading-none my-0.5">
                {moment(item.date).format("D")}
              </span>
              <span className={`text-xs ${selected ? "text-brand-100" : "text-muted"}`}>
                {count === 0 ? "Completo" : `${count} libres`}
              </span>
            </button>
          );
        })}
      </div>
      {groups.length === 0 && (
        <p className="text-muted">No quedan horarios para este día.</p>
      )}
      {groups.map((group) => (
        <div key={group.name}>
          <h3 className="flex items-center gap-2 text-muted mb-2">
            <span className="text-xl text-primary" aria-hidden>
              {group.icon}
            </span>
            {group.name}
          </h3>
          <div className="grid grid-cols-[repeat(auto-fill,minmax(84px,1fr))] gap-2">
            {group.slots.map((slot) => {
              const slotValue = `${day.date}T${slot.time}:00`;
              const selected = slotValue === value;
              return (
                <button
                  key={slotValue}
                  type="button"
                  value={slotValue}
                  aria-pressed={selected}
                  onClick={() => onChange(slotValue)}
                  className={`slot min-h-[44px] rounded-leaf-sm border font-medium transition-colors ${
                    selected
                      ? "lit border-transparent text-white"
                      : "border-brand-200 bg-white hover:bg-brand-50 hover:border-brand-500"
                  }`}
                >
                  {slot.time}
                </button>
              );
            })}
          </div>
        </div>
      ))}
    </div>
  );
};

export default SlotPicker;
