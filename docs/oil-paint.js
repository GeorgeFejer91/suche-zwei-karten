const vertexShader = `
  attribute vec2 point;
  void main() {
    gl_Position = vec4(point, 0.0, 1.0);
  }
`;

const fragmentShader = `
  #ifdef GL_FRAGMENT_PRECISION_HIGH
    precision highp float;
  #else
    precision mediump float;
  #endif

  uniform vec2 size;
  uniform float time;

  void main() {
    vec2 uv = gl_FragCoord.xy / size;
    vec2 p = (uv - 0.5) * vec2(size.x / size.y, 1.0) * 3.2;
    float t = time * 1.32;

    // Bend the color field twice to make the ribbons curl into each other.
    vec2 flow = vec2(
      sin(1.40 * p.y + 0.78 * t) + 0.43 * cos(1.91 * p.x - 0.52 * t),
      cos(1.10 * p.x - 0.49 * t) + 0.38 * sin(2.51 * p.y + 0.34 * t)
    );
    vec2 q = p + 0.86 * flow;
    q += 0.42 * vec2(
      cos(2.11 * q.y - 0.41 * t),
      sin(2.28 * q.x + 0.48 * t)
    );

    float folds = sin(1.45 * q.x + 0.71 * q.y + 0.31 * t)
      + 0.57 * sin(1.72 * q.y - 0.86 * q.x - 0.42 * t)
      + 0.24 * cos(3.24 * q.x + 2.02 * q.y + 0.27 * t);
    float dye = 0.5 + 0.5 * sin(6.2831853 * (0.26 * folds + 0.044 * t));
    vec3 pigment = mix(
      vec3(1.0, 0.07, 0.60),
      vec3(0.72, 1.0, 0.08),
      smoothstep(0.26, 0.78, dye)
    );
    float violet = pow(0.5 + 0.5 * cos(9.4 * folds - 0.42 * t), 7.0);
    pigment = mix(pigment, vec3(0.43, 0.21, 0.87), 0.82 * violet);

    float rim = smoothstep(0.14, 0.66, length((uv - 0.5) * vec2(1.02, 1.28)));
    float gloss = pow(0.5 + 0.5 * cos(19.0 * folds + 0.28 * t), 9.0);
    float paint = mix(0.49, 0.76, rim) - 0.24 * gloss;
    vec3 color = mix(vec3(1.0, 0.975, 0.99), pigment, paint);

    // The dark liquid stays outside the lettering, even at its widest point.
    float side = min(uv.x, 1.0 - uv.x);
    float tendril = pow(0.5 + 0.5 * sin(13.0 * uv.y + 1.8 * folds + 0.71 * t), 3.5);
    float edge = 0.016 + 0.039 * tendril;
    float tar = 1.0 - smoothstep(edge - 0.003, edge + 0.003, side);
    float silver = exp(-abs(side - edge - 0.005) * 190.0);
    color = mix(color, vec3(0.057, 0.021, 0.077), tar);
    color = mix(color, vec3(1.0, 0.80, 1.0), 0.53 * silver);

    gl_FragColor = vec4(color, 1.0);
  }
`;

function compileShader(gl, type, source) {
  const shader = gl.createShader(type);
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    const message = gl.getShaderInfoLog(shader);
    gl.deleteShader(shader);
    throw new Error(message);
  }
  return shader;
}

function createRenderer(canvas) {
  const gl = canvas.getContext("webgl", { alpha: false, antialias: false, depth: false });
  if (!gl) return null;

  const program = gl.createProgram();
  const vertex = compileShader(gl, gl.VERTEX_SHADER, vertexShader);
  const fragment = compileShader(gl, gl.FRAGMENT_SHADER, fragmentShader);
  gl.attachShader(program, vertex);
  gl.attachShader(program, fragment);
  gl.linkProgram(program);
  gl.deleteShader(vertex);
  gl.deleteShader(fragment);

  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    const message = gl.getProgramInfoLog(program);
    gl.deleteProgram(program);
    throw new Error(message);
  }

  const vertices = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, vertices);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.useProgram(program);
  const point = gl.getAttribLocation(program, "point");
  gl.enableVertexAttribArray(point);
  gl.vertexAttribPointer(point, 2, gl.FLOAT, false, 0, 0);
  const time = gl.getUniformLocation(program, "time");
  const size = gl.getUniformLocation(program, "size");

  return (seconds, width, height) => {
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width;
      canvas.height = height;
    }
    gl.viewport(0, 0, width, height);
    gl.uniform2f(size, width, height);
    gl.uniform1f(time, seconds);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };
}

export function createOilLayer(canvas) {
  let enabled = false;
  let render;
  let frame = 0;
  let width = 0;
  let height = 0;
  let started = 0;
  let lastPaint = -Infinity;

  function resize(w, h) {
    const scale = Math.min(devicePixelRatio || 1, 1.5, 960 / Math.max(w, h));
    width = Math.max(1, Math.round(w * scale));
    height = Math.max(1, Math.round(h * scale));
  }

  const observer = new ResizeObserver(([entry]) => {
    resize(entry.contentRect.width, entry.contentRect.height);
  });
  observer.observe(canvas);

  function draw(now) {
    if (now - lastPaint >= 30) {
      render((now - started) / 1000, width, height);
      canvas.dataset.active = "true";
      lastPaint = now;
    }
    frame = requestAnimationFrame(draw);
  }

  function stop() {
    cancelAnimationFrame(frame);
    delete canvas.dataset.active;
  }

  function start() {
    try {
      if (render === undefined) render = createRenderer(canvas);
    } catch {
      render = null;
    }
    if (!render) return;
    resize(canvas.clientWidth, canvas.clientHeight);
    started = performance.now();
    lastPaint = -Infinity;
    frame = requestAnimationFrame(draw);
  }

  canvas.addEventListener("webglcontextlost", (event) => {
    event.preventDefault();
    stop();
    render = null;
  });
  canvas.addEventListener("webglcontextrestored", () => {
    render = undefined;
    if (enabled) start();
  });

  return (running) => {
    if (running === enabled) return;
    enabled = running;
    if (enabled) start();
    else stop();
  };
}
