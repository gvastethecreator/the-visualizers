import type { ReactElement } from "react";
import { matches } from "../pieces/matches";
import { Visual, type VisualProps } from "./visual";

export type { VisualProps };

export function Matches(props: VisualProps): ReactElement {
  return <Visual {...props} piece={matches} />;
}

export default Matches;
