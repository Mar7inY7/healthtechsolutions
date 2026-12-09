import { Encode_Sans } from "next/font/google";

// Variable en peso y ancho: los titulos usan un ancho menor, como el logo
const encode = Encode_Sans({ subsets: ["latin"], axes: ["wdth"] });

const font = { className: encode.className, style: encode.style };
const fontSemiBold = {
  className: `${encode.className} font-semibold`,
  style: encode.style,
};
const fontBold = {
  className: `${encode.className} heading`,
  style: encode.style,
};

export { font, fontSemiBold, fontBold };
