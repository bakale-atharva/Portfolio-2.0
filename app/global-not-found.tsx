import { Document } from "./(site)/Document";
import NotFound, { metadata } from "./(site)/not-found";
import "./(site)/globals.css";

export { metadata };

/** An address that matches no page. Needed because the concept sites have their own layouts. */
export default function GlobalNotFound() {
  return (
    <Document>
      <NotFound />
    </Document>
  );
}
