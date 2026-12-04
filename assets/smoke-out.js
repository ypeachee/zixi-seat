/* ============================================================
   smoke-out.js —「重测」转场：整页文字先散成烟，再回首页
   ------------------------------------------------------------
   做法：把当前视口里每一个字符按真实位置画进一张离屏画布（只取 alpha），
   再交给同一个烟雾片元着色器（4 层 value noise + 位移采样 + 12 点圆盘 + wisps）
   用 gone 0→1 吹散。非文字部分同步淡出。
   降级：prefers-reduced-motion 直接跳转，不做任何动画。
   ============================================================ */
(() => {
  const VERT = `
attribute vec2 corner;
varying vec2 at;
void main() {
  at = vec2(corner.x * 0.5 + 0.5, 0.5 - corner.y * 0.5);
  gl_Position = vec4(corner, 0.0, 1.0);
}`;

  const FRAG = `
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
uniform sampler2D ink;
uniform vec2 size;
uniform float gone;
uniform float time;
varying vec2 at;

float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float noise(vec2 p) {
  vec2 cell = floor(p); vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(cell), hash(cell + vec2(1.0, 0.0)), u.x),
             mix(hash(cell + vec2(0.0, 1.0)), hash(cell + vec2(1.0, 1.0)), u.x), u.y);
}
float layers(vec2 p) {
  float sum = 0.0; float weight = 0.5;
  for (int i = 0; i < 4; i++) { sum += weight * noise(p); p = p * 2.03 + vec2(17.3, 9.1); weight *= 0.5; }
  return sum;
}

void main() {
  vec2 q = vec2(at.x * size.x / size.y, at.y);
  float turn = 0.5 * layers(q * 2.4) + 0.42 * at.x;
  float far = clamp(gone * 1.95 - turn, 0.0, 1.0);

  float curl = layers(q * 2.6 + vec2(0.0, time * 0.11)) - 0.5;
  float sway = layers(q * 2.6 + vec2(5.2, -time * 0.09)) - 0.5;
  float risen = pow(far, 1.5);
  vec2 began = at + risen * vec2((-0.1 - 0.24 * curl) * size.y / size.x, 0.5 + 0.34 * sway);
  began += far * 0.06 * vec2(
    (layers(q * 7.0 + vec2(time * 0.21, 0.0)) - 0.5) * size.y / size.x,
    layers(q * 7.0 + vec2(3.0, -time * 0.17)) - 0.5);

  float spread = far * 0.05;
  float there = 0.0;
  for (int i = 0; i < 12; i++) {
    float turnOf = float(i) * 2.399963 + hash(at * size + float(i)) * 0.8;
    float reach = spread * sqrt((float(i) + 0.5) / 12.0);
    there += texture2D(ink, began + reach * vec2(cos(turnOf) * size.y / size.x, sin(turnOf))).a;
  }
  there /= 12.0;

  float wisps = smoothstep(0.24, 0.7, layers(q * 5.5 + vec2(time * 0.05, time * 0.21) + curl));
  there *= mix(1.0, 0.3 + wisps * 1.9, smoothstep(0.06, 0.55, far));
  there *= 1.0 - smoothstep(0.52, 1.0, far);
  there = clamp(there * mix(1.0, 1.6, far), 0.0, 1.0);

  vec3 color = mix(vec3(1.0), vec3(0.74, 0.8, 0.9), smoothstep(0.0, 0.6, far));
  gl_FragColor = vec4(color * there, there);
}`;

  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  let running = false;

  /* ---------- 1. 把视口里的字符按真实位置画成一张纹理 ---------- */
  function paintInk(root) {
    const dpr = Math.min(devicePixelRatio || 1, 2);
    const W = Math.round(innerWidth * dpr);
    const H = Math.round(innerHeight * dpr);

    const off = document.createElement('canvas');
    off.width = W;
    off.height = H;
    const ctx = off.getContext('2d');
    ctx.fillStyle = '#fff';
    ctx.textBaseline = 'top';

    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
      acceptNode(node) {
        if (!node.nodeValue || !node.nodeValue.trim()) return NodeFilter.FILTER_REJECT;
        const el = node.parentElement;
        if (!el) return NodeFilter.FILTER_REJECT;
        const cs = getComputedStyle(el);
        if (cs.visibility === 'hidden' || cs.display === 'none' || cs.opacity === '0') return NodeFilter.FILTER_REJECT;
        const rect = el.getBoundingClientRect();
        if (!rect.width || !rect.height) return NodeFilter.FILTER_REJECT;
        return NodeFilter.FILTER_ACCEPT;
      },
    });

    const nodes = [];
    while (walker.nextNode()) nodes.push(walker.currentNode);
    window.__lastInk = { nodes: nodes.length, units: 0, drawn: 0 };

    nodes.forEach((node) => {
      const el = node.parentElement;
      const cs = getComputedStyle(el);
      // 用元素字号/字重/字族；颜色统一白色，着色器自己上色
      ctx.font = `${cs.fontStyle} ${cs.fontWeight} ${parseFloat(cs.fontSize) * dpr}px ${cs.fontFamily}`;
      ctx.textAlign = 'left';

      const text = node.nodeValue;
      // 逐"打印单元"取位置：CJK 单字，拉丁按词，数字/标点单字
      const units = Array.from(text).filter((c) => c.trim());
      let cursor = 0;
      units.forEach((unit) => {
        const idx = text.indexOf(unit, cursor);
        if (idx < 0) return;
        cursor = idx + unit.length;
        const range = document.createRange();
        range.setStart(node, idx);
        range.setEnd(node, idx + unit.length);
        const r = range.getClientRects()[0];
        if (!r || r.bottom < -20 || r.top > innerHeight + 20) return;
        // 用行框基线校正：textBaseline=top 时字顶 ≈ r.top + (行高-字号)/2
        const size = parseFloat(cs.fontSize);
        const lh = parseFloat(cs.lineHeight) || size * 1.4;
        const pad = Math.max(0, (lh - size) / 2);
        window.__lastInk.units++;
        ctx.fillText(unit, (r.left + (r.width - measure(ctx, unit)) / 2) * dpr, (r.top + pad) * dpr);
        window.__lastInk.drawn++;
      });
    });

    return off;
  }

  function measure(ctx, s) {
    return ctx.measureText(s).width / 1; // 已是 dpr 尺度下的 canvas
  }

  /* ---------- 2. 建场景：可单帧渲染，也可自走 ---------- */
  let scene = null;

  function buildScene(fromEl) {
    const host = document.createElement('div');
    host.className = 'smoke-out';
    const canvas = document.createElement('canvas');
    host.appendChild(canvas);
    document.body.appendChild(host);

    const dpr = Math.min(devicePixelRatio || 1, 2);
    canvas.width = Math.round(innerWidth * dpr);
    canvas.height = Math.round(innerHeight * dpr);
    canvas.style.width = innerWidth + 'px';
    canvas.style.height = innerHeight + 'px';

    const gl = canvas.getContext('webgl', {
      premultipliedAlpha: true,
      alpha: true,
      antialias: false,
      preserveDrawingBuffer: true,
    });
    if (!gl) {
      host.remove();
      return null;
    }

    const compile = (type, src) => {
      const s = gl.createShader(type);
      gl.shaderSource(s, src);
      gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
      return s;
    };
    const prog = gl.createProgram();
    gl.attachShader(prog, compile(gl.VERTEX_SHADER, VERT));
    gl.attachShader(prog, compile(gl.FRAGMENT_SHADER, FRAG));
    gl.linkProgram(prog);
    gl.useProgram(prog);

    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(prog, 'corner');
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);

    const tex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, paintInk(fromEl));

    const uSize = gl.getUniformLocation(prog, 'size');
    const uGone = gl.getUniformLocation(prog, 'gone');
    const uTime = gl.getUniformLocation(prog, 'time');

    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.enable(gl.BLEND);
    gl.clearColor(0, 0, 0, 0);
    gl.uniform2f(uSize, canvas.width, canvas.height);

    const drawAt = (p, seconds) => {
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.uniform1f(uGone, p * 1.06);
      gl.uniform1f(uTime, seconds);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    };

    return { host, canvas, drawAt };
  }

  function teardown(s) {
    if (!s) return;
    s.host.remove();
    document.body.classList.remove('is-smoking-out');
    scene = null;
  }

  /* ---------- 3. 自走一遍 ---------- */
  function runTransition(fromEl, done) {
    if (running) return;
    running = true;
    let finished = false;
    const finish = () => {
      if (finished) return;
      finished = true;
      running = false;
      teardown(scene);
      done();
    };

    if (reduce.matches) {
      running = false;
      done();
      return;
    }

    scene = buildScene(fromEl);
    if (!scene) {
      running = false;
      done();
      return;
    }

    document.body.classList.add('is-smoking-out');

    const DURATION = 1150;
    const start = performance.now();
    const tick = (now) => {
      const p = Math.min(1, (now - start) / DURATION);
      const eased = p * p * (3 - 2 * p);
      if (scene) scene.drawAt(eased, (now - start) / 1000);
      if (p < 1) requestAnimationFrame(tick);
      else finish();
    };
    requestAnimationFrame(tick);

    // 兜底：标签页被挂起（rAF 与定时器都会被冻结）时也要走完，别把页面留在淡出态
    setTimeout(finish, DURATION + 700);
    document.addEventListener('visibilitychange', () => {
      // 离开就收尾；回来时若已超时也收尾
      if (document.hidden || performance.now() - start > DURATION) finish();
    });
  }

  /* ---------- 4. 接到「重测」 ---------- */
  document.addEventListener(
    'click',
    (event) => {
      const btn = event.target.closest('.result-retest');
      if (!btn) return;
      // 转场结束后我们自己放行这一次点击，别再拦一次（否则无限循环）
      if (btn.dataset.smokePass === '1') {
        delete btn.dataset.smokePass;
        return;
      }
      if (running) return;
      event.preventDefault();
      event.stopImmediatePropagation();
      const panel = document.querySelector('.result-panel:not([hidden])') || document.body;
      runTransition(panel, () => {
        btn.dataset.smokePass = '1';
        btn.click();
      });
    },
    true,
  );

  /* 验收用：冻结在任意进度（无头浏览器 rAF 会被节流，必须能单帧渲染） */
  window.__smokeOutAt = (p = 0.5) => {
    teardown(scene);
    const panel = document.querySelector('.result-panel:not([hidden])') || document.querySelector('.page-shell') || document.body;
    scene = buildScene(panel);
    if (!scene) return 'no-context';
    document.body.classList.add('is-smoking-out');
    scene.drawAt(p, 1.7);
    return 'ok';
  };

  /* 验收用：完整跑一遍 */
  window.__smokeOut = () => {
    const panel = document.querySelector('.result-panel:not([hidden])') || document.querySelector('.page-shell') || document.body;
    runTransition(panel, () => {});
  };

  /* 验收用：?smokeauto=1 完整跑一遍，方便无头验证收尾 */
  if (new URLSearchParams(location.search).has('smokeauto')) {
    addEventListener('load', () => setTimeout(() => window.__smokeOut(), 300));
  }

  /* 验收用：?smoke=0.5 冻结一帧，方便无头截图 */
  const qp = new URLSearchParams(location.search);
  if (qp.has('smoke')) {
    const p = parseFloat(qp.get('smoke')) || 0;
    addEventListener('load', () => setTimeout(() => window.__smokeOutAt(p), 300));
  }

  /* 验收用：收掉覆盖层 */
  window.__smokeOutClear = () => {
    teardown(scene);
    running = false;
    return 'cleared';
  };
})();
