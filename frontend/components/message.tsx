import React from "react";
import { PiCheckBold, PiXBold } from "react-icons/pi";
import Button from "./button";

export interface MessageProps {
  title: string;
  message: any;
  buttonText?: string;
  error?: boolean;
  handleClick?: any;
}

const Message: React.FC<MessageProps> = (props) => (
  <div className="w-full h-full flex justify-center items-center p-6">
    <div className="w-full max-w-lg card rounded-leaf-lg shadow-lg p-8 sm:p-10 flex flex-col items-center gap-4 text-center motion-safe:animate-rise">
      <span
        className={`size-16 grid place-items-center rounded-leaf text-white text-3xl ${
          props.error ? "bg-error" : "lit"
        }`}
      >
        {props.error ? <PiXBold /> : <PiCheckBold />}
      </span>
      <h2 className="heading text-2xl sm:text-3xl">{props.title}</h2>
      <div className="text-lg text-muted">{props.message}</div>
      {props.buttonText && (
        <Button className="mt-2" onClick={props.handleClick}>
          {props.buttonText}
        </Button>
      )}
    </div>
  </div>
);

export default Message;
