/** `<audio id="song" src="song.mp3" controls></audio> <the-visualizer piece="eclipse" audio="song"></the-visualizer>` */
import { type Visualizer } from "./mount";
export interface TheVisualizerElement extends HTMLElement {
    readonly visualizer: Visualizer | undefined;
}
declare global {
    interface HTMLElementTagNameMap {
        "the-visualizer": TheVisualizerElement;
    }
}
