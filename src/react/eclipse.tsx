import type { ReactElement } from "react";
import { eclipse } from "../pieces/eclipse";
import { Visual, type VisualProps } from "./visual";

export type { VisualProps };

export function Eclipse(props: VisualProps): ReactElement {
  return <Visual {...props} piece={eclipse} />;
}

export default Eclipse;
