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
  uniform sampler2D lettering;

  float inkAt(vec2 position) {
    vec2 imageUV = vec2((position.x - 0.075) / 0.85, position.y);
    return 1.0 - texture2D(lettering, imageUV).r;
  }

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
      vec3(0.89, 0.023, 0.19),
      vec3(1.0, 0.69, 0.20),
      smoothstep(0.26, 0.78, dye)
    );
    float violet = pow(0.5 + 0.5 * cos(9.4 * folds - 0.42 * t), 7.0);
    pigment = mix(pigment, vec3(0.36, 0.057, 0.57), 0.86 * violet);

    float rim = smoothstep(0.14, 0.66, length((uv - 0.5) * vec2(1.02, 1.28)));
    float gloss = pow(0.5 + 0.5 * cos(19.0 * folds + 0.28 * t), 9.0);
    float paint = mix(0.49, 0.76, rim) - 0.24 * gloss;
    vec3 color = mix(vec3(1.0, 0.928, 0.878), pigment, paint);

    // The dark liquid stays outside the lettering, even at its widest point.
    float side = min(uv.x, 1.0 - uv.x);
    float tendril = pow(0.5 + 0.5 * sin(13.0 * uv.y + 1.8 * folds + 0.71 * t), 3.5);
    float edge = 0.016 + 0.039 * tendril;
    float tar = 1.0 - smoothstep(edge - 0.003, edge + 0.003, side);
    float silver = exp(-abs(side - edge - 0.005) * 190.0);
    color = mix(color, vec3(0.057, 0.021, 0.077), tar);
    color = mix(color, vec3(1.0, 0.80, 1.0), 0.53 * silver);

    // Pull the two lines in opposite directions, then warp the letters within each line.
    float row = 2.0 * smoothstep(0.466, 0.534, uv.y) - 1.0;
    float strain = sin(0.99 * t + 0.3);
    vec2 title = uv;
    title.x += 0.018 * row * strain + 0.011 * sin(14.0 * uv.y - 1.08 * t);
    title.y += 0.024 * sin(8.0 * uv.x + 0.92 * t) - 0.010 * row * sin(0.75 * t);
    title.y = 0.5 + (title.y - 0.5) * 1.075;
    title.x = 0.5 + (title.x - 0.5) * (1.0 + 0.040 * row * cos(0.77 * t));

    vec2 drag = vec2(0.019 + 0.013 * sin(1.37 * t), row * (0.009 + 0.010 * strain));
    float redPrint = inkAt(title + drag);
    float ghostPrint = inkAt(title - 0.66 * drag + vec2(0.0, 0.008 * sin(4.2 * p.x + t)));
    color = mix(color, vec3(0.54, 0.006, 0.16), 0.58 * redPrint);
    color = mix(color, vec3(0.75, 0.23, 0.61), 0.41 * ghostPrint);

    float ink = smoothstep(0.19, 0.85, inkAt(title));
    float stain = 0.5 + 0.5 * sin(5.2 * p.y + 2.5 * q.x - 0.62 * t);
    vec3 blackPrint = mix(vec3(0.017, 0.006, 0.020), vec3(0.105, 0.012, 0.044), 0.56 * stain);
    color = mix(color, blackPrint, ink);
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

function createRenderer(canvas, title) {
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
  const texture = gl.createTexture();
  gl.activeTexture(gl.TEXTURE0);
  gl.bindTexture(gl.TEXTURE_2D, texture);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, title);
  gl.uniform1i(gl.getUniformLocation(program, "lettering"), 0);

  if (gl.getError() !== gl.NO_ERROR) {
    gl.deleteTexture(texture);
    gl.deleteBuffer(vertices);
    gl.deleteProgram(program);
    return null;
  }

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

export function createOilLayer(canvas, title) {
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
    if (!title.complete || !title.naturalWidth) return;
    try {
      if (render === undefined) render = createRenderer(canvas, title);
    } catch {
      render = null;
    }
    if (!render) return;
    resize(canvas.clientWidth, canvas.clientHeight);
    started = performance.now();
    lastPaint = -Infinity;
    frame = requestAnimationFrame(draw);
  }

  title.addEventListener("load", () => {
    if (enabled && render === undefined) start();
  });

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
