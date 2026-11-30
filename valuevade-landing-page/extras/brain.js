/* Valuevade landing page: the particle brain.
   A brain is built procedurally (signed-distance lobes, noise-traced sulci, folia on the cerebellum),
   sampled into ~90k points in a worker, and drawn with WebGL as ink stipple on the light canvas.
   It assembles from dust on load, parts around the pointer, and disintegrates as the page scrolls.
   No dependencies. Exposes window.VVBrain.create(canvas, options). */
(function () {
  'use strict';

  /* ------------------------------------------------------------------ */
  /* Generator. Runs inside a worker (Blob URL, so file:// works too).   */
  /* ------------------------------------------------------------------ */
  function brainGenerator(isWorker) {
    function mulberry32(a) {
      return function () {
        a |= 0; a = (a + 0x6D2B79F5) | 0;
        var t = Math.imul(a ^ (a >>> 15), 1 | a);
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
      };
    }

    // 3D simplex noise (after Stefan Gustavson, public domain), seeded.
    function makeNoise(seed) {
      var g = [1,1,0,-1,1,0,1,-1,0,-1,-1,0,1,0,1,-1,0,1,1,0,-1,-1,0,-1,0,1,1,0,-1,1,0,1,-1,0,-1,-1];
      var p = new Uint8Array(256), perm = new Uint8Array(512), pm = new Uint8Array(512);
      var r = mulberry32(seed), i, j, t;
      for (i = 0; i < 256; i++) p[i] = i;
      for (i = 255; i > 0; i--) { j = Math.floor(r() * (i + 1)); t = p[i]; p[i] = p[j]; p[j] = t; }
      for (i = 0; i < 512; i++) { perm[i] = p[i & 255]; pm[i] = perm[i] % 12; }
      var F3 = 1 / 3, G3 = 1 / 6;
      return function (x, y, z) {
        var s = (x + y + z) * F3;
        var i = Math.floor(x + s), j = Math.floor(y + s), k = Math.floor(z + s);
        var t = (i + j + k) * G3;
        var x0 = x - (i - t), y0 = y - (j - t), z0 = z - (k - t);
        var i1, j1, k1, i2, j2, k2;
        if (x0 >= y0) {
          if (y0 >= z0) { i1 = 1; j1 = 0; k1 = 0; i2 = 1; j2 = 1; k2 = 0; }
          else if (x0 >= z0) { i1 = 1; j1 = 0; k1 = 0; i2 = 1; j2 = 0; k2 = 1; }
          else { i1 = 0; j1 = 0; k1 = 1; i2 = 1; j2 = 0; k2 = 1; }
        } else {
          if (y0 < z0) { i1 = 0; j1 = 0; k1 = 1; i2 = 0; j2 = 1; k2 = 1; }
          else if (x0 < z0) { i1 = 0; j1 = 1; k1 = 0; i2 = 0; j2 = 1; k2 = 1; }
          else { i1 = 0; j1 = 1; k1 = 0; i2 = 1; j2 = 1; k2 = 0; }
        }
        var x1 = x0 - i1 + G3, y1 = y0 - j1 + G3, z1 = z0 - k1 + G3;
        var x2 = x0 - i2 + 2 * G3, y2 = y0 - j2 + 2 * G3, z2 = z0 - k2 + 2 * G3;
        var x3 = x0 - 1 + 3 * G3, y3 = y0 - 1 + 3 * G3, z3 = z0 - 1 + 3 * G3;
        var ii = i & 255, jj = j & 255, kk = k & 255, n = 0, gi, tt;
        tt = 0.6 - x0 * x0 - y0 * y0 - z0 * z0;
        if (tt > 0) { gi = pm[ii + perm[jj + perm[kk]]] * 3; tt *= tt; n += tt * tt * (g[gi] * x0 + g[gi + 1] * y0 + g[gi + 2] * z0); }
        tt = 0.6 - x1 * x1 - y1 * y1 - z1 * z1;
        if (tt > 0) { gi = pm[ii + i1 + perm[jj + j1 + perm[kk + k1]]] * 3; tt *= tt; n += tt * tt * (g[gi] * x1 + g[gi + 1] * y1 + g[gi + 2] * z1); }
        tt = 0.6 - x2 * x2 - y2 * y2 - z2 * z2;
        if (tt > 0) { gi = pm[ii + i2 + perm[jj + j2 + perm[kk + k2]]] * 3; tt *= tt; n += tt * tt * (g[gi] * x2 + g[gi + 1] * y2 + g[gi + 2] * z2); }
        tt = 0.6 - x3 * x3 - y3 * y3 - z3 * z3;
        if (tt > 0) { gi = pm[ii + 1 + perm[jj + 1 + perm[kk + 1]]] * 3; tt *= tt; n += tt * tt * (g[gi] * x3 + g[gi + 1] * y3 + g[gi + 2] * z3); }
        return 32 * n;
      };
    }

    function smin(a, b, k) { var h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * 0.25; }
    function smax(a, b, k) { return -smin(-a, -b, k); }
    function sstep(a, b, x) { var t = (x - a) / (b - a); t = t < 0 ? 0 : t > 1 ? 1 : t; return t * t * (3 - 2 * t); }
    // Ellipsoid distance (approximate, after Inigo Quilez). c = [cx, cy, cz, rx, ry, rz]
    function sdE(x, y, z, c) {
      var X = (x - c[0]) / c[3], Y = (y - c[1]) / c[4], Z = (z - c[2]) / c[5];
      var k0 = Math.sqrt(X * X + Y * Y + Z * Z);
      var X2 = X / c[3], Y2 = Y / c[4], Z2 = Z / c[5];
      var k1 = Math.sqrt(X2 * X2 + Y2 * Y2 + Z2 * Z2);
      return k1 > 1e-9 ? k0 * (k0 - 1) / k1 : -0.2;
    }
    // Tapered capsule from a to b, radius r1 at a and r2 at b.
    function sdCap(x, y, z, a, b, r1, r2) {
      var bx = b[0] - a[0], by = b[1] - a[1], bz = b[2] - a[2];
      var px = x - a[0], py = y - a[1], pz = z - a[2];
      var h = (px * bx + py * by + pz * bz) / (bx * bx + by * by + bz * bz);
      h = h < 0 ? 0 : h > 1 ? 1 : h;
      var dx = px - bx * h, dy = py - by * h, dz = pz - bz * h;
      return Math.sqrt(dx * dx + dy * dy + dz * dz) - (r1 + (r2 - r1) * h);
    }

    function build(o) {
      var rand = mulberry32(o.seed || 20261130);
      var nA = makeNoise(101), nB = makeNoise(202), nC = makeNoise(303), nW = makeNoise(404), nS = makeNoise(505);

      // Lobes of one hemisphere (lateral axis is |z|). x: front (+) to back (−), y: up.
      var FR = [0.40, 0.13, 0.34, 0.60, 0.47, 0.36];   // frontal
      var PA = [-0.15, 0.17, 0.40, 0.64, 0.52, 0.42];  // parietal
      var OC = [-0.67, -0.02, 0.31, 0.39, 0.42, 0.31]; // occipital
      var TE = [0.03, -0.27, 0.45, 0.56, 0.255, 0.29]; // temporal
      var CB1 = [-0.55, -0.47, 0.24, 0.34, 0.205, 0.33]; // cerebellum, right
      var CB2 = [-0.55, -0.47, -0.24, 0.34, 0.205, 0.33]; // cerebellum, left
      var SA = [-0.20, -0.30, 0], SB = [-0.33, -1.02, 0]; // brainstem

      var dC = 0, dCb = 0, dSt = 0, dTe = 0, dRest = 0;
      function sdf(x, y, z) {
        var az = z < 0 ? -z : z;
        var fr = sdE(x, y, az, FR), pa = sdE(x, y, az, PA), oc = sdE(x, y, az, OC), te = sdE(x, y, az, TE);
        var rest = smin(smin(fr, pa, 0.22), oc, 0.2);
        var c = smin(rest, te, 0.06);
        c = smax(c, 0.035 - az, 0.05);
        var cb = smin(sdE(x, y, z, CB1), sdE(x, y, z, CB2), 0.14);
        var st = sdCap(x, y, z, SA, SB, 0.15, 0.10);
        dC = c; dCb = cb; dSt = st; dTe = te; dRest = rest;
        return smin(Math.min(c, cb), st, 0.04);
      }

      var P = [0, 0, 0], N = [0, 0, 0];
      // Newton steps onto the zero level; the last gradient is kept as the normal.
      function project(x, y, z) {
        var h = 0.0015, d = 0, gx = 0, gy = 0, gz = 0, g2;
        for (var it = 0; it < 4; it++) {
          d = sdf(x, y, z);
          gx = (sdf(x + h, y, z) - d) / h; gy = (sdf(x, y + h, z) - d) / h; gz = (sdf(x, y, z + h) - d) / h;
          g2 = gx * gx + gy * gy + gz * gz;
          if (g2 < 1e-8) return false;
          x -= d * gx / g2; y -= d * gy / g2; z -= d * gz / g2;
        }
        d = sdf(x, y, z); // also refreshes the lobe distances at the final point
        var gl = Math.sqrt(gx * gx + gy * gy + gz * gz);
        P[0] = x; P[1] = y; P[2] = z; N[0] = gx / gl; N[1] = gy / gl; N[2] = gz / gl;
        return Math.abs(d) < 0.003;
      }

      // Sulcus field: its zero lines become the folds. Orientation follows anatomy:
      // horizontal on the temporal lobe and the front of the frontal lobe, vertical around the central sulcus.
      function gyri(x, y, z, wT) {
        var az = z < 0 ? -z : z, off = z < 0 ? 37.1 : 0;
        var X = x + nW(x * 1.7 + off, y * 1.7, az * 1.7) * 0.085;
        var Y = y + nW(x * 1.7 + off + 19.3, y * 1.7, az * 1.7) * 0.085;
        var Z = az;
        var front = sstep(0.26, 0.55, X) * (1 - wT);
        var cen = sstep(-0.32, -0.08, X) * (1 - sstep(0.10, 0.32, X)) * (1 - wT);
        var iso = 1 - wT - front - cen; if (iso < 0) iso = 0;
        var n = 0;
        if (wT + front > 0.001) n += (wT + front) * nA(X * 2.7 + off, Y * 6.9, Z * 5.2);
        if (cen > 0.001) n += cen * nB(X * 7.2 + off, Y * 2.5, Z * 4.6);
        if (iso > 0.001) n += iso * nC(X * 5.6 + off, Y * 5.6, Z * 5.6);
        return n;
      }
      // Central sulcus: a long diagonal groove from the crown down towards the temporal lobe.
      function centralX(y, z) { return -0.07 + 0.40 * (0.60 - y) + 0.03 * nS(y * 5.0, z * 2.0, 3.3); }

      var total = o.line + o.base + o.cb + o.stem + o.dust;
      var pos = new Float32Array(total * 3), nor = new Float32Array(total * 3);
      var rnd = new Float32Array(total * 4), att = new Float32Array(total * 2);
      var n = 0, cLine = 0, cBase = 0, cCb = 0, cSt = 0, cDust = 0;
      function push(x, y, z, nx, ny, nz, type, shade) {
        if (n >= total) return;
        var i3 = n * 3, i4 = n * 4, i2 = n * 2;
        pos[i3] = x; pos[i3 + 1] = y; pos[i3 + 2] = z;
        nor[i3] = nx; nor[i3 + 1] = ny; nor[i3 + 2] = nz;
        rnd[i4] = rand(); rnd[i4 + 1] = rand(); rnd[i4 + 2] = rand(); rnd[i4 + 3] = rand();
        att[i2] = type; att[i2 + 1] = shade;
        n++;
      }

      var guard = 0, limit = total * 60;
      var lineShare = o.line / (o.line + o.base);
      while ((cLine < o.line || cBase < o.base || cCb < o.cb || cSt < o.stem) && guard++ < limit) {
        var x = -1.12 + rand() * 2.24, y = -1.08 + rand() * 1.86, z = -0.92 + rand() * 1.84;
        var d0 = sdf(x, y, z);
        if (d0 > 0.05 || d0 < -0.05) continue;
        if (!project(x, y, z)) continue;
        var px = P[0], py = P[1], pz = P[2], nx = N[0], ny = N[1], nz = N[2];
        var stem = dSt < 0.012 && dSt <= Math.min(dC, dCb) + 0.004;
        var cere = !stem && dCb <= dC;

        if (stem) {
          if (cSt >= o.stem) continue;
          var ang = Math.atan2(pz, px - (-0.20 + (py + 0.30) * 0.18));
          var sp = Math.abs(Math.sin(ang * 4.0 + py * 3.0));
          push(px, py, pz, nx, ny, nz, 3, sp < 0.35 ? 1 : 0.4);
          cSt++;
        } else if (cere) {
          if (cCb >= o.cb) continue;
          // Folia: fine parallel bands, snapped onto stripe centres.
          var ph = (py + 0.47) * 34 + nB(px * 2.6, py * 2.6, pz * 2.6) * 1.3;
          var target = Math.round(ph / Math.PI) * Math.PI;
          var dy = (target - ph) / 34;
          if (rand() < 0.78 && Math.abs(dy) < 0.05) {
            if (project(px, py + dy, pz)) {
              var inset = 0.006 + rand() * 0.006;
              push(P[0] - N[0] * inset, P[1] - N[1] * inset, P[2] - N[2] * inset, N[0], N[1], N[2], 2, 1);
              cCb++;
            }
          } else {
            push(px, py, pz, nx, ny, nz, 0, 0.25);
            cCb++;
          }
        } else {
          var az = pz < 0 ? -pz : pz;
          var wT = sstep(-0.025, 0.025, dRest - dTe);
          var lateral = az > 0.12;
          // Sylvian fissure: the crease where the temporal lobe meets the rest.
          if (lateral && Math.abs(dTe - dRest) < 0.01 && py > -0.32 && cLine < o.line && rand() < 0.9) {
            push(px - nx * 0.018, py - ny * 0.018, pz - nz * 0.018, nx, ny, nz, 1, 1);
            cLine++;
            continue;
          }
          // Central sulcus.
          var cx = centralX(py, pz);
          if (lateral && wT < 0.5 && py > -0.05 && Math.abs(px - cx) < 0.035 && cLine < o.line && rand() < 0.85) {
            if (project(cx, py, pz)) {
              push(P[0] - N[0] * 0.02, P[1] - N[1] * 0.02, P[2] - N[2] * 0.02, N[0], N[1], N[2], 1, 1);
              cLine++;
            }
            continue;
          }
          var g = gyri(px, py, pz, wT);
          var wantLine = cLine < o.line && (cBase >= o.base || rand() < lineShare);
          if (wantLine) {
            // Snap along the surface onto the nearest zero line of the sulcus field.
            var e = 0.004;
            var gx = (gyri(px + e, py, pz, wT) - g) / e, gy = (gyri(px, py + e, pz, wT) - g) / e, gz = (gyri(px, py, pz + e, wT) - g) / e;
            var dn = gx * nx + gy * ny + gz * nz;
            var tx = gx - dn * nx, ty = gy - dn * ny, tz = gz - dn * nz;
            var t2 = tx * tx + ty * ty + tz * tz;
            if (t2 < 1e-6) continue;
            var move = Math.abs(g) / Math.sqrt(t2);
            if (move > 0.07) continue;
            var s = g / t2;
            if (!project(px - tx * s, py - ty * s, pz - tz * s)) continue;
            var depth = 0.012 + rand() * 0.012;
            push(P[0] - N[0] * depth, P[1] - N[1] * depth, P[2] - N[2] * depth, N[0], N[1], N[2], 1, 1);
            cLine++;
          } else if (cBase < o.base) {
            var crest = sstep(0.02, 0.4, g < 0 ? -g : g);
            var sink = 0.02 * (1 - crest);
            push(px - nx * sink, py - ny * sink, pz - nz * sink, nx, ny, nz, 0, crest);
            cBase++;
          }
        }
      }

      // Ambient dust around the brain.
      guard = 0;
      while (cDust < o.dust && guard++ < o.dust * 50) {
        var dx = -2.1 + rand() * 4.2, dy2 = -1.5 + rand() * 2.8, dz = -1.4 + rand() * 2.8;
        if (sdf(dx, dy2, dz) < 0.16) continue;
        var dl = Math.sqrt(dx * dx + dy2 * dy2 + dz * dz) || 1;
        push(dx, dy2, dz, dx / dl, dy2 / dl, dz / dl, 4, 0);
        cDust++;
      }

      return {
        count: n,
        pos: pos.subarray(0, n * 3), nor: nor.subarray(0, n * 3),
        rnd: rnd.subarray(0, n * 4), att: att.subarray(0, n * 2),
        stats: { line: cLine, base: cBase, cb: cCb, stem: cSt, dust: cDust }
      };
    }

    if (isWorker) {
      self.onmessage = function (ev) {
        var t0 = Date.now();
        var r = build(ev.data);
        // Copy to fresh buffers so they can be transferred whole.
        var out = { count: r.count, ms: Date.now() - t0, stats: r.stats,
          pos: new Float32Array(r.pos), nor: new Float32Array(r.nor), rnd: new Float32Array(r.rnd), att: new Float32Array(r.att) };
        self.postMessage(out, [out.pos.buffer, out.nor.buffer, out.rnd.buffer, out.att.buffer]);
      };
    }
    return build;
  }

  function generate(opts) {
    return new Promise(function (resolve) {
      var done = false;
      try {
        var src = '(' + brainGenerator.toString() + ')(true);';
        var url = URL.createObjectURL(new Blob([src], { type: 'text/javascript' }));
        var w = new Worker(url);
        w.onmessage = function (e) { done = true; w.terminate(); URL.revokeObjectURL(url); resolve(e.data); };
        w.onerror = function () { if (!done) { done = true; resolve(brainGenerator(false)(opts)); } };
        w.postMessage(opts);
      } catch (err) {
        resolve(brainGenerator(false)(opts));
      }
    });
  }

  /* ------------------------------------------------------------------ */
  /* Renderer                                                            */
  /* ------------------------------------------------------------------ */
  var NOISE_GLSL = [
    // webgl-noise, simplex 3D (Ashima Arts / Ian McEwan, MIT)
    'vec3 mod289(vec3 x){return x-floor(x*(1.0/289.0))*289.0;}',
    'vec4 mod289(vec4 x){return x-floor(x*(1.0/289.0))*289.0;}',
    'vec4 permute(vec4 x){return mod289(((x*34.0)+1.0)*x);}',
    'vec4 taylorInvSqrt(vec4 r){return 1.79284291400159-0.85373472095314*r;}',
    'float snoise(vec3 v){',
    ' const vec2 C=vec2(1.0/6.0,1.0/3.0); const vec4 D=vec4(0.0,0.5,1.0,2.0);',
    ' vec3 i=floor(v+dot(v,C.yyy)); vec3 x0=v-i+dot(i,C.xxx);',
    ' vec3 g=step(x0.yzx,x0.xyz); vec3 l=1.0-g; vec3 i1=min(g.xyz,l.zxy); vec3 i2=max(g.xyz,l.zxy);',
    ' vec3 x1=x0-i1+C.xxx; vec3 x2=x0-i2+C.yyy; vec3 x3=x0-D.yyy;',
    ' i=mod289(i);',
    ' vec4 p=permute(permute(permute(i.z+vec4(0.0,i1.z,i2.z,1.0))+i.y+vec4(0.0,i1.y,i2.y,1.0))+i.x+vec4(0.0,i1.x,i2.x,1.0));',
    ' float n_=0.142857142857; vec3 ns=n_*D.wyz-D.xzx;',
    ' vec4 j=p-49.0*floor(p*ns.z*ns.z); vec4 x_=floor(j*ns.z); vec4 y_=floor(j-7.0*x_);',
    ' vec4 x=x_*ns.x+ns.yyyy; vec4 y=y_*ns.x+ns.yyyy; vec4 h=1.0-abs(x)-abs(y);',
    ' vec4 b0=vec4(x.xy,y.xy); vec4 b1=vec4(x.zw,y.zw);',
    ' vec4 s0=floor(b0)*2.0+1.0; vec4 s1=floor(b1)*2.0+1.0; vec4 sh=-step(h,vec4(0.0));',
    ' vec4 a0=b0.xzyw+s0.xzyw*sh.xxyy; vec4 a1=b1.xzyw+s1.xzyw*sh.zzww;',
    ' vec3 p0=vec3(a0.xy,h.x); vec3 p1=vec3(a0.zw,h.y); vec3 p2=vec3(a1.xy,h.z); vec3 p3=vec3(a1.zw,h.w);',
    ' vec4 norm=taylorInvSqrt(vec4(dot(p0,p0),dot(p1,p1),dot(p2,p2),dot(p3,p3)));',
    ' p0*=norm.x; p1*=norm.y; p2*=norm.z; p3*=norm.w;',
    ' vec4 m=max(0.6-vec4(dot(x0,x0),dot(x1,x1),dot(x2,x2),dot(x3,x3)),0.0); m=m*m;',
    ' return 42.0*dot(m*m,vec4(dot(p0,x0),dot(p1,x1),dot(p2,x2),dot(p3,x3)));',
    '}'
  ].join('\n');

  var VS = [
    'precision highp float;',
    'attribute vec3 aPos; attribute vec3 aNor; attribute vec4 aRnd; attribute vec2 aAtt;',
    'uniform mat3 uRot; uniform float uScale; uniform vec2 uCenter; uniform float uCam; uniform float uFocal; uniform float uAspect;',
    'uniform float uTime; uniform float uDiss; uniform vec3 uMouse; uniform float uPx; uniform float uAlpha;',
    'uniform vec4 uPulse0; uniform vec4 uPulse1; uniform vec4 uPulse2;',
    'uniform vec3 uInk; uniform vec3 uBlue; uniform float uOcc;',
    'varying vec4 vCol;',
    NOISE_GLSL,
    'float ring(vec4 P, vec3 p){ float t=uTime-P.w; if(t<0.0) return 0.0; float r=t*0.55; float d=distance(p,P.xyz);',
    '  return (1.0-smoothstep(0.0,0.055,abs(d-r)))*(1.0-smoothstep(0.35,1.25,r)); }',
    'void main(){',
    '  float type=aAtt.x; float shade=aAtt.y;',
    '  vec3 p=aPos;',
    '  if(type>3.5){ p+=0.05*vec3(sin(uTime*0.13+aRnd.x*6.283),sin(uTime*0.11+aRnd.y*6.283),sin(uTime*0.09+aRnd.z*6.283)); }',
    '  else { p+=aNor*sin(uTime*0.8+aRnd.x*6.283)*0.0035; }',
    '  vec3 r=uRot*p; vec3 nv=uRot*aNor;',
    // Disintegration: a ragged front sweeps from the right; released grains blow right and up.
    '  float rel=clamp((1.1-r.x)/2.2,0.0,1.0)*0.8+snoise(p*2.1+4.7)*0.11+aRnd.y*0.07;',
    '  float edge=uDiss*1.95-0.3;',
    '  float age=clamp((edge-rel)/0.38,0.0,1.0);',
    '  float pre=(1.0-smoothstep(0.0,0.06,rel-edge))*(1.0-step(0.0001,age));',
    '  if(age>0.0){',
    '    vec3 tp=r*1.25+vec3(0.0,uTime*0.1,aRnd.z*3.0);',
    '    vec3 turb=vec3(snoise(tp),snoise(tp+17.3),snoise(tp+41.9));',
    '    r+=vec3(1.0,0.45,0.3)*age*age*(1.0+aRnd.w*1.7)+turb*age*(0.25+0.4*aRnd.x);',
    '  }',
    '  vec3 w=r*uScale; float vz=uCam-w.z;',
    '  float vzd=vz+uOcc*0.055*uScale;',
    '  float zn=(vzd-0.1)/19.9*2.0-1.0;',
    '  vec4 clip=vec4(w.x*uFocal/uAspect+uCenter.x*vz, w.y*uFocal+uCenter.y*vz, zn*vz, vz);',
    // Pointer: grains part around it.
    '  vec2 ndc=clip.xy/clip.w; vec2 dm=(ndc-uMouse.xy)*vec2(uAspect,1.0); float dist=length(dm);',
    '  float infl=(1.0-smoothstep(0.0,0.2,dist))*uMouse.z*(1.0-step(3.5,type));',
    '  vec2 dir=dm/max(dist,0.0001);',
    '  vec2 off=(dir*(0.04+aRnd.x*0.08)+vec2(-dir.y,dir.x)*(aRnd.y-0.5)*0.06)*infl;',
    '  clip.xy+=off*vec2(1.0/uAspect,1.0)*clip.w;',
    '  gl_Position=clip;',
    '  float facing=smoothstep(-0.4,0.5,nv.z); float depth=smoothstep(-1.1,0.9,r.z);',
    '  float a; float sz;',
    '  if(type<0.5){ a=0.18+0.20*shade; sz=0.85; }',
    '  else if(type<1.5){ a=0.82; sz=1.0; }',
    '  else if(type<2.5){ a=0.74; sz=0.9; }',
    '  else if(type<3.5){ a=0.16+0.22*shade; sz=0.9; }',
    '  else { a=0.12; sz=0.9; facing=1.0; depth=1.0; }',
    '  a*=mix(0.12,1.0,facing)*mix(0.5,1.0,depth);',
    '  float sig=0.0;',
    '  if(type>0.5&&type<2.5){ sig=ring(uPulse0,aPos)+ring(uPulse1,aPos)+ring(uPulse2,aPos); }',
    '  float burst=smoothstep(0.0,0.04,age)*(1.0-smoothstep(0.08,0.36,age))*0.85;',
    '  float glow=clamp(max(max(pre,burst),max(sig*facing,infl*0.9)),0.0,1.0);',
    '  vec3 col=mix(uInk,uBlue,glow);',
    '  if(aRnd.z>0.972&&type>0.5&&type<1.5){ col=uBlue; }',
    '  a=mix(a,max(a,0.85*max(facing,0.35)),glow*0.8);',
    '  a*=pow(1.0-age,1.5)*uAlpha;',
    '  gl_PointSize=uPx*sz*(0.8+aRnd.x*0.45)*(1.0+age*0.5)*(uCam/vz);',
    '  if(uOcc>0.5){ gl_PointSize=(type<0.5||type>2.5)?uPx*4.2*(uCam/vz):uPx*2.6*(uCam/vz); if(age>0.01||type>3.5||infl>0.3) gl_Position=vec4(3.0,3.0,3.0,1.0); }',
    '  vCol=vec4(col,a);',
    '}'
  ].join('\n');

  var FS = [
    'precision mediump float;',
    'varying vec4 vCol;',
    'void main(){',
    '  vec2 c=gl_PointCoord*2.0-1.0; float r2=dot(c,c);',
    '  if(r2>1.0) discard;',
    '  float a=vCol.a*(1.0-smoothstep(0.5,1.0,r2));',
    '  gl_FragColor=vec4(vCol.rgb*a,a);',
    '}'
  ].join('\n');

  function hexToRgb(h) {
    h = h.replace('#', '');
    return [parseInt(h.slice(0, 2), 16) / 255, parseInt(h.slice(2, 4), 16) / 255, parseInt(h.slice(4, 6), 16) / 255];
  }
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function easeOutCubic(t) { return 1 - Math.pow(1 - t, 3); }

  function defaultLayout(w, h) {
    // Wide: brain sits right of centre, beside the headline. Narrow: above it.
    if (w >= 900 && w / h > 1.05) {
      var size = Math.min(w * 0.47, h * 1.02);
      return { cx: 0.36, cy: 0.04, size: size };
    }
    if (w >= 640) return { cx: 0.0, cy: 0.30, size: Math.min(w * 0.74, h * 0.62) };
    return { cx: 0.0, cy: 0.36, size: Math.min(w * 0.98, h * 0.52) };
  }

  function create(canvas, options) {
    options = options || {};
    var gl = canvas.getContext('webgl', { alpha: true, antialias: false, premultipliedAlpha: true, depth: true, stencil: false, powerPreference: 'high-performance' }) ||
             canvas.getContext('experimental-webgl');
    if (!gl) return null;

    var mobile = Math.min(window.innerWidth, window.innerHeight) < 640 || /Mobi|Android/i.test(navigator.userAgent);
    var counts = options.counts || (mobile
      ? { line: 26000, base: 13000, cb: 5200, stem: 1400, dust: 700 }
      : { line: 52000, base: 26000, cb: 9500, stem: 2600, dust: 1500 });
    var layoutFn = options.layout || defaultLayout;
    var reduced = !!options.reducedMotion;

    function sh(type, src) {
      var s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) { console.error(gl.getShaderInfoLog(s)); return null; }
      return s;
    }
    var prog = gl.createProgram();
    gl.attachShader(prog, sh(gl.VERTEX_SHADER, VS));
    gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FS));
    gl.bindAttribLocation(prog, 0, 'aPos'); gl.bindAttribLocation(prog, 1, 'aNor');
    gl.bindAttribLocation(prog, 2, 'aRnd'); gl.bindAttribLocation(prog, 3, 'aAtt');
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) { console.error(gl.getProgramInfoLog(prog)); return null; }
    gl.useProgram(prog);
    var U = {};
    ['uRot', 'uScale', 'uCenter', 'uCam', 'uFocal', 'uAspect', 'uTime', 'uDiss', 'uMouse', 'uPx', 'uAlpha',
     'uPulse0', 'uPulse1', 'uPulse2', 'uInk', 'uBlue', 'uOcc'].forEach(function (k) { U[k] = gl.getUniformLocation(prog, k); });

    var ink = hexToRgb(options.ink || '#1B2452'), blue = hexToRgb(options.blue || '#3B46F2');
    gl.uniform3fv(U.uInk, ink); gl.uniform3fv(U.uBlue, blue);
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.enable(gl.DEPTH_TEST);

    var CAM = 6.0, FOV = 30 * Math.PI / 180, FOCAL = 1 / Math.tan(FOV / 2);
    // The camera as last drawn, so the page can pin HTML to points on the surface.
    var cam = { yaw: options.yaw != null ? options.yaw : Math.PI + 0.42, pitch: options.pitch != null ? options.pitch : 0.30, scale: 0, diss: 1 };
    var count = 0, bufs = [], linePts = null, attRef = null;
    var W = 0, H = 0, dpr = 1, lay = null;
    var state = {
      t0: performance.now(), intro: reduced ? 0 : 1, introStart: 0, ready: false,
      diss: 0, alpha: 1, visible: true, running: false,
      mx: 0, my: 0, tmx: 2, tmy: 2, px: 0, py: 0, tpx: 0, tpy: 0, force: 0, tforce: 0, lastMove: 0,
      yawM: 0, pitchM: 0, pulses: [[0, 0, 0, -99], [0, 0, 0, -99], [0, 0, 0, -99]], pulseIdx: 0, nextPulse: 0.8
    };

    function resize() {
      var r = canvas.getBoundingClientRect();
      dpr = Math.min(window.devicePixelRatio || 1, mobile ? 1.75 : 2);
      W = Math.max(1, Math.round(r.width)); H = Math.max(1, Math.round(r.height));
      canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
      gl.viewport(0, 0, canvas.width, canvas.height);
      lay = layoutFn(W, H);
    }

    function upload(data) {
      count = data.count;
      var attrs = [[data.pos, 3], [data.nor, 3], [data.rnd, 4], [data.att, 2]];
      attrs.forEach(function (a, i) {
        var b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b);
        gl.bufferData(gl.ARRAY_BUFFER, a[0], gl.STATIC_DRAW);
        gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, a[1], gl.FLOAT, false, 0, 0);
        bufs.push(b);
      });
      attRef = data.att;
      // Keep a few line points to seed the "signal" pulses.
      var idx = [];
      for (var i = 0; i < count; i += 7) if (data.att[i * 2] === 1) idx.push(i);
      linePts = { pos: data.pos, idx: idx };
    }

    function rotMat(yaw, pitch) {
      var cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch);
      // R = Rx(pitch) * Ry(yaw), column-major
      return new Float32Array([
        cy, sp * sy, -cp * sy,
        0, cp, sp,
        sy, -sp * cy, cp * cy
      ]);
    }

    function firePulse(t) {
      if (!linePts || !linePts.idx.length) return;
      var i = linePts.idx[Math.floor(Math.random() * linePts.idx.length)];
      var slot = state.pulses[state.pulseIdx];
      slot[0] = linePts.pos[i * 3]; slot[1] = linePts.pos[i * 3 + 1]; slot[2] = linePts.pos[i * 3 + 2]; slot[3] = t;
      state.pulseIdx = (state.pulseIdx + 1) % 3;
    }

    function frame(now) {
      if (!state.running) return;
      requestAnimationFrame(frame);
      if (!state.visible || !state.ready) return;
      var t = (now - state.t0) / 1000;

      // Intro: reverse disintegration, dust gathers into the brain.
      if (state.intro > 0 && !reduced) {
        var k = clamp((now - state.introStart) / 2600, 0, 1);
        state.intro = 1 - easeOutCubic(k);
      }
      var diss = Math.max(state.diss, state.intro);
      if (diss >= 0.999 && state.intro === 0) { cam.diss = 1; gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); return; }

      // Pointer smoothing; the force fades when the pointer rests.
      state.mx += (state.tmx - state.mx) * 0.12; state.my += (state.tmy - state.my) * 0.12;
      if (now - state.lastMove > 140) state.tforce *= 0.94;
      state.force += (state.tforce - state.force) * 0.08;
      state.px += (state.tpx - state.px) * 0.05; state.py += (state.tpy - state.py) * 0.05;
      state.yawM = state.px * 0.2;
      state.pitchM = -state.py * 0.09;

      if (!reduced && t > state.nextPulse) { firePulse(t); state.nextPulse = t + 0.9 + Math.random() * 1.4; }

      var sway = reduced ? 0 : Math.sin(t * 0.09) * 0.38;
      var yaw = (options.yaw != null ? options.yaw : Math.PI + 0.42) + sway + state.yawM + diss * 0.5;
      var pitch = (options.pitch != null ? options.pitch : 0.30) + state.pitchM;

      var aspect = W / H;
      var pxPerUnit = (FOCAL / CAM) * (H / 2);
      var scale = lay.size / (2.15 * pxPerUnit);
      var px = (options.pointSize || 1.9) * dpr * Math.pow(lay.size / 620, 0.35);
      cam.yaw = yaw; cam.pitch = pitch; cam.scale = scale; cam.diss = diss;

      gl.clearColor(0, 0, 0, 0); gl.clearDepth(1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.useProgram(prog);
      gl.uniformMatrix3fv(U.uRot, false, rotMat(yaw, pitch));
      gl.uniform1f(U.uScale, scale);
      gl.uniform2f(U.uCenter, lay.cx, lay.cy);
      gl.uniform1f(U.uCam, CAM); gl.uniform1f(U.uFocal, FOCAL); gl.uniform1f(U.uAspect, aspect);
      gl.uniform1f(U.uTime, t); gl.uniform1f(U.uDiss, diss);
      gl.uniform3f(U.uMouse, state.mx, state.my, reduced ? 0 : state.force);
      gl.uniform1f(U.uPx, px); gl.uniform1f(U.uAlpha, state.alpha);
      gl.uniform4fv(U.uPulse0, state.pulses[0]); gl.uniform4fv(U.uPulse1, state.pulses[1]); gl.uniform4fv(U.uPulse2, state.pulses[2]);
      // Pass 1 writes a solid depth shell (enlarged grains), pass 2 draws only what is in front of it.
      gl.colorMask(false, false, false, false); gl.depthMask(true); gl.depthFunc(gl.LESS);
      gl.uniform1f(U.uOcc, 1); gl.drawArrays(gl.POINTS, 0, count);
      gl.colorMask(true, true, true, true); gl.depthMask(false); gl.depthFunc(gl.LEQUAL);
      gl.uniform1f(U.uOcc, 0); gl.drawArrays(gl.POINTS, 0, count);
      if (options.onFrame) options.onFrame(diss);
    }

    resize();
    window.addEventListener('resize', resize);

    var api = {
      ready: null,
      setDissolve: function (v) { state.diss = clamp(v, 0, 1); },
      setAlpha: function (v) { state.alpha = clamp(v, 0, 1); },
      setVisible: function (v) { state.visible = !!v; },
      setPointer: function (clientX, clientY, inside) {
        var r = canvas.getBoundingClientRect();
        var nx = ((clientX - r.left) / r.width) * 2 - 1, ny = -(((clientY - r.top) / r.height) * 2 - 1);
        if (inside) {
          var dx = nx - state.tmx, dy = ny - state.tmy;
          var speed = Math.sqrt(dx * dx + dy * dy);
          state.tmx = nx; state.tmy = ny; state.tpx = nx; state.tpy = ny; state.lastMove = performance.now();
          state.tforce = Math.min(1, Math.max(state.tforce, 0.35 + speed * 6));
        } else { state.tforce = 0; state.tpx = 0; state.tpy = 0; }
      },
      // Where a model-space point lands on the canvas (CSS px), using the camera of the last frame,
      // and how squarely its surface faces the viewer (1 = straight on, below 0 = turned away).
      project: function (x, y, z, nx, ny, nz) {
        if (!lay || !cam.scale) return null;
        var cy = Math.cos(cam.yaw), sy = Math.sin(cam.yaw), cp = Math.cos(cam.pitch), sp = Math.sin(cam.pitch);
        var wx = (cy * x + sy * z) * cam.scale;
        var wy = (sp * sy * x + cp * y - sp * cy * z) * cam.scale;
        var wz = (-cp * sy * x + sp * y + cp * cy * z) * cam.scale;
        var vz = CAM - wz;
        var ndx = wx * FOCAL / (W / H) / vz + lay.cx, ndy = wy * FOCAL / vz + lay.cy;
        var facing = nx == null ? 1 : (-cp * sy * nx + sp * ny + cp * cy * nz);
        return { x: (ndx + 1) / 2 * W, y: (1 - ndy) / 2 * H, facing: facing, diss: cam.diss };
      },
      // Screen-space bounds of the model's body (not the dust) over the whole sway, in px from the layout
      // centre, for a given layout size and canvas height. The page uses it to fit the brain exactly
      // between the headline and the foot rule, and to size the column it sits in.
      extent: function (size, canvasH) {
        if (!linePts || !attRef) return null;
        var pos = linePts.pos, n = pos.length / 3;
        var scale = size / (2.15 * (FOCAL / CAM) * (canvasH / 2)), k = scale * FOCAL * (canvasH / 2);
        var y0 = options.yaw != null ? options.yaw : Math.PI + 0.42;
        var yaws = reduced ? [y0] : [y0 - 0.38, y0, y0 + 0.38];
        var cp = Math.cos(cam.pitch), sp = Math.sin(cam.pitch);
        var l = 1e9, r = -1e9, t = 1e9, b = -1e9;
        for (var yi = 0; yi < yaws.length; yi++) {
          var cy = Math.cos(yaws[yi]), sy = Math.sin(yaws[yi]);
          for (var i = 0; i < n; i += 3) {
            if (attRef[i * 2] > 3.5) continue;   // dust
            var x = pos[i * 3], y = pos[i * 3 + 1], z = pos[i * 3 + 2];
            var wx = cy * x + sy * z, wy = sp * sy * x + cp * y - sp * cy * z, wz = -cp * sy * x + sp * y + cp * cy * z;
            var f = k / (CAM - wz * scale), ox = wx * f, oy = -wy * f;
            if (ox < l) l = ox; if (ox > r) r = ox; if (oy < t) t = oy; if (oy > b) b = oy;
          }
        }
        return { l: l, r: r, t: t, b: b };
      },
      // Send a blue signal out along the folds from a model-space point.
      pulseAt: function (x, y, z) {
        if (reduced) return;
        var t = (performance.now() - state.t0) / 1000;
        var slot = state.pulses[state.pulseIdx];
        slot[0] = x; slot[1] = y; slot[2] = z; slot[3] = t;
        state.pulseIdx = (state.pulseIdx + 1) % 3;
        state.nextPulse = Math.max(state.nextPulse, t + 1.4);
      },
      resize: resize,
      destroy: function () { state.running = false; window.removeEventListener('resize', resize); }
    };

    api.ready = generate(Object.assign({ seed: 20261130 }, counts)).then(function (data) {
      upload(data);
      state.ready = true;
      state.introStart = performance.now();
      state.running = true;
      requestAnimationFrame(frame);
      if (options.onReady) options.onReady(data);
      return data;
    });

    canvas.addEventListener('webglcontextlost', function (e) { e.preventDefault(); state.running = false; }, false);
    return api;
  }

  window.VVBrain = { create: create, generate: generate };
})();
