/* ==========================================================================
   AEROX LABS — Serene Baby Blue Sky & Drifting White Clouds Shader
   Calm painterly WebGL clouds with Canvas 2D fallback & gentle parallax
   ========================================================================== */

(function () {
  'use strict';

  var canvas = document.getElementById('sky-canvas');
  var heroSection = document.getElementById('hero');
  if (!canvas || !heroSection) return;

  var reducedMotion = window.matchMedia &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  var gl = canvas.getContext('webgl', {
    alpha: false,
    antialias: false,
    depth: false,
    stencil: false,
    powerPreference: 'high-performance'
  }) || canvas.getContext('experimental-webgl');

  var pointer = {
    x: 0.5,
    y: 0.5,
    tx: 0.5,
    ty: 0.5
  };

  var startTime = performance.now();
  var isHeroVisible = true;
  var rafId = null;
  var activeRender = null;

  window.addEventListener('pointermove', function (e) {
    if (!isHeroVisible) return;
    var rect = heroSection.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    var nx = (e.clientX - rect.left) / rect.width;
    var ny = 1.0 - (e.clientY - rect.top) / rect.height;
    pointer.tx = Math.min(Math.max(nx, 0.0), 1.0);
    pointer.ty = Math.min(Math.max(ny, 0.0), 1.0);
  }, { passive: true });

  if ('IntersectionObserver' in window) {
    var observer = new IntersectionObserver(function (entries) {
      for (var i = 0; i < entries.length; i++) {
        isHeroVisible = entries[i].isIntersecting;
      }
      if (isHeroVisible && !rafId && !reducedMotion && activeRender) {
        rafId = requestAnimationFrame(activeRender);
      }
    }, { threshold: 0.01 });
    observer.observe(heroSection);
  }

  // ------------------------------------------------------------------------
  // 2D Canvas Fallback: Delicate Baby Blue Sky & Fluffy White Clouds
  // ------------------------------------------------------------------------
  if (!gl) {
    var ctx2d = canvas.getContext('2d');
    if (!ctx2d) return;

    var clouds = [
      { x: 0.18, y: 0.28, rx: 220, ry: 68, speed: 0.008 },
      { x: 0.72, y: 0.24, rx: 250, ry: 74, speed: 0.006 },
      { x: 0.45, y: 0.62, rx: 280, ry: 80, speed: 0.005 },
      { x: 0.85, y: 0.68, rx: 210, ry: 64, speed: 0.007 }
    ];

    function resize2d() {
      var dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      canvas.width = Math.max(1, Math.floor(heroSection.clientWidth * dpr));
      canvas.height = Math.max(1, Math.floor(heroSection.clientHeight * dpr));
    }
    resize2d();
    window.addEventListener('resize', resize2d);

    var render2d = function () {
      rafId = null;
      var w = canvas.width;
      var h = canvas.height;
      var t = (performance.now() - startTime) * 0.001;

      pointer.x += (pointer.tx - pointer.x) * 0.04;
      pointer.y += (pointer.ty - pointer.y) * 0.04;

      var sky = ctx2d.createLinearGradient(0, 0, 0, h);
      sky.addColorStop(0.0, '#A9DCFA');
      sky.addColorStop(0.32, '#C9EBFF');
      sky.addColorStop(0.65, '#E6F5FF');
      sky.addColorStop(0.88, '#F6FBFF');
      sky.addColorStop(1.0, '#FFFFFF');
      ctx2d.fillStyle = sky;
      ctx2d.fillRect(0, 0, w, h);

      var px = (pointer.x - 0.5) * 32;
      var py = (pointer.y - 0.5) * 18;

      for (var i = 0; i < clouds.length; i++) {
        var c = clouds[i];
        var cx = ((c.x + (reducedMotion ? 0 : t * c.speed)) % 1.35 - 0.15) * w + px;
        var cy = c.y * h - py;
        var grad = ctx2d.createRadialGradient(cx, cy - c.ry * 0.15, c.ry * 0.2, cx, cy, c.rx);
        grad.addColorStop(0.0, 'rgba(255, 255, 255, 0.92)');
        grad.addColorStop(0.55, 'rgba(246, 251, 255, 0.6)');
        grad.addColorStop(1.0, 'rgba(255, 255, 255, 0)');
        ctx2d.fillStyle = grad;
        ctx2d.beginPath();
        ctx2d.ellipse(cx, cy, c.rx, c.ry, 0, 0, Math.PI * 2);
        ctx2d.fill();
      }

      if (isHeroVisible && !reducedMotion) {
        rafId = requestAnimationFrame(render2d);
      }
    };

    activeRender = render2d;
    render2d();
    return;
  }

  // ------------------------------------------------------------------------
  // WebGL Serene Sky & Soft White Clouds Shader
  // ------------------------------------------------------------------------
  var VERTEX_SRC = [
    'attribute vec2 a_pos;',
    'varying vec2 v_uv;',
    'void main() {',
    '  v_uv = a_pos * 0.5 + 0.5;',
    '  gl_Position = vec4(a_pos, 0.0, 1.0);',
    '}'
  ].join('\n');

  var FRAGMENT_SRC = [
    'precision highp float;',
    'varying vec2 v_uv;',
    'uniform vec2 u_resolution;',
    'uniform float u_time;',
    'uniform vec2 u_mouse;',

    'float hash21(vec2 p) {',
    '  p = fract(p * vec2(127.1, 311.7));',
    '  p += dot(p, p + 34.23);',
    '  return fract(p.x * p.y);',
    '}',

    'float noise(vec2 p) {',
    '  vec2 i = floor(p);',
    '  vec2 f = fract(p);',
    '  vec2 u = f * f * (3.0 - 2.0 * f);',
    '  float a = hash21(i);',
    '  float b = hash21(i + vec2(1.0, 0.0));',
    '  float c = hash21(i + vec2(0.0, 1.0));',
    '  float d = hash21(i + vec2(1.0, 1.0));',
    '  return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);',
    '}',

    'float fbm(vec2 p) {',
    '  float v = 0.0;',
    '  float a = 0.52;',
    '  mat2 rot = mat2(0.84, -0.54, 0.54, 0.84);',
    '  for (int i = 0; i < 4; i++) {',
    '    v += a * noise(p);',
    '    p = rot * p * 1.98 + vec2(11.3, 27.9);',
    '    a *= 0.48;',
    '  }',
    '  return v;',
    '}',

    'void main() {',
    '  float aspect = u_resolution.x / max(u_resolution.y, 1.0);',
    '  vec2 uv = v_uv;',
    '  vec2 parallax = (u_mouse - 0.5) * vec2(0.045, 0.025);',

    '  // Soft vertical baby-blue sky gradient fading seamlessly to white at bottom',
    '  vec3 cZenith  = vec3(0.663, 0.863, 0.980);', // #A9DCFA
    '  vec3 cUpper   = vec3(0.788, 0.922, 1.000);', // #C9EBFF
    '  vec3 cMid     = vec3(0.902, 0.961, 1.000);', // #E6F5FF
    '  vec3 cMist    = vec3(0.965, 0.984, 1.000);', // #F6FBFF
    '  vec3 cWhite   = vec3(1.000, 1.000, 1.000);', // #FFFFFF

    '  float y = uv.y;',
    '  vec3 sky = mix(cWhite, cMist, smoothstep(0.0, 0.16, y));',
    '  sky = mix(sky, cMid, smoothstep(0.14, 0.44, y));',
    '  sky = mix(sky, cUpper, smoothstep(0.40, 0.74, y));',
    '  sky = mix(sky, cZenith, smoothstep(0.70, 1.0, y));',

    '  // Airy, slow-drifting cumulus cloud layer 1 (distant soft wisps)',
    '  vec2 p1 = (uv - 0.5 + parallax * 0.55) * vec2(aspect * 1.35, 1.85);',
    '  p1.x -= u_time * 0.016;',
    '  p1.y += sin(u_time * 0.05) * 0.02;',
    '  float n1 = fbm(p1 + vec2(3.1, 1.7));',
    '  float cloud1 = smoothstep(0.46, 0.78, n1);',

    '  // Fluffy cloud layer 2 (closer sunlit clouds with delicate baby-blue underside)',
    '  vec2 p2 = (uv - 0.5 + parallax) * vec2(aspect * 1.15, 1.6);',
    '  p2.x -= u_time * 0.026;',
    '  float n2 = fbm(p2 + vec2(12.4, 6.2));',
    '  float n2Top = fbm(p2 + vec2(12.4, 6.2) - vec2(0.0, 0.10));',
    '  float cloud2 = smoothstep(0.48, 0.76, n2);',
    '  float shade = clamp((n2 - n2Top) * 2.4 + 0.55, 0.0, 1.0);',

    '  // Keep clouds light and airy across the middle & upper sky',
    '  float skyMask = smoothstep(0.05, 0.28, y);',
    '  vec3 cloudUnder = vec3(0.827, 0.925, 0.992);', // #D3ECFD
    '  vec3 cloudTop   = vec3(1.000, 1.000, 1.000);',
    '  vec3 cloudCol2  = mix(cloudUnder, cloudTop, smoothstep(0.25, 0.85, shade));',

    '  vec3 col = mix(sky, vec3(0.976, 0.992, 1.0), cloud1 * 0.58 * skyMask);',
    '  col = mix(col, cloudCol2, cloud2 * 0.86 * skyMask);',

    '  // Gentle soft white luminosity behind center title for effortless contrast',
    '  float centerGlow = exp(-length((uv - vec2(0.5, 0.52)) * vec2(1.0, 1.8)) * 1.75);',
    '  col = mix(col, cWhite, centerGlow * 0.24);',

    '  gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);',
    '}'
  ].join('\n');

  function compileShader(type, source) {
    var shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
      gl.deleteShader(shader);
      return null;
    }
    return shader;
  }

  var vs = compileShader(gl.VERTEX_SHADER, VERTEX_SRC);
  var fs = compileShader(gl.FRAGMENT_SHADER, FRAGMENT_SRC);
  if (!vs || !fs) return;

  var program = gl.createProgram();
  gl.attachShader(program, vs);
  gl.attachShader(program, fs);
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return;

  gl.useProgram(program);

  var buffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(
    gl.ARRAY_BUFFER,
    new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]),
    gl.STATIC_DRAW
  );

  var posLoc = gl.getAttribLocation(program, 'a_pos');
  gl.enableVertexAttribArray(posLoc);
  gl.vertexAttribPointer(posLoc, 2, gl.FLOAT, false, 0, 0);

  var uResolution = gl.getUniformLocation(program, 'u_resolution');
  var uTime = gl.getUniformLocation(program, 'u_time');
  var uMouse = gl.getUniformLocation(program, 'u_mouse');

  function resize() {
    var dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    var width = Math.max(1, Math.floor(heroSection.clientWidth * dpr));
    var height = Math.max(1, Math.floor(heroSection.clientHeight * dpr));
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width;
      canvas.height = height;
      gl.viewport(0, 0, width, height);
    }
  }

  resize();
  var resizeTimer = null;
  window.addEventListener('resize', function () {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(resize, 90);
  });

  function renderFrame() {
    rafId = null;
    var elapsed = (performance.now() - startTime) * 0.001;

    pointer.x += (pointer.tx - pointer.x) * 0.045;
    pointer.y += (pointer.ty - pointer.y) * 0.045;

    gl.uniform2f(uResolution, canvas.width, canvas.height);
    gl.uniform1f(uTime, reducedMotion ? 2.0 : elapsed);
    gl.uniform2f(uMouse, pointer.x, pointer.y);

    gl.drawArrays(gl.TRIANGLES, 0, 6);

    if (isHeroVisible && !reducedMotion) {
      rafId = requestAnimationFrame(renderFrame);
    }
  }

  activeRender = renderFrame;
  renderFrame();
})();
