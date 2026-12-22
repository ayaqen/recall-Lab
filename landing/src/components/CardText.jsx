import { textParts } from "../lib/demos.js";

/** Card text as the review page shows it: plain text, inline code and code blocks. */
export default function CardText({ text }) {
  return textParts(text).map((part, index) => {
    if (part.type === "code") return <code key={index}>{part.value}</code>;
    if (part.type === "block") {
      return (
        <pre key={index}>
          <code>{part.value}</code>
        </pre>
      );
    }
    return part.value;
  });
}
