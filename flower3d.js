/* ==========================================================================
   AEROX LABS — 3D Raymarched Sculptural Liquid Chrome Flower
   True 3D blooming chrome petals rotating 360° with studio mirror reflections
   ========================================================================== */

(function () {
  'use strict';

  var canvas = document.getElementById('flower-3d-canvas');
  var hero = document.getElementById('hero');
  if (!canvas || !hero) return;

  var reducedMotion = window.matchMedia &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  var pointer = {
    nx: 0,
    ny: 0,
    sx: 0,
    sy: 0
  };

  window.addEventListener('pointermove', function (e) {
    pointer.nx = (e.clientX / Math.max(window.innerWidth, 1)) * 2 - 1;
    pointer.ny = (e.clientY / Math.max(window.innerHeight, 1)) * 2 - 1;
  }, { passive: true });

  var isVisible = true;
  var rafId = null;
  var renderFn = null;

  if ('IntersectionObserver' in window) {
    var obs = new IntersectionObserver(function (entries) {
      isVisible = entries[0].isIntersecting;
      if (isVisible && !rafId && !reducedMotion && renderFn) {
        rafId = requestAnimationFrame(renderFn);
      }
    }, { threshold: 0.01 });
    obs.observe(hero);
  }

  var gl = canvas.getContext('webgl', {
    alpha: true,
    premultipliedAlpha: false,
    antialias: true,
    depth: false,
    stencil: false,
    powerPreference: 'high-performance'
  }) || canvas.getContext('experimental-webgl');

  // ------------------------------------------------------------------------
  // Fallback 2D Sculpted Layered Chrome Flower if WebGL is unavailable
  // ------------------------------------------------------------------------
  if (!gl) {
    var ctx = canvas.getContext('2d');
    if (!ctx) return;

    function resize2d() {
      var rect = canvas.getBoundingClientRect();
      var dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.max(1, Math.floor(rect.width * dpr));
      canvas.height = Math.max(1, Math.floor(rect.height * dpr));
    }
    resize2d();
    window.addEventListener('resize', resize2d);

    var tStart = performance.now();
    var draw2d = function () {
      rafId = null;
      var w = canvas.width;
      var h = canvas.height;
      var t = reducedMotion ? 0.5 : (performance.now() - tStart) * 0.001;

      ctx.clearRect(0, 0, w, h);
      ctx.save();
      ctx.translate(w * 0.5, h * 0.5);
      ctx.scale(1, 0.84);
      ctx.rotate(t * 0.45);

      for (var tier = 0; tier < 2; tier++) {
        var count = 6;
        var len = (tier === 0 ? 0.42 : 0.30) * Math.min(w, h);
        var wid = (tier === 0 ? 0.14 : 0.10) * Math.min(w, h);
        for (var i = 0; i < count; i++) {
          ctx.save();
          ctx.rotate((i / count) * Math.PI * 2 + (tier === 1 ? Math.PI / 6 : 0));
          ctx.beginPath();
          ctx.moveTo(0, 0);
          ctx.bezierCurveTo(-wid, -len * 0.45, -wid * 0.7, -len * 0.9, 0, -len);
          ctx.bezierCurveTo(wid * 0.7, -len * 0.9, wid, -len * 0.45, 0, 0);
          var g = ctx.createLinearGradient(-wid, -len, wid, 0);
          g.addColorStop(0, '#FFFFFF');
          g.addColorStop(0.35, '#BAE6FD');
          g.addColorStop(0.65, '#334155');
          g.addColorStop(1, '#0F172A');
          ctx.fillStyle = g;
          ctx.fill();
          ctx.lineWidth = 1.2;
          ctx.strokeStyle = 'rgba(255,255,255,0.85)';
          ctx.stroke();
          ctx.restore();
        }
      }

      var coreG = ctx.createRadialGradient(-w * 0.03, -h * 0.03, 2, 0, 0, Math.min(w, h) * 0.1);
      coreG.addColorStop(0, '#FFFFFF');
      coreG.addColorStop(0.45, '#E0F2FE');
      coreG.addColorStop(1, '#1E293B');
      ctx.beginPath();
      ctx.arc(0, 0, Math.min(w, h) * 0.09, 0, Math.PI * 2);
      ctx.fillStyle = coreG;
      ctx.fill();
      ctx.restore();

      if (isVisible && !reducedMotion) {
        rafId = requestAnimationFrame(draw2d);
      }
    };

    renderFn = draw2d;
    draw2d();
    return;
  }

  // ------------------------------------------------------------------------
  // WebGL 3D Raymarched Liquid Chrome Flower
  // ------------------------------------------------------------------------
  var VERTEX_SRC = [
    'attribute vec2 a_pos;',
    'varying vec2 v_uv;',
    'void main() {',
    '  v_uv = a_pos;',
    '  gl_Position = vec4(a_pos, 0.0, 1.0);',
    '}'
  ].join('\n');

  var FRAGMENT_SRC = [
    'precision highp float;',
    'varying vec2 v_uv;',
    'uniform float u_time;',
    'uniform vec2 u_pointer;',

    'mat2 rot2(float a) {',
    '  float c = cos(a), s = sin(a);',
    '  return mat2(c, -s, s, c);',
    '}',

    'float smin(float a, float b, float k) {',
    '  float h = clamp(0.5 + 0.5 * (b - a) / k, 0.0, 1.0);',
    '  return mix(b, a, h) - k * h * (1.0 - h);',
    '}',

    'float sdPetalRing(vec3 p, float count, float len, float maxW, float lift, float droop, float angleOffset) {',
    '  p.xz = rot2(angleOffset) * p.xz;',
    '  float sector = 6.2831853 / count;',
    '  float ang = atan(p.z, p.x);',
    '  float id = floor(ang / sector + 0.5);',
    '  float centerAng = id * sector;',
    '  vec2 pr = rot2(-centerAng) * p.xz;',

    '  float startR = 0.11;',
    '  float cx = clamp(pr.x, startR, len);',
    '  float t = clamp((pr.x - startR) / max(len - startR, 0.01), 0.0, 1.0);',

    '  float profile = sin(pow(t, 0.72) * 3.14159265);',
    '  float halfW = maxW * profile + 0.014;',

    '  // Sculpted spoon curvature and organic bloom arc',
    '  float spine = lift * (1.0 - cos(t * 1.48)) - droop * pow(t, 3.2);',
    '  float spoon = 0.24 * (pr.y * pr.y) / max(maxW, 0.1);',
    '  float edgeFade = clamp(abs(pr.y) / max(halfW, 0.02), 0.0, 1.0);',
    '  float thick = mix(0.052, 0.014, t) * (1.0 - 0.52 * edgeFade * edgeFade);',

    '  vec3 dVec = vec3(',
    '    pr.x - cx,',
    '    (p.y - (spine + spoon)) * 1.12,',
    '    max(abs(pr.y) - halfW, 0.0)',
    '  );',
    '  return (length(dVec) - thick) * 0.62;',
    '}',

    'float mapFlower(vec3 p) {',
    '  // Smooth 360 degree Y-axis rotation + interactive 3D tilt',
    '  p.y -= 0.04;',
    '  p.yz = rot2(0.18 + u_pointer.y * 0.24) * p.yz;',
    '  p.xy = rot2(u_pointer.x * 0.16) * p.xy;',
    '  p.xz = rot2(u_time * 0.52) * p.xz;',

    '  float outerPetals = sdPetalRing(p, 6.0, 0.96, 0.31, 0.44, 0.16, 0.0);',
    '  float innerPetals = sdPetalRing(p - vec3(0.0, 0.06, 0.0), 6.0, 0.64, 0.21, 0.52, 0.04, 0.5235988);',
    '  float core = length(p - vec3(0.0, 0.14, 0.0)) - 0.19;',

    '  // 6 tiny orbiting stamen pearls inside the blossom',
    '  vec3 ps = p - vec3(0.0, 0.24, 0.0);',
    '  float sAng = atan(ps.z, ps.x);',
    '  float sSector = 6.2831853 / 6.0;',
    '  float sId = floor(sAng / sSector + 0.5);',
    '  vec2 sr = rot2(-sId * sSector) * ps.xz;',
    '  float stamens = (length(vec3(sr.x - 0.26, ps.y, sr.y)) - 0.044) * 0.85;',

    '  float d = smin(outerPetals, innerPetals, 0.09);',
    '  d = smin(d, core, 0.08);',
    '  d = smin(d, stamens, 0.035);',
    '  return d;',
    '}',

    'vec3 calcNormal(vec3 p) {',
    '  const float h = 0.0022;',
    '  const vec2 k = vec2(1.0, -1.0);',
    '  return normalize(',
    '    k.xyy * mapFlower(p + k.xyy * h) +',
    '    k.yyx * mapFlower(p + k.yyx * h) +',
    '    k.yxy * mapFlower(p + k.yxy * h) +',
    '    k.xxx * mapFlower(p + k.xxx * h)',
    '  );',
    '}',

    'float calcAO(vec3 pos, vec3 nor) {',
    '  float occ = 0.0;',
    '  float sca = 1.0;',
    '  for (int i = 0; i < 4; i++) {',
    '    float hr = 0.03 + 0.09 * float(i);',
    '    float d = mapFlower(pos + nor * hr);',
    '    occ += (hr - d) * sca;',
    '    sca *= 0.65;',
    '  }',
    '  return clamp(1.0 - 2.2 * occ, 0.25, 1.0);',
    '}',

    'vec3 chromeStudioEnv(vec3 R) {',
    '  float y = R.y;',
    '  float horizon = smoothstep(-0.18, 0.16, y);',

    '  // Crisp high-contrast polished liquid silver + delicate sky reflections',
    '  vec3 deepGround = vec3(0.11, 0.15, 0.21);',
    '  vec3 silverMid  = vec3(0.76, 0.82, 0.89);',
    '  vec3 horizonBand = vec3(0.06, 0.09, 0.14);',
    '  vec3 skyBlue    = vec3(0.73, 0.90, 0.99);', // #BAE6FD
    '  vec3 cloudWhite = vec3(1.00, 1.00, 1.00);',

    '  vec3 col = mix(deepGround, silverMid, smoothstep(-0.85, -0.22, y));',
    '  col = mix(col, horizonBand, smoothstep(-0.22, -0.02, y) * (1.0 - smoothstep(-0.02, 0.12, y)));',
    '  col = mix(col, skyBlue, horizon);',
    '  col = mix(col, cloudWhite, smoothstep(0.18, 0.62, y));',

    '  // Studio softbox strips reflected cleanly across curved petals',
    '  float strip1 = smoothstep(0.55, 0.85, sin(R.x * 3.8 + R.z * 2.2 + u_time * 0.25));',
    '  col = mix(col, cloudWhite, strip1 * 0.42);',
    '  return col;',
    '}',

    'void main() {',
    '  vec3 ro = vec3(0.0, 1.48, 2.25);',
    '  vec3 ta = vec3(0.0, 0.08, 0.0);',
    '  vec3 ww = normalize(ta - ro);',
    '  vec3 uu = normalize(cross(ww, vec3(0.0, 1.0, 0.0)));',
    '  vec3 vv = cross(uu, ww);',
    '  vec3 rd = normalize(v_uv.x * uu + v_uv.y * vv + 1.72 * ww);',

    '  // Bounding sphere early reject for clean speed',
    '  float b = dot(ro, rd);',
    '  float c = dot(ro, ro) - 1.52 * 1.52;',
    '  if (b * b - c < 0.0) {',
    '    gl_FragColor = vec4(0.0);',
    '    return;',
    '  }',

    '  float t = 1.0;',
    '  float hit = 0.0;',
    '  for (int i = 0; i < 64; i++) {',
    '    vec3 p = ro + rd * t;',
    '    float d = mapFlower(p);',
    '    if (d < 0.0018) {',
    '      hit = 1.0;',
    '      break;',
    '    }',
    '    if (t > 4.6) break;',
    '    t += d;',
    '  }',

    '  if (hit < 0.5) {',
    '    gl_FragColor = vec4(0.0);',
    '    return;',
    '  }',

    '  vec3 pos = ro + rd * t;',
    '  vec3 nor = calcNormal(pos);',
    '  vec3 V = -rd;',
    '  vec3 R = reflect(-V, nor);',
    '  float ao = calcAO(pos, nor);',

    '  vec3 col = chromeStudioEnv(R) * mix(0.58, 1.06, ao);',

    '  // Key studio specular highlights',
    '  vec3 L1 = normalize(vec3(0.65, 0.95, 0.75));',
    '  vec3 H1 = normalize(L1 + V);',
    '  float spec1 = pow(max(dot(nor, H1), 0.0), 42.0);',
    '  float specCore = pow(max(dot(nor, H1), 0.0), 120.0);',

    '  vec3 L2 = normalize(vec3(-0.8, 0.55, 0.45));',
    '  vec3 H2 = normalize(L2 + V);',
    '  float spec2 = pow(max(dot(nor, H2), 0.0), 28.0);',

    '  float fresnel = pow(1.0 - max(dot(nor, V), 0.0), 3.2);',
    '  col = mix(col, vec3(0.95, 0.98, 1.0), fresnel * 0.55);',
    '  col += vec3(1.0) * spec1 * 0.45;',
    '  col += vec3(1.0) * specCore * 0.75;',
    '  col += vec3(0.76, 0.91, 1.0) * spec2 * 0.28;',

    '  gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);',
    '}'
  ].join('\n');

  function compile(type, src) {
    var sh = gl.createShader(type);
    gl.shaderSource(sh, src);
    gl.compileShader(sh);
    if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
      gl.deleteShader(sh);
      return null;
    }
    return sh;
  }

  var vs = compile(gl.VERTEX_SHADER, VERTEX_SRC);
  var fs = compile(gl.FRAGMENT_SHADER, FRAGMENT_SRC);
  if (!vs || !fs) return;

  var program = gl.createProgram();
  gl.attachShader(program, vs);
  gl.attachShader(program, fs);
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return;

  gl.useProgram(program);

  var buf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(
    gl.ARRAY_BUFFER,
    new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]),
    gl.STATIC_DRAW
  );

  var posLoc = gl.getAttribLocation(program, 'a_pos');
  gl.enableVertexAttribArray(posLoc);
  gl.vertexAttribPointer(posLoc, 2, gl.FLOAT, false, 0, 0);

  var uTime = gl.getUniformLocation(program, 'u_time');
  var uPointer = gl.getUniformLocation(program, 'u_pointer');

  function resize() {
    var rect = canvas.getBoundingClientRect();
    var dpr = Math.min(window.devicePixelRatio || 1, 1.75);
    var w = Math.max(1, Math.floor(rect.width * dpr));
    var h = Math.max(1, Math.floor(rect.height * dpr));
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
      gl.viewport(0, 0, w, h);
    }
  }

  resize();
  window.addEventListener('resize', resize);

  var startTime = performance.now();
  function renderWebGL() {
    rafId = null;
    var elapsed = (performance.now() - startTime) * 0.001;

    pointer.sx += (pointer.nx - pointer.sx) * 0.06;
    pointer.sy += (pointer.ny - pointer.sy) * 0.06;

    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);

    gl.uniform1f(uTime, reducedMotion ? 0.65 : elapsed);
    gl.uniform2f(uPointer, pointer.sx, pointer.sy);

    gl.drawArrays(gl.TRIANGLES, 0, 6);

    if (isVisible && !reducedMotion) {
      rafId = requestAnimationFrame(renderWebGL);
    }
  }

  renderFn = renderWebGL;
  renderWebGL();
})();
