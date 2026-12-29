import { useEffect as e, useRef as n } from "react";
import { t } from "./mount.js";
import { jsx as r } from "react/jsx-runtime";
// src/react/visual.tsx
function i({ piece: i, className: a, style: o, audio: s, ...c }) {
	let l = n(null), u = n(void 0), d = n({}), { score: f, shape: p, tint: m, peak: h, lang: g, words: _, paused: v, maxFps: y, maxPixels: b, onPosition: x, onError: S } = c;
	return e(() => {
		d.current = {
			score: f,
			shape: p,
			tint: m,
			peak: h,
			lang: g,
			words: _,
			paused: v,
			maxFps: y,
			maxPixels: b,
			onPosition: x,
			onError: S,
			audio: s && "current" in s ? s.current : s
		}, u.current?.set(d.current);
	}), e(() => {
		let e = u.current = t(l.current, i, d.current);
		return () => {
			u.current = void 0, e.dispose();
		};
	}, [i]), /* @__PURE__ */ r("div", {
		ref: l,
		className: a,
		style: o,
		"data-visualizer": i.name
	});
}
export { i as t };
