import React from "react";
import moment from "moment";
import "moment/locale/es";
import axios from "axios";
import { PiFileTextDuotone } from "react-icons/pi";
import { CommentResponseDto } from "./dto/comment.dto";

const Comment: React.FC<CommentResponseDto> = (props) => {
  const mine = props.user.id === props.auth.id;
  const fileUrl = `${process.env.NEXT_PUBLIC_API_URL}/uploads/user/files/${props.files?.url}`;

  async function download(event: React.MouseEvent) {
    event.preventDefault();
    const { data } = await axios.get(fileUrl, { responseType: "blob" });
    const link = document.createElement("a");
    link.href = window.URL.createObjectURL(new Blob([data]));
    link.setAttribute("download", props.files.name);
    document.body.appendChild(link);
    link.click();
    link.remove();
  }

  return (
    <div className={`flex flex-col px-4 py-1.5 ${mine ? "items-end" : "items-start"}`}>
      {!mine && (
        <p className="text-sm text-muted mb-1">
          {props.user.name} {props.user.surname}
        </p>
      )}
      <div
        className={`max-w-[85%] px-4 py-2.5 break-words ${
          mine
            ? "lit text-white rounded-[16px_16px_4px_16px]"
            : "bg-brand-50 text-ink rounded-[16px_16px_16px_4px]"
        }`}
      >
        {props.comment ||
          (props.files && (
            <a
              href={fileUrl}
              target="_blank"
              rel="noreferrer"
              className="flex items-center gap-2 underline underline-offset-2 min-h-[32px]"
              onClick={
                props.files.type.includes("office") ? download : undefined
              }
            >
              <PiFileTextDuotone className="text-xl shrink-0" aria-hidden />
              {props.files.name}
            </a>
          ))}
      </div>
      <time className="text-xs text-muted mt-1">
        {moment(props.datetime).locale("es").format("D MMM, HH:mm")}
      </time>
    </div>
  );
};

export default Comment;
