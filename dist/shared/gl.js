var e = "out vec2 uv; const vec2 V[3]=vec2[](vec2(-1,-1),vec2(3,-1),vec2(-1,3));\nvoid main(){ gl_Position=vec4(V[gl_VertexID],0,1); uv=V[gl_VertexID]*.5+.5; }";
function t(e, t, n) {
	let r = e.createProgram();
	for (let [i, a] of [[e.VERTEX_SHADER, t], [e.FRAGMENT_SHADER, n]]) {
		let t = e.createShader(i);
		if (e.shaderSource(t, "#version 300 es\nprecision highp float; precision highp int; precision highp sampler2D;\n" + a), e.compileShader(t), !e.getShaderParameter(t, e.COMPILE_STATUS)) throw Error(e.getShaderInfoLog(t) ?? "A shader did not compile.");
		e.attachShader(r, t), e.deleteShader(t);
	}
	if (e.linkProgram(r), !e.getProgramParameter(r, e.LINK_STATUS)) throw Error(e.getProgramInfoLog(r) ?? "A program did not link.");
	let i = {};
	for (let t = 0; t < e.getProgramParameter(r, e.ACTIVE_UNIFORMS); t++) {
		let { name: n } = e.getActiveUniform(r, t);
		i[n] = e.getUniformLocation(r, n);
	}
	return {
		program: r,
		at: i
	};
}
function n(e, [t, n], [r, i, a], o = null, { smooth: s = !0, repeat: c = !1 } = {}) {
	let l = e.createTexture();
	e.bindTexture(e.TEXTURE_2D, l), e.pixelStorei(e.UNPACK_ALIGNMENT, 1), e.texImage2D(e.TEXTURE_2D, 0, r, t, n, 0, i, a, o);
	let u = s ? e.LINEAR : e.NEAREST, d = c ? e.REPEAT : e.CLAMP_TO_EDGE;
	return e.texParameteri(e.TEXTURE_2D, e.TEXTURE_MIN_FILTER, u), e.texParameteri(e.TEXTURE_2D, e.TEXTURE_MAG_FILTER, u), e.texParameteri(e.TEXTURE_2D, e.TEXTURE_WRAP_S, d), e.texParameteri(e.TEXTURE_2D, e.TEXTURE_WRAP_T, d), l;
}
function r(e, t, r) {
	let i = [Math.max(1, Math.round(t)), Math.max(1, Math.round(r))], a = n(e, i, [
		e.RGBA16F,
		e.RGBA,
		e.HALF_FLOAT
	]), o = e.createFramebuffer();
	return e.bindFramebuffer(e.FRAMEBUFFER, o), e.framebufferTexture2D(e.FRAMEBUFFER, e.COLOR_ATTACHMENT0, e.TEXTURE_2D, a, 0), e.clearColor(0, 0, 0, 1), e.clear(e.COLOR_BUFFER_BIT), {
		frame: o,
		texture: a,
		width: i[0],
		height: i[1]
	};
}
function i(e, t) {
	for (let { frame: n, texture: r } of t) e.deleteFramebuffer(n), e.deleteTexture(r);
}
function a(e, { program: t, at: n }, r, i = {}) {
	e.useProgram(t);
	for (let [t, i] of Object.entries(r)) {
		let r = n[t];
		r && (typeof i == "number" ? e.uniform1f(r, i) : i.length === 2 ? e.uniform2fv(r, i) : i.length === 9 && e.uniformMatrix3fv(r, !1, i));
	}
	Object.entries(i).forEach(([t, r], i) => {
		e.activeTexture(e.TEXTURE0 + i), e.bindTexture(e.TEXTURE_2D, r), e.uniform1i(n[t] ?? null, i);
	});
}
export { n as a, r as i, t as n, a as o, i as r, e as t };
