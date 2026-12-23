function createAjtRenderer(canvas, exhaustCanvas, colors) {
  const { night, navy, light } = colors;
  // =========================================================================
  // AIDC T-5 Brave Eagle (AJT 勇鷹高教機) Colored Vector Line-Art Animation
  // Runway 36 threshold to the north, with a rear chase camera.
  // =========================================================================

  const state = {
    progress: 0,
    styleMode: 'ink',

    pitchDeg: 0,
    altitudeFt: 0,
    distanceM: 0,
    gearDeploy: 1.0,
    elevatorDeflect: 0.0,
    flapDeploy: 1.0,
    wheelSpin: 0,
    rollOsc: 0
  };

  // Authentic AIDC T-5 Brave Eagle Livery Palette + Clean Technical Ink Environment
  const THEMES = {
    ink: {
      name: '勇鷹塗裝線條',
      skyTop: night,
      skyBottom: navy,
      groundFill: night,
      rwyFill: navy,
      gridLine: 'rgba(225, 191, 136, 0.13)',
      horizonLine: 'rgba(225, 191, 136, 0.38)',
      rwyStroke: '#bb9c6e',
      rwyMarking: '#edd6ad',
      occludeFill: '#f3f5f5',
      primaryLine: '#101a2b',
      secondaryLine: '#273955',
      detailLine: 'rgba(22, 37, 62, 0.33)',
      accentLine: '#ad222c',
      // T-5 Brave Eagle Livery Colors
      ajtWhiteTop: '#efe9dc',
      ajtWhiteSide: '#dddcd4',
      ajtBellyGray: '#a9b3b9',
      ajtRed: '#c92337',
      ajtRedDark: '#a3192b',
      ajtBlue: '#1b4d80',
      ajtBlueDark: '#112d53',
      ajtCanopyGlass: '#18354d',
      ajtCanopyHighlight: '#557f9c',
      ajtRadome: '#151e2c',
      ajtNozzleOuter: '#6e7884',
      ajtNozzleInner: '#141d2a',
      runwayLight: '#f5cf86',
      runwayGreen: '#4be3a0',
      runwayCenter: '#f3dfb9',
      navRed: '#ff4252',
      navGreen: '#3ef0a5',
      strobeWhite: '#f6fbff',
      ajtTire: '#1e293b',
      ajtHub: '#cbd5e1',
      vortexLine: 'rgba(186, 207, 234, 0.38)'
    }
  };

  // Pre-cached hex -> RGB helper for fast real-time 3D face-normal shading
  const rgbCache = new Map();
  function hexToRgb(hex) {
    let rgb = rgbCache.get(hex);
    if (rgb) return rgb;
    const clean = hex.charAt(0) === '#' ? hex.slice(1) : hex;
    const num = parseInt(clean, 16);
    rgb = [(num >> 16) & 255, (num >> 8) & 255, num & 255];
    rgbCache.set(hex, rgb);
    return rgb;
  }

  function normalize3(x, y, z) {
    const len = Math.hypot(x, y, z) || 1;
    return { x: x / len, y: y / len, z: z / len };
  }

  // Upper-left-front cool moonlight key direction
  const KEY_LIGHT = normalize3(-0.38, 0.85, 0.36);

  function shadeColor(hex, normal, worldCenter, localZ, cam, altMeters, enginePower, material) {
    if (!hex || hex.charAt(0) !== '#') return hex;
    const [br, bg, bb] = hexToRgb(hex);

    // View vector from face toward camera
    const vx = cam.x - worldCenter.x;
    const vy = cam.y - worldCenter.y;
    const vz = cam.z - worldCenter.z;
    const vLen = Math.hypot(vx, vy, vz) || 1;
    const viewX = vx / vLen;
    const viewY = vy / vLen;
    const viewZ = vz / vLen;

    // Orient normal toward camera so double-sided lofted quads shade consistently
    let nx = normal.x;
    let ny = normal.y;
    let nz = normal.z;
    let ndv = nx * viewX + ny * viewY + nz * viewZ;
    if (ndv < 0) {
      nx = -nx;
      ny = -ny;
      nz = -nz;
      ndv = -ndv;
    }

    const ndl = nx * KEY_LIGHT.x + ny * KEY_LIGHT.y + nz * KEY_LIGHT.z;
    const key = Math.max(0, ndl);
    const hemi = ny * 0.5 + 0.5; // 1 = facing sky, 0 = facing runway

    // Preserve authentic cream-white livery curvature without clipping to flat white
    const diffuse = 0.62 + 0.30 * key + 0.10 * hemi;
    const luma = (0.299 * br + 0.587 * bg + 0.114 * bb) / 255;
    const darkBoost = 1 - luma * 0.58; // Stronger rim & bounce on navy/red, gentler on cream-white

    // Warm champagne-gold runway bounce underneath (fades naturally with altitude)
    const groundFade = 1 - smoothstep(2, 68, altMeters);
    const bounce = Math.max(0, -ny) * groundFade * 0.22 * (0.55 + 0.45 * darkBoost);

    // Grazing Fresnel rim light keeps dark navy airframe crisp against the midnight sky
    const rim = Math.pow(1 - clamp(ndv, 0, 1), 2.3) * (material === 'glass' ? 0.36 : 0.20 * darkBoost);

    // Warm aft exhaust glow on tail surfaces near nozzles
    const aftProximity = smoothstep(-1.9, -3.7, localZ);
    const aftFacing = Math.max(0, -nz * 0.7 + Math.max(0, -ny) * 0.45);
    const aftGlow = aftProximity * aftFacing * enginePower * 0.22;

    // Specular highlight (glassy on bubble canopy, subtle metallic satin on painted skin)
    const hx = KEY_LIGHT.x + viewX;
    const hy = KEY_LIGHT.y + viewY;
    const hz = KEY_LIGHT.z + viewZ;
    const hLen = Math.hypot(hx, hy, hz) || 1;
    const ndh = Math.max(0, (nx * hx + ny * hy + nz * hz) / hLen);
    const specPow = material === 'glass' ? 16 : 12;
    const specGain = material === 'glass' ? 0.58 : 0.075 * darkBoost;
    const spec = Math.pow(ndh, specPow) * specGain;

    let r = br * diffuse + 245 * bounce + 188 * rim + 255 * aftGlow + (material === 'glass' ? 215 : 235) * spec;
    let g = bg * diffuse + 206 * bounce + 196 * rim + 146 * aftGlow + (material === 'glass' ? 236 : 228) * spec;
    let b = bb * diffuse + 142 * bounce + 216 * rim +  78 * aftGlow + (material === 'glass' ? 255 : 238) * spec;

    // Subtle cool moonlight fill in deep shadows
    const shadowCool = (1 - key) * 0.055;
    b += 24 * shadowCool;

    return `rgb(${clamp(Math.round(r), 0, 255)},${clamp(Math.round(g), 0, 255)},${clamp(Math.round(b), 0, 255)})`;
  }

  function clamp(val, min, max) {
    return Math.max(min, Math.min(max, val));
  }
  function lerp(a, b, t) {
    return a + (b - a) * clamp(t, 0, 1);
  }
  function smoothstep(edge0, edge1, x) {
    const t = clamp((x - edge0) / (edge1 - edge0), 0, 1);
    return t * t * (3 - 2 * t);
  }

  function updateKinematics(p) {
    state.distanceM = 1450 * Math.pow(p, 1.65);

    // Smooth pitch-up rotation starting around Vr (p = 0.43)
    if (p < 0.43) {
      state.pitchDeg = 0;
    } else if (p < 0.70) {
      const t = smoothstep(0.43, 0.68, p);
      state.pitchDeg = lerp(0, 11.2, t);
    } else {
      const t = smoothstep(0.70, 0.94, p);
      state.pitchDeg = lerp(11.2, 14.5, t);
    }

    // All-moving horizontal tailplane deflection during rotation
    const rotPull = smoothstep(0.39, 0.50, p) - 0.38 * smoothstep(0.68, 0.86, p);
    state.elevatorDeflect = clamp(rotPull, 0, 1);

    // Altitude above runway (feet)
    if (p < 0.65) {
      state.altitudeFt = 0;
    } else {
      const t = (p - 0.65) / 0.35;
      state.altitudeFt = 620 * Math.pow(t, 1.94);
    }

    // Tricycle landing gear retraction after liftoff
    state.gearDeploy = 1.0 - smoothstep(0.72, 0.91, p);
    state.flapDeploy = 1.0 - 0.4 * smoothstep(0.82, 0.98, p);

    if (p > 0.67) {
      state.rollOsc = Math.sin(p * 24) * 1.3 * smoothstep(0.67, 0.80, p) + 3.8 * smoothstep(0.84, 1, p);
    } else {
      state.rollOsc = 0;
    }

    // Smooth wheel braking after liftoff instead of spinning indefinitely while retracting
    const groundDist = 1450 * Math.pow(Math.min(p, 0.65), 1.65);
    const coastDist = p > 0.65 ? 32 * smoothstep(0.65, 0.80, p) : 0;
    state.wheelSpin = ((groundDist + coastDist) * 1.8) % (Math.PI * 2);
  }

  // =========================================================================
  // 3D Coordinate Transformations & Camera Projection
  // =========================================================================
  function aircraftToWorld(lx, ly, lz, acPos) {
    const x = lx * acPos.cosRoll - ly * acPos.sinRoll;
    const y = lx * acPos.sinRoll + ly * acPos.cosRoll;
    return {
      x: x + acPos.x,
      y: y * acPos.cosPitch + lz * acPos.sinPitch + acPos.y,
      z: -y * acPos.sinPitch + lz * acPos.cosPitch + acPos.z
    };
  }

  function worldToCamera(pt, cam) {
    const dx = pt.x - cam.x;
    const dy = pt.y - cam.y;
    const dz = pt.z - cam.z;

    const rx = dx * cam.cosYaw - dz * cam.sinYaw;
    const rz1 = dx * cam.sinYaw + dz * cam.cosYaw;
    const ry = dy * cam.cosPitch - rz1 * cam.sinPitch;
    const rz = dy * cam.sinPitch + rz1 * cam.cosPitch;

    return { cx: rx, cy: ry, cz: rz };
  }

  function projectPoint(pt, cam, width, height) {
    const c = worldToCamera(pt, cam);
    if (c.cz <= 0.25) return null;
    const scale = cam.fov / c.cz;
    return {
      sx: width * 0.5 + c.cx * scale,
      sy: height * 0.52 - c.cy * scale,
      depth: c.cz,
      cz: c.cz,
      scale: scale,
      cx: c.cx,
      cy: c.cy
    };
  }

  function screenSignedArea(scrPts) {
    let area = 0;
    const n = scrPts.length;
    for (let i = 0; i < n; i++) {
      const p1 = scrPts[i];
      const p2 = scrPts[(i + 1) % n];
      area += (p1.sx * p2.sy - p2.sx * p1.sy);
    }
    return area * 0.5;
  }

  const finStations = [
    { y: .36, zL: -.10, zT: -3.78, th: .095 },
    { y: .72, zL: -1.25, zT: -3.76, th: .082 },
    { y: 1.25, zL: -1.82, zT: -3.74, th: .068 },
    { y: 1.78, zL: -2.32, zT: -3.72, th: .056 },
    { y: 2.32, zL: -2.80, zT: -3.70, th: .044 },
    { y: 2.58, zL: -3.04, zT: -3.68, th: .032 },
    { y: 2.66, zL: -3.18, zT: -3.64, th: .018 },
  ];

  const wingtipRail = { span: 4.50, height: .03, aft: -2.75 };

  function wingtipWakePoint(side, t, phase, strength) {
    const angle = t * 12 - phase;
    const radius = t * .28 * strength;
    return {
      x: side * wingtipRail.span + Math.cos(angle) * radius,
      y: wingtipRail.height + Math.sin(angle) * radius,
      z: wingtipRail.aft - t * 5.8,
    };
  }

  // Chord/span trace of the close-up reference. The filled wing follows the rudder edge.
  const finTrim = [[.002, .015], [.178, .015], [.038, .37], [.002, .47]];
  const finRed = [[.002, .015], [.097, .015], [.023, .32], [.002, .44]];
  const eagleWing = [
    [.305, .441], [.437, .448], [.510, .540], [.557, .693], [.666, .875], [.903, .981],
    [.961, .960], [.896, .831], [.980, .898], [.995, .765], [.929, .728], [.995, .743],
    [.989, .663], [.946, .623], [.995, .657], [.990, .570], [.942, .530], [.995, .557],
    [.987, .470], [.955, .424], [.994, .457], [.984, .370], [.952, .331], [.977, .355],
    [.955, .267], [.959, .203], [.914, .184], [.819, .225], [.697, .284], [.534, .366], [.440, .399],
  ];
  const eagleNeck = [
    [.111, .421], [.112, .456], [.161, .475], [.260, .457], [.392, .415], [.630, .305],
    [.838, .191], [.995, .066], [.995, .037], [.917, .071], [.779, .136], [.631, .221],
    [.447, .315], [.313, .386], [.207, .403], [.165, .392], [.175, .428], [.248, .421],
    [.306, .406], [.217, .439], [.159, .440],
  ];
  const eagleFeathers = [
    [[.267, .472], [.165, .503], [.125, .555], [.094, .663], [.009, .841], [.179, .749], [.229, .657], [.217, .600], [.272, .682], [.285, .789], [.202, .863], [.347, .817], [.394, .738], [.398, .668], [.368, .574]],
    [[.304, .497], [.335, .563], [.440, .638], [.515, .716], [.494, .813], [.600, .747], [.627, .651], [.557, .573], [.478, .536], [.425, .482]],
    [[.258, .499], [.183, .540], [.117, .596], [.062, .680], [.031, .781], [.122, .701], [.223, .628], [.247, .547]],
    [[.327, .443], [.411, .487], [.485, .586], [.521, .745], [.600, .881], [.793, .975]],
  ];
  const eagleWingCut = [[.540, .402], [.585, .449], [.633, .581], [.663, .733], [.743, .870]];
  const tailSerial = [
    [[.12, .8], [.44, 1], [.44, 0]],
    [[.12, .8], [.44, 1], [.44, 0]],
    [[0, .82], [.16, 1], [.65, 1], [.82, .81], [.78, .62], [0, .16], [0, 0], [.84, 0]],
    [[0, .82], [.16, 1], [.65, 1], [.82, .81], [.78, .62], [0, .16], [0, 0], [.84, 0]],
  ];

  function projectFinMarking(u, v, side, acPos, cam, width, height) {
    const y = lerp(finStations[1].y, finStations.at(-2).y, v);
    const end = finStations.findIndex(station => station.y >= y);
    const a = finStations[end - 1];
    const b = finStations[end];
    const t = (y - a.y) / (b.y - a.y);
    const z = lerp(lerp(a.zL, b.zL, t), lerp(a.zT, b.zT, t), u);
    const profile = u < .38 ? u / .38 : u < .76 ? lerp(1, .55, (u - .38) / .38) : lerp(.55, 0, (u - .76) / .24);
    const x = side * (lerp(a.th, b.th, t) * profile + .002);
    return projectPoint(aircraftToWorld(x, y, z, acPos), cam, width, height);
  }

  function drawFinMarkings(acPos, cam, width, height, theme) {
    const side = Math.sign(cam.x - acPos.x) || 1;
    const project = ([u, v]) => projectFinMarking(u, v, side, acPos, cam, width, height);
    const paint = (points, color, filled, strokeWidth = 0) => {
      const projected = points.map(project);
      if (!projected.every(Boolean)) return;
      ctx.beginPath();
      projected.forEach(({ sx, sy }, index) => {
        if (index === 0) ctx.moveTo(sx, sy);
        else ctx.lineTo(sx, sy);
      });
      if (filled) {
        ctx.fillStyle = color;
        ctx.fill();
      } else {
        ctx.strokeStyle = color;
        ctx.lineWidth = strokeWidth;
        ctx.stroke();
      }
    };

    const scale = clamp(Math.min(width, height) / 740, .7, 2.2);
    ctx.save();
    paint(finTrim, theme.ajtWhiteTop, true);
    paint(finRed, theme.ajtRed, true);
    paint(eagleWing, '#d4d6d2', true);
    paint(eagleNeck, theme.ajtWhiteTop, true);
    for (const feather of eagleFeathers) paint(feather, theme.ajtWhiteTop, false, 1.45 * scale);
    paint(eagleWingCut, theme.ajtBlueDark, false, 1.1 * scale);
    for (let index = 0; index < tailSerial.length; index += 1) {
      const glyph = tailSerial[index].map(([u, v]) => {
        const chord = index * .092 + u * .073;
        return [side > 0 ? .55 - chord : .18 + chord, .105 + v * .08];
      });
      paint(glyph, theme.ajtWhiteTop, false, 1.1 * scale);
    }
    ctx.restore();
  }

  // =========================================================================
  // Authentic AIDC T-5 Brave Eagle (勇鷹高教機) 3D Mesh + Red-White-Blue Livery
  // Key Real-Aircraft Proportions (Rear View):
  // 1. Mid-mounted supercritical swept wings (y = +0.20m) with blended LERX
  // 2. Sculpted twin F124 engine nacelles (x = ±0.32m) with central tailcone spine
  // 3. Flared horizontal tailplane actuator fairings (x = ±0.66m, y = 0.0m)
  // 4. Elevated tandem stadium bubble canopy (tinted glass + internal frames)
  // 5. Tall swept vertical stabilizer with dorsal fin fillet, RWR bullet tip pod,
  //    and signature Red & Blue swept Brave Eagle livery stripes!
  // =========================================================================
  function buildAJTRenderables(state, acPos, cam, width, height, theme, altMeters, enginePower) {
    const faces = [];
    const segments = [];

    const elevAngle = -state.elevatorDeflect * 0.30;
    const flapAngle = state.flapDeploy * 0.34;
    const gear = state.gearDeploy;

    function vtx(lx, ly, lz) {
      const wp = aircraftToWorld(lx, ly, lz, acPos);
      return projectPoint(wp, cam, width, height);
    }

    function shadeWorldPolygon(worldPts, localZ, baseColor, material = 'paint') {
      if (worldPts.length < 3 || !baseColor || baseColor.charAt(0) !== '#') return baseColor;
      const w0 = worldPts[0];
      const w1 = worldPts[1];
      const w2 = worldPts[worldPts.length - 1];
      const ux = w1.x - w0.x, uy = w1.y - w0.y, uz = w1.z - w0.z;
      const vx = w2.x - w0.x, vy = w2.y - w0.y, vz = w2.z - w0.z;
      const normal = normalize3(uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx);
      let cx = 0, cy = 0, cz = 0;
      for (let i = 0; i < worldPts.length; i++) {
        cx += worldPts[i].x;
        cy += worldPts[i].y;
        cz += worldPts[i].z;
      }
      const inv = 1 / worldPts.length;
      return shadeColor(baseColor, normal, { x: cx * inv, y: cy * inv, z: cz * inv }, localZ, cam, altMeters, enginePower, material);
    }

    function emitFace(localPts, edges = [], fillColor = theme.occludeFill, depthBias = 0, unlit = false) {
      const worldPts = localPts.map(p => aircraftToWorld(p.x, p.y, p.z, acPos));
      const scrPts = worldPts.map(wp => projectPoint(wp, cam, width, height));
      if (!scrPts.every(Boolean)) return;
      const avgDepth = scrPts.reduce((s, p) => s + p.depth, 0) / scrPts.length + depthBias;
      let finalColor = fillColor;
      if (!unlit) {
        const avgLocalZ = localPts.reduce((s, p) => s + p.z, 0) / localPts.length;
        finalColor = shadeWorldPolygon(worldPts, avgLocalZ, fillColor, 'paint');
      }
      faces.push({
        type: 'face',
        scrPts,
        edges,
        fillColor: finalColor,
        depth: avgDepth
      });
    }

    function emitPolyline3D(localPts, style = 'primary', closed = false, depthBias = -0.02) {
      const n = closed ? localPts.length : localPts.length - 1;
      for (let i = 0; i < n; i++) {
        const a = localPts[i];
        const b = localPts[(i + 1) % localPts.length];
        const pa = vtx(a.x, a.y, a.z);
        const pb = vtx(b.x, b.y, b.z);
        if (!pa || !pb) continue;
        segments.push({
          type: 'segment',
          pa,
          pb,
          style,
          depth: (pa.depth + pb.depth) * 0.5 + depthBias
        });
      }
    }

    // Loft a surface with automatic silhouette edge detection AND per-quad livery color resolver
    function emitLoftedSurface(rings, options = {}) {
      const {
        closedRing = true,
        capStart = false,
        capEnd = false,
        capStartColor = theme.occludeFill,
        capEndColor = theme.occludeFill,
        ringCreases = {},
        longitudinalCreases = {},
        colorFn = null, // (s, i) => hex color string
        materialFn = null, // (s, i) => 'paint' | 'glass'
        cullBack = false,
        depthBias = 0,
        unlit = false
      } = options;

      const numStations = rings.length;
      const numPts = rings[0].length;
      const worldGrid = rings.map(ring => ring.map(p => aircraftToWorld(p.x, p.y, p.z, acPos)));
      const scrGrid = worldGrid.map(ring => ring.map(wp => projectPoint(wp, cam, width, height)));

      const iLimit = closedRing ? numPts : numPts - 1;
      const quadFront = [];
      const quadValid = [];

      for (let s = 0; s < numStations - 1; s++) {
        quadFront[s] = [];
        quadValid[s] = [];
        for (let i = 0; i < iLimit; i++) {
          const ni = (i + 1) % numPts;
          const p0 = scrGrid[s][i];
          const p1 = scrGrid[s][ni];
          const p2 = scrGrid[s + 1][ni];
          const p3 = scrGrid[s + 1][i];
          if (!p0 || !p1 || !p2 || !p3) {
            quadValid[s][i] = false;
            quadFront[s][i] = false;
            continue;
          }
          quadValid[s][i] = true;
          const winding = screenSignedArea([p0, p1, p2, p3]);
          quadFront[s][i] = cullBack ? winding > 0 : winding < 0;
        }
      }

      for (let s = 0; s < numStations - 1; s++) {
        for (let i = 0; i < iLimit; i++) {
          if (!quadValid[s][i]) continue;
          const ni = (i + 1) % numPts;
          const p0 = scrGrid[s][i];
          const p1 = scrGrid[s][ni];
          const p2 = scrGrid[s + 1][ni];
          const p3 = scrGrid[s + 1][i];
          const isFront = quadFront[s][i];
          if (cullBack && !isFront) continue;

          const baseColor = colorFn ? colorFn(s, i, isFront) : theme.occludeFill;
          const edges = [];

          // Longitudinal edge 3 (p3 -> p0, along index i)
          const prevI = (i - 1 + numPts) % numPts;
          const hasPrev = closedRing || i > 0;
          const prevFront = hasPrev && quadValid[s][prevI] ? quadFront[s][prevI] : !isFront;
          const prevColor = (hasPrev && colorFn) ? colorFn(s, prevI, prevFront) : baseColor;

          if (isFront !== prevFront) {
            edges.push({ i0: 3, i1: 0, style: 'primary' });
          } else if (isFront && longitudinalCreases[i]) {
            edges.push({ i0: 3, i1: 0, style: longitudinalCreases[i] });
          } else if (isFront && baseColor !== prevColor) {
            // Crisp livery boundary line!
            edges.push({ i0: 3, i1: 0, style: 'detail' });
          }

          if (!closedRing && i === iLimit - 1) {
            edges.push({ i0: 1, i1: 2, style: longitudinalCreases[ni] || 'primary' });
          }

          // Circumferential edge 0 (p0 -> p1, at station s)
          const prevSFront = (s > 0 && quadValid[s - 1][i]) ? quadFront[s - 1][i] : !isFront;
          const prevSColor = (s > 0 && colorFn) ? colorFn(s - 1, i, prevSFront) : baseColor;
          if (s === 0 && !capStart) {
            edges.push({ i0: 0, i1: 1, style: ringCreases[0] || 'primary' });
          } else if (isFront !== prevSFront) {
            edges.push({ i0: 0, i1: 1, style: 'primary' });
          } else if (isFront && ringCreases[s]) {
            edges.push({ i0: 0, i1: 1, style: ringCreases[s] });
          } else if (isFront && baseColor !== prevSColor) {
            edges.push({ i0: 0, i1: 1, style: 'detail' });
          }

          // Circumferential edge 2 (p2 -> p3, at station s + 1)
          if (s === numStations - 2 && !capEnd) {
            edges.push({ i0: 2, i1: 3, style: ringCreases[numStations - 1] || 'primary' });
          } else if (isFront && ringCreases[s + 1] && s === numStations - 2) {
            edges.push({ i0: 2, i1: 3, style: ringCreases[s + 1] });
          }

          let fillColor = baseColor;
          if (!unlit) {
            const wQuad = [worldGrid[s][i], worldGrid[s][ni], worldGrid[s + 1][ni], worldGrid[s + 1][i]];
            const localZ = (rings[s][i].z + rings[s + 1][i].z) * 0.5;
            const mat = materialFn ? materialFn(s, i) : 'paint';
            fillColor = shadeWorldPolygon(wQuad, localZ, baseColor, mat);
          }

          const avgDepth = (p0.depth + p1.depth + p2.depth + p3.depth) * 0.25 + depthBias;
          faces.push({
            type: 'face',
            scrPts: [p0, p1, p2, p3],
            edges,
            fillColor,
            depth: avgDepth
          });
        }
      }

      if (capStart) {
        const capPts = scrGrid[0];
        if (capPts.every(Boolean)) {
          const avgDepth = capPts.reduce((a, b) => a + b.depth, 0) / capPts.length + depthBias;
          const edges = [];
          for (let i = 0; i < capPts.length; i++) {
            edges.push({ i0: i, i1: (i + 1) % capPts.length, style: ringCreases[0] || 'primary' });
          }
          const shadedStart = unlit ? capStartColor : shadeWorldPolygon(worldGrid[0], rings[0][0].z, capStartColor, 'paint');
          faces.push({ type: 'face', scrPts: capPts, edges, fillColor: shadedStart, depth: avgDepth });
        }
      }
      if (capEnd) {
        const capPts = scrGrid[numStations - 1];
        if (capPts.every(Boolean)) {
          const avgDepth = capPts.reduce((a, b) => a + b.depth, 0) / capPts.length + depthBias;
          const edges = [];
          for (let i = 0; i < capPts.length; i++) {
            edges.push({ i0: i, i1: (i + 1) % capPts.length, style: ringCreases[numStations - 1] || 'primary' });
          }
          const shadedEnd = unlit ? capEndColor : shadeWorldPolygon(worldGrid[numStations - 1], rings[numStations - 1][0].z, capEndColor, 'paint');
          faces.push({ type: 'face', scrPts: capPts, edges, fillColor: shadedEnd, depth: avgDepth });
        }
      }
    }

    // -----------------------------------------------------------------------
    // 1. REALISTIC AIDC T-5 BRAVE EAGLE FUSELAGE & CANOPY GEOMETRY + LIVERY
    // Sculpted twin-engine rear fuselage transitioning into mid-wing shoulder,
    // side intake ducts, raised stadium tandem canopy, and dark radome cone.
    // -----------------------------------------------------------------------
    const fuselageSpecs = [
      // Station 0..2: Twin-engine tail fairing & tailplane pivot shelves
      { z: -3.62, w: 0.68, deckH: 0.36, bellyH: -0.24, chineH: 0.02, groove: 0.24, canH: 0.00, canW: 0.26, sponson: 0.0 },
      { z: -3.00, w: 0.75, deckH: 0.45, bellyH: -0.29, chineH: 0.06, groove: 0.18, canH: 0.00, canW: 0.30, sponson: 0.0 },
      { z: -2.20, w: 0.82, deckH: 0.54, bellyH: -0.34, chineH: 0.12, groove: 0.10, canH: 0.00, canW: 0.35, sponson: 0.15 },
      // Station 3..5: Mid-wing root junction & main landing gear sponsons
      { z: -1.30, w: 0.88, deckH: 0.62, bellyH: -0.38, chineH: 0.18, groove: 0.04, canH: 0.00, canW: 0.40, sponson: 0.45 },
      { z: -0.35, w: 0.92, deckH: 0.68, bellyH: -0.40, chineH: 0.20, groove: 0.00, canH: 0.02, canW: 0.44, sponson: 0.65 },
      { z:  0.50, w: 0.90, deckH: 0.72, bellyH: -0.40, chineH: 0.20, groove: 0.00, canH: 0.16, canW: 0.45, sponson: 0.60 },
      // Station 6..9: Elevated Tandem Bubble Canopy & Side Air Intakes under LERX
    { z:  1.35, w: 0.86, deckH: 0.72, bellyH: -0.38, chineH: 0.19, groove: 0.00, canH: 0.48, canW: 0.43, sponson: 0.50 },
    { z:  2.30, w: 0.80, deckH: 0.70, bellyH: -0.36, chineH: 0.17, groove: 0.00, canH: 0.66, canW: 0.43, sponson: 0.35 },
    { z:  3.35, w: 0.71, deckH: 0.66, bellyH: -0.33, chineH: 0.14, groove: 0.00, canH: 0.57, canW: 0.39, sponson: 0.15 },
    { z:  4.35, w: 0.59, deckH: 0.59, bellyH: -0.28, chineH: 0.10, groove: 0.00, canH: 0.32, canW: 0.31, sponson: 0.0 },
      // Station 10..13: Forward cockpit coaming & dark gray/black radome nose cone
      { z:  5.30, w: 0.46, deckH: 0.47, bellyH: -0.23, chineH: 0.06, groove: 0.00, canH: 0.04, canW: 0.24, sponson: 0.0 },
      { z:  6.45, w: 0.32, deckH: 0.32, bellyH: -0.16, chineH: 0.02, groove: 0.00, canH: 0.00, canW: 0.16, sponson: 0.0 },
    { z:  7.72, w: 0.18, deckH: 0.14, bellyH: -0.09, chineH: 0.00, groove: 0.00, canH: 0.00, canW: 0.08, sponson: 0.0 },
    { z:  9.14, w: 0.015, deckH: 0.015, bellyH: -0.015, chineH: 0.00, groove: 0.00, canH: 0.00, canW: 0.01, sponson: 0.0 }
    ];

    const ringN = 24;
    const fuselageRings = fuselageSpecs.map(sp => {
      const ring = [];
      for (let i = 0; i < ringN; i++) {
        const theta = (i / ringN) * Math.PI * 2; // 0 at top center, clockwise
        const sinT = Math.sin(theta);
        const cosT = Math.cos(theta);
        const side = Math.sign(sinT);
        const absSin = Math.abs(sinT);

        let x, y;
        if (cosT >= 0) {
          if (sp.canH > 0.03 && cosT > 0.52) {
            // Teardrop stadium bubble canopy
            const canFrac = (cosT - 0.52) / 0.48;
            const arch = Math.sin(canFrac * Math.PI * 0.5);
          x = side * sp.canW * Math.sqrt(1 - canFrac * canFrac);
            y = sp.deckH + sp.canH * arch;
          } else {
            const shoulderFrac = sp.canH > 0.03 ? (cosT / 0.52) : cosT;
            x = side * lerp(sp.w, sp.canH > 0.03 ? sp.canW : 0.0, Math.pow(shoulderFrac, 0.84));
            y = lerp(sp.chineH, sp.deckH, Math.pow(shoulderFrac, 0.76));
          }
        } else {
          // Lower hemisphere: intake ducts & twin engine nacelles
          const botFrac = -cosT;
          const sponsonBulge = sp.sponson * 0.12 * Math.sin(botFrac * Math.PI) * absSin;
          x = side * (sp.w * Math.pow(absSin, 0.80) + sponsonBulge);
          const baseBelly = lerp(sp.chineH, sp.bellyH, Math.pow(botFrac, 0.70));
          const centerTuck = sp.groove * Math.pow(1 - absSin, 2.2) * botFrac;
          const lobeBulge = sp.groove * 0.42 * Math.sin(absSin * Math.PI) * botFrac;
          y = baseBelly + centerTuck - lobeBulge;
        }
        ring.push({ x, y, z: sp.z });
      }
      return ring;
    });

    // Fuselage Livery Color Resolver (Authentic T-5 Brave Eagle Red-White-Blue scheme)
    function fuselageColorFn(s, i) {
      const quadrant = Math.min(i, ringN - 1 - i);
      if (s >= 11) return quadrant < 5 ? theme.ajtRadome : quadrant === 5 ? theme.ajtWhiteTop : theme.ajtBlueDark;

      // Bubble Canopy Glass (stations 5..9, upper indices 0,1,2 and 21,22,23)
      if (s >= 5 && s <= 9 && quadrant <= 3) {
        return quadrant === 1 ? theme.ajtCanopyHighlight : theme.ajtCanopyGlass;
      }

      if (s === 0 && quadrant >= 5) return theme.ajtBellyGray;
      if (s === 1 && quadrant >= 3) return quadrant === 3 ? theme.ajtWhiteTop : theme.ajtRed;
      if (s === 2 && quadrant >= 2) return theme.ajtWhiteTop;
      if (s === 4 && quadrant >= 6) return theme.ajtRed;
      if (s === 5 && quadrant >= 6) return theme.ajtWhiteTop;
      if (quadrant <= 3) return s < 8 ? theme.ajtBlue : theme.ajtRadome;
      if (quadrant === 4) return theme.ajtBlue;
      if (quadrant < 8) return s >= 6 ? theme.ajtWhiteTop : theme.ajtWhiteSide;
      if (quadrant < 10) return theme.ajtBlueDark;
      if (s >= 7) return theme.ajtRedDark;
      return theme.ajtBellyGray;
    }

    emitLoftedSurface(fuselageRings, {
      closedRing: true,
      capStart: true,
      capEnd: false,
      capStartColor: theme.ajtBellyGray,
      colorFn: fuselageColorFn,
      materialFn: (s, i) => {
        const quadrant = Math.min(i, ringN - 1 - i);
        return (s >= 5 && s <= 9 && quadrant <= 3) ? 'glass' : 'paint';
      },
      ringCreases: {
        0: 'primary',
        5: 'secondary', // Rear canopy arch
        7: 'primary',   // Separate front and rear seats
        9: 'secondary', // Front windscreen frame
        11: 'primary'   // Radome nose cone line
      },
      longitudinalCreases: {
        3: 'secondary',  // Right canopy sill
        21: 'secondary', // Left canopy sill
        6: 'primary',    // Right chine / wing-body line
        18: 'primary'    // Left chine / wing-body line
      }
    });

    // Central Tailcone Speedbrake / Drag-Chute Fairing between the Twin Nozzles
    emitFace([
      { x: -0.09, y:  0.34, z: -3.62 },
      { x:  0.09, y:  0.34, z: -3.62 },
      { x:  0.06, y:  0.05, z: -3.96 },
      { x: -0.06, y:  0.05, z: -3.96 }
    ], [
      { i0: 0, i1: 1, style: 'secondary' },
      { i0: 1, i1: 2, style: 'primary' },
      { i0: 2, i1: 3, style: 'primary' },
      { i0: 3, i1: 0, style: 'primary' }
    ], theme.ajtWhiteSide, -0.04);

    // 1B. PLAN B AIRFRAME DETAILS: Side Air Intakes, Dorsal Blade Antenna & Nose Pitot Probe
    [-1, 1].forEach(side => {
      // Sculpted lateral intake fairing + splitter plate under LERX (z = 0.85..2.38)
      const intakeRings = [
        [
          { x: side * 0.80, y:  0.14, z: 0.90 },
          { x: side * 1.00, y:  0.10, z: 0.90 },
          { x: side * 1.02, y: -0.14, z: 0.90 },
          { x: side * 0.78, y: -0.22, z: 0.90 }
        ],
        [
          { x: side * 0.76, y:  0.15, z: 1.75 },
          { x: side * 0.99, y:  0.11, z: 1.75 },
          { x: side * 0.98, y: -0.15, z: 1.75 },
          { x: side * 0.74, y: -0.22, z: 1.75 }
        ],
        [
          { x: side * 0.72, y:  0.14, z: 2.38 },
          { x: side * 0.92, y:  0.10, z: 2.28 },
          { x: side * 0.90, y: -0.13, z: 2.24 },
          { x: side * 0.70, y: -0.20, z: 2.34 }
        ]
      ];
      const orderedIntake = side > 0 ? intakeRings : intakeRings.map(r => r.slice().reverse());
      emitLoftedSurface(orderedIntake, {
        closedRing: true,
        capStart: false,
        capEnd: true,
        capEndColor: '#0b1220',
        colorFn: (_, i) => (i === 0 ? theme.ajtWhiteSide : i === 1 ? theme.ajtBlueDark : theme.ajtBellyGray),
        ringCreases: { 0: 'detail', 1: 'detail', 2: 'primary' },
        longitudinalCreases: { 0: 'secondary', 1: 'primary', 2: 'secondary' },
        depthBias: -0.02
      });
    });

    // Dorsal UHF/VHF Blade Antenna behind canopy
    emitFace([
      { x: 0, y: 0.67, z: -0.58 },
      { x: 0, y: 0.65, z: -0.96 },
      { x: 0, y: 0.90, z: -1.04 },
      { x: 0, y: 0.92, z: -0.80 }
    ], [
      { i0: 0, i1: 1, style: 'secondary' },
      { i0: 1, i1: 2, style: 'primary' },
      { i0: 2, i1: 3, style: 'primary' },
      { i0: 3, i1: 0, style: 'primary' }
    ], theme.ajtBlueDark, -0.03);

    // Metallic Nose Pitot Probe
    emitPolyline3D([
      { x: 0, y: 0.0, z: 9.12 },
      { x: 0, y: 0.0, z: 9.74 }
    ], 'secondary', false, -0.02);

    // -----------------------------------------------------------------------
    // 2. TWIN F124 TURBOFAN EXHAUST NOZZLES (Metallic Gunmetal + Glowing Core)
    // -----------------------------------------------------------------------
    [-0.34, 0.34].forEach(nx => {
      const ny = 0.01;
      const nSegs = 20;
      const nozzleStations = [
        { z: -3.59, r: 0.285 },
        { z: -3.78, r: 0.278 },
        { z: -4.04, r: 0.236 }
      ];
      const nRings = nozzleStations.map(ns => {
        const r = [];
        for (let i = 0; i < nSegs; i++) {
          const a = (i / nSegs) * Math.PI * 2;
          r.push({
            x: nx + Math.sin(a) * ns.r,
            y: ny + Math.cos(a) * ns.r,
            z: ns.z
          });
        }
        return r;
      });

      emitLoftedSurface(nRings, {
        closedRing: true,
        capStart: false,
        capEnd: true,
        capEndColor: theme.ajtNozzleInner,
        colorFn: (s, i) => (s === 0 ? theme.ajtNozzleOuter : (i % 2 === 0 ? theme.ajtNozzleOuter : '#334155')),
        ringCreases: { 0: 'secondary', 1: 'detail', 2: 'primary' },
        longitudinalCreases: {
          0: 'detail', 2: 'detail', 4: 'detail', 6: 'detail', 8: 'detail',
          10: 'detail', 12: 'detail', 14: 'detail', 16: 'detail', 18: 'detail'
        },
        depthBias: -0.05
      });

      // Recessed exhaust opening.
      const nozzleCore = [];
      for (let i = 0; i < 16; i++) {
        const a = (i / 16) * Math.PI * 2;
        nozzleCore.push({
          x: nx + Math.sin(a) * 0.165,
          y: ny + Math.cos(a) * 0.165,
          z: -4.05
        });
      }
      emitFace(
        nozzleCore,
        nozzleCore.map((_, idx) => ({ i0: idx, i1: (idx + 1) % nozzleCore.length, style: 'detail' })),
        '#090e17',
        -0.08,
        true
      );
    });

    // -----------------------------------------------------------------------
    // 3. MID-MOUNTED SWEPT WINGS + LERX + SLOTTED FLAPS + RED WINGTIP RAILS
    // Includes authentic T-5 Brave Eagle Red & Blue swept wing stripes!
    // -----------------------------------------------------------------------
    const leadingEdge = 7;
    function makeAirfoilRing(spanX, zLead, zTrail, yBase, thick, camber, [blueEdge, redFront, redBack]) {
      // Chord stations follow the navy, cream and red paint boundaries.
      const top = [1, lerp(redBack, 1, .72), lerp(redBack, 1, .38), redBack, redFront, blueEdge, blueEdge * .36, 0];
      const chord = [...top, ...top.slice(1, -1).reverse()];
      return chord.map((fraction, index) => {
        const curve = Math.sin(Math.PI * fraction);
        return {
          x: spanX,
          y: yBase + (camber + (index <= leadingEdge ? thick : -thick)) * curve,
          z: lerp(zLead, zTrail, fraction)
        };
      });
    }

    function wingPaint(_, index) {
      const top = index < leadingEdge;
      const band = top ? index : leadingEdge * 2 - 1 - index;
      if (band >= 5) return top ? theme.ajtBlueDark : theme.ajtBlue;
      if (band === 3) return top ? theme.ajtRed : theme.ajtRedDark;
      if (band === 2 || band === 4) return theme.ajtWhiteTop;
      return top ? theme.ajtWhiteSide : theme.ajtBellyGray;
    }

    function upperSkinHeight(x, z) {
      const next = fuselageSpecs.findIndex(station => station.z >= z);
      const previous = next - 1;
      const along = (z - fuselageSpecs[previous].z) / (fuselageSpecs[next].z - fuselageSpecs[previous].z);
      const a = fuselageRings[previous];
      const b = fuselageRings[next];
      const span = Math.abs(x);
      for (let i = 1; i <= ringN / 4; i += 1) {
        const outerX = lerp(a[i].x, b[i].x, along);
        if (span > outerX) continue;
        const innerX = lerp(a[i - 1].x, b[i - 1].x, along);
        const innerY = lerp(a[i - 1].y, b[i - 1].y, along);
        const outerY = lerp(a[i].y, b[i].y, along);
        return lerp(innerY, outerY, (span - innerX) / (outerX - innerX));
      }
      return lerp(fuselageSpecs[previous].chineH, fuselageSpecs[next].chineH, along);
    }

    function paintDorsalBands(wingRoot) {
      // These four seams are shared with the wing and meet across the spine behind the canopy.
      const spine = [-.82, -.55, .18, .42];
      const panelRows = [0, .12, .27, .46, .65, .83, 1];
      const rowAt = (inward, chord, across) => {
        const a = wingRoot[chord];
        const b = wingRoot[chord + 1];
        const x = lerp(a.x, 0, inward);
        const rootZ = lerp(a.z, b.z, across);
        const z = lerp(rootZ, lerp(spine[chord - 2], spine[chord - 1], across), inward);
        const rootY = lerp(a.y, b.y, across);
        const y = inward === 0 ? rootY : upperSkinHeight(x, z) + .015;
        return { x, y, z };
      };

      for (let chord = 2; chord <= 4; chord += 1) {
        const color = wingPaint(0, chord);
        for (let i = 1; i < panelRows.length; i += 1) {
          const inner = panelRows[i];
          const outer = panelRows[i - 1];
          for (let j = 0; j < 3; j += 1) {
            const from = j / 3;
            const to = (j + 1) / 3;
            emitFace([rowAt(outer, chord, from), rowAt(outer, chord, to), rowAt(inner, chord, to), rowAt(inner, chord, from)], [], color, -.58);
          }
        }
      }
    }

    [-1, 1].forEach(side => {
      // Mid-wing geometry (root at y = +0.20m with subtle -1.5° anhedral out to y = +0.04m at wingtip)
      const wingSpecs = [
        { x: side * 0.84, zL:  3.25, zT: -1.62, y: 0.20, th: 0.095, cam: 0.035 }, // 0: LERX root
        { x: side * 1.35, zL:  1.45, zT: -1.72, y: 0.18, th: 0.090, cam: 0.035 }, // 1: LERX / Wing junction
        { x: side * 2.05, zL:  0.22, zT: -1.85, y: 0.14, th: 0.080, cam: 0.030 }, // 2: Inboard wing
        { x: side * 2.75, zL: -0.32, zT: -1.98, y: 0.11, th: 0.070, cam: 0.025 }, // 3: Mid wing (Red stripe)
        { x: side * 3.65, zL: -0.90, zT: -2.15, y: 0.07, th: 0.058, cam: 0.018 }, // 4: Outboard (Blue stripe)
        { x: side * 4.47, zL: -1.54, zT: -2.29, y: 0.03, th: 0.044, cam: 0.010 }  // 5: Wingtip (Red flash)
      ];

      const wingBands = [[.465, .545, .79], [.255, .36, .65], [.20, .30, .57], [.23, .33, .59], [.34, .45, .73], [.48, .63, .92]];
      let wingRings = wingSpecs.map((ws, index) => makeAirfoilRing(ws.x, ws.zL, ws.zT, ws.y, ws.th, ws.cam, wingBands[index]));
      paintDorsalBands(wingRings[0]);
      if (side < 0) {
        wingRings = wingRings.slice().reverse();
      }

      emitLoftedSurface(wingRings, {
        closedRing: true,
        capStart: false,
        capEnd: false,
        cullBack: true,
        colorFn: wingPaint,
        ringCreases: {
          0: 'primary',
          1: 'detail',
          2: 'detail',
          3: 'detail',
          4: 'detail',
          5: 'primary'
        },
        longitudinalCreases: {
          0: 'primary', // Sharp trailing edge
          [leadingEdge]: 'primary'
        }
      });

      // The blue-and-white wing markings sit in the cream band just ahead of the red stripe.
      for (const face of [-1, 1]) {
        for (const [radius, color, layer] of [[.132, theme.ajtBlueDark, 0], [.082, theme.ajtWhiteTop, 1], [.033, theme.ajtBlue, 2]]) {
          const mark = Array.from({ length: 16 }, (_, index) => {
            const angle = index / 16 * Math.PI * 2;
            const x = 3.36 + Math.cos(angle) * radius;
            const t = (x - 2.75) / .9;
            const zLead = lerp(-.32, -.9, t);
            const zTrail = lerp(-1.98, -2.15, t);
            const z = lerp(zLead, zTrail, .37) + Math.sin(angle) * radius;
            const fraction = (z - zLead) / (zTrail - zLead);
            const y = lerp(.11, .07, t) + (lerp(.025, .018, t) + face * lerp(.07, .058, t)) * Math.sin(fraction * Math.PI);
            return { x: side * x, y: y + face * (.005 + layer * .003), z };
          });
          const projected = mark.map(({ x, y, z }) => vtx(x, y, z));
          if (projected.every(Boolean) && screenSignedArea(projected) * side * face < 0) {
            emitFace(mark, [], color, -layer * .004);
          }
        }
      }

      // Inboard slotted takeoff flap.
      const flapSpecs = [
        { x: side * 0.88, zL: -1.64, zT: -2.35, yL: 0.19, yT: 0.19 - flapAngle * 0.65 },
        { x: side * 1.80, zL: -1.80, zT: -2.45, yL: 0.15, yT: 0.15 - flapAngle * 0.65 },
        { x: side * 2.72, zL: -1.96, zT: -2.55, yL: 0.11, yT: 0.11 - flapAngle * 0.60 }
      ];
      let flapRings = flapSpecs.map(fs => [
        { x: fs.x, y: fs.yT, z: fs.zT },
        { x: fs.x, y: lerp(fs.yL, fs.yT, 0.45) + 0.03, z: lerp(fs.zL, fs.zT, 0.45) },
        { x: fs.x, y: fs.yL + 0.02, z: fs.zL },
        { x: fs.x, y: fs.yL - 0.02, z: fs.zL },
        { x: fs.x, y: lerp(fs.yL, fs.yT, 0.45) - 0.02, z: lerp(fs.zL, fs.zT, 0.45) }
      ]);
      if (side < 0) flapRings = flapRings.slice().reverse();

      emitLoftedSurface(flapRings, {
        closedRing: true,
        capStart: true,
        capEnd: true,
        capStartColor: theme.ajtWhiteSide,
        capEndColor: theme.ajtWhiteSide,
        colorFn: (_, index) => index < 2 ? theme.ajtWhiteTop : theme.ajtBellyGray,
        ringCreases: { 0: 'secondary', 1: 'detail', 2: 'secondary' },
        longitudinalCreases: { 0: 'primary', 2: 'secondary' }
      });

      // Outboard Aileron (x = 2.74 to 4.55)
      const ailSpecs = [
        { x: side * 2.74, zL: -1.98, zT: -2.42, y: 0.11 },
        { x: side * 4.55, zL: -2.30, zT: -2.64, y: 0.03 }
      ];
      let ailRings = ailSpecs.map(as => [
        { x: as.x, y: as.y - 0.02, z: as.zT },
        { x: as.x, y: as.y + 0.02, z: as.zL },
        { x: as.x, y: as.y - 0.02, z: as.zL }
      ]);
      if (side < 0) ailRings = ailRings.slice().reverse();

      emitLoftedSurface(ailRings, {
        closedRing: true,
        capStart: true,
        capEnd: true,
        colorFn: () => theme.ajtWhiteTop,
        ringCreases: { 0: 'secondary', 1: 'secondary' },
        longitudinalCreases: { 0: 'primary', 1: 'secondary' }
      });

      // Dark wingtip fittings continue the leading-edge paint.
      const railZ = [wingtipRail.aft, -2.45, -0.95, -0.52];
      const railRadii = [0.015, 0.055, 0.055, 0.01];
      const railRings = railZ.map((rz, idx) => {
        const rr = railRadii[idx];
        const cx = side * wingtipRail.span;
        const cy = wingtipRail.height;
        return [
          { x: cx,             y: cy + rr * 1.25, z: rz },
          { x: cx + side * rr, y: cy,             z: rz },
          { x: cx,             y: cy - rr * 1.25, z: rz },
          { x: cx - side * rr, y: cy,             z: rz }
        ];
      });
      emitLoftedSurface(railRings, {
        closedRing: true,
        capStart: true,
        capEnd: true,
        capStartColor: theme.ajtBlueDark,
        capEndColor: theme.ajtBlueDark,
        colorFn: () => theme.ajtBlueDark,
        ringCreases: { 0: 'primary', 3: 'primary' },
        longitudinalCreases: { 0: 'primary', 1: 'primary', 2: 'primary', 3: 'primary' }
      });
    });

    // -----------------------------------------------------------------------
    // 4. ALL-MOVING SWEPT HORIZONTAL STABILIZERS (With Red & Blue Tip Stripes)
    // Mounted at y = 0.00m with subtle anhedral (-3°)
    // -----------------------------------------------------------------------
    [-1, 1].forEach(side => {
      const pivZ = -2.95;
      const pivY = 0.00;
      function rotHStab(x, yOff, zOff) {
        const c = Math.cos(elevAngle);
        const s = Math.sin(elevAngle);
        return {
          x: side * x,
          y: pivY + yOff * c + zOff * s,
          z: pivZ - yOff * s + zOff * c
        };
      }

      const hSpecs = [
        { x: 0.74, zL:  0.46, zT: -0.82, y:  0.00, th: 0.044 },
        { x: 1.56, zL: -0.04, zT: -0.99, y: -0.05, th: 0.035 },
        { x: 2.38, zL: -0.54, zT: -1.16, y: -0.10, th: 0.022 }
      ];

      const tailBands = [[.25, .36, .63], [.31, .43, .73], [.45, .56, .87]];
      let hRings = hSpecs.map((hs, index) => makeAirfoilRing(hs.x, hs.zL, hs.zT, hs.y, hs.th, .012, tailBands[index])
        .map(point => rotHStab(point.x, point.y, point.z)));
      if (side < 0) hRings = hRings.slice().reverse();

      emitLoftedSurface(hRings, {
        closedRing: true,
        capStart: true,
        capEnd: true,
        capEndColor: theme.ajtBlueDark,
        cullBack: true,
        colorFn: wingPaint,
        ringCreases: { 0: 'primary', 2: 'secondary' },
        longitudinalCreases: { 0: 'primary', [leadingEdge]: 'primary' }
      });
    });

    // -----------------------------------------------------------------------
    // 5. Swept vertical stabilizer and dorsal fin.
    // -----------------------------------------------------------------------
    const vTailRings = finStations.map(vs => {
      const zMid = lerp(vs.zL, vs.zT, 0.38);
      const zRud = lerp(vs.zL, vs.zT, 0.76);
      return [
        { x:  0.00,         y: vs.y, z: vs.zT }, // 0: Trailing edge
        { x:  vs.th * 0.55, y: vs.y, z: zRud },  // 1: Right rudder hinge
        { x:  vs.th,        y: vs.y, z: zMid },  // 2: Right max thickness
        { x:  0.00,         y: vs.y, z: vs.zL }, // 3: Leading edge
        { x: -vs.th,        y: vs.y, z: zMid },  // 4: Left max thickness
        { x: -vs.th * 0.55, y: vs.y, z: zRud }   // 5: Left rudder hinge
      ];
    });

    emitLoftedSurface(vTailRings, {
      closedRing: true,
      capStart: false,
      capEnd: true,
      capEndColor: theme.ajtBlueDark,
      colorFn: (_, index) => index === 1 || index === 4 ? theme.ajtBlue : theme.ajtBlueDark,
      ringCreases: {
        0: 'secondary',
        5: 'secondary',
        6: 'primary'
      },
      longitudinalCreases: {
        0: 'primary',   // Trailing edge
        1: 'secondary', // Right rudder hinge
        3: 'primary',   // Swept leading edge
        5: 'secondary'  // Left rudder hinge
      }
    });

    // 5B. Vertical Fin-Tip RWR Bullet Pod (Authentic T-5 Brave Eagle tail fairing)
    const rwrStations = [
      { z: -3.74, r: 0.014 },
      { z: -3.64, r: 0.044 },
      { z: -3.16, r: 0.046 },
      { z: -2.96, r: 0.012 }
    ];
    const rwrRings = rwrStations.map(st => {
      const pts = [];
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        pts.push({ x: Math.sin(a) * st.r, y: 2.665 + Math.cos(a) * st.r * 1.1, z: st.z });
      }
      return pts;
    });
    emitLoftedSurface(rwrRings, {
      closedRing: true,
      capStart: true,
      capEnd: true,
      capStartColor: theme.ajtRadome,
      capEndColor: theme.ajtRadome,
      colorFn: (s) => (s === 0 || s === 2 ? theme.ajtRadome : theme.ajtBlueDark),
      ringCreases: { 0: 'primary', 3: 'primary' },
      depthBias: -0.04
    });

    // -----------------------------------------------------------------------
    // 6. WIDE-TRACK FUSELAGE-SPONSON TRICYCLE LANDING GEAR
    // Authentic T-5 / F-CK-1 outward-angled main gear oleo struts + dark tires & alloy hubs
    // -----------------------------------------------------------------------
    if (gear > 0.04) {
      const foldAngle = (1 - gear) * (Math.PI * 0.48);
      const cosG = Math.cos(foldAngle);
      const sinG = Math.sin(foldAngle);

      const emitOleoCylinder = (pTop, pBot, radius, color, depthBias = 0) => {
        const dx = pBot.x - pTop.x;
        const dy = pBot.y - pTop.y;
        const len2 = Math.hypot(dx, dy) || 1;
        const px = -dy / len2 * radius;
        const py =  dx / len2 * radius;
        emitFace([
          { x: pTop.x - px, y: pTop.y - py, z: pTop.z },
          { x: pTop.x + px, y: pTop.y + py, z: pTop.z },
          { x: pBot.x + px, y: pBot.y + py, z: pBot.z },
          { x: pBot.x - px, y: pBot.y - py, z: pBot.z }
        ], [
          { i0: 1, i1: 2, style: 'primary' },
          { i0: 3, i1: 0, style: 'primary' }
        ], color, depthBias);
      };

      [-1, 1].forEach(side => {
        // Main gear attaches at fuselage sponson (x = ±0.84) and angles outward to wide track
        const attachX = side * 0.84;
        const attachY = -0.26;
        const attachZ = -0.62;

        const axleX = side * (0.84 + 0.52 * cosG) - side * 0.65 * sinG;
        const axleY = attachY - 0.88 * cosG;
        const axleZ = attachZ;

        const midX = lerp(attachX, axleX, 0.58);
        const midY = lerp(attachY, axleY, 0.58);

        // Volumetric white upper housing + chrome-silver lower oleo piston
        emitOleoCylinder({ x: attachX, y: attachY, z: attachZ }, { x: midX, y: midY, z: attachZ }, 0.042, theme.ajtWhiteTop, 0);
        emitOleoCylinder({ x: midX, y: midY, z: attachZ }, { x: axleX, y: axleY, z: attachZ }, 0.028, theme.ajtHub, -0.01);

        // Torque-link scissor + diagonal drag brace
        const kneeX = lerp(midX, axleX, 0.48) - side * 0.05 * cosG;
        const kneeY = lerp(midY, axleY, 0.48);
        emitPolyline3D([
          { x: midX, y: midY, z: attachZ - 0.03 },
          { x: kneeX, y: kneeY, z: attachZ - 0.13 },
          { x: axleX, y: axleY, z: attachZ - 0.03 }
        ], 'secondary', false, -0.01);

        const bracePts = [];
        for (let k = 0; k <= 4; k++) {
          const t = k / 4;
          bracePts.push({
            x: lerp(side * 0.62, (attachX + axleX) * 0.55, t),
            y: lerp(-0.34, (attachY + axleY) * 0.55, t),
            z: lerp(-0.45, attachZ, t)
          });
        }
        emitPolyline3D(bracePts, 'secondary', false, 0);

        // Main Gear Door (Gloss White with Red warning edge)
        emitFace([
          { x: attachX + side * 0.14, y: attachY, z: attachZ + 0.34 },
          { x: attachX + side * 0.14, y: attachY, z: attachZ - 0.34 },
          { x: attachX + side * 0.34, y: attachY - 0.48 * cosG, z: attachZ - 0.28 },
          { x: attachX + side * 0.34, y: attachY - 0.48 * cosG, z: attachZ + 0.28 }
        ], [
          { i0: 0, i1: 1, style: 'secondary' },
          { i0: 1, i1: 2, style: 'accent' },
          { i0: 2, i1: 3, style: 'accent' },
          { i0: 3, i1: 0, style: 'secondary' }
        ], theme.ajtWhiteTop);

        // Solid 3D Main Wheel Tire (Charcoal Rubber Tire + Silver Hub Cap)
        const wR = 0.28;
        const wSegs = 16;
        const wheelIn = [];
        const wheelOut = [];
        for (let i = 0; i < wSegs; i++) {
          const a = (i / wSegs) * Math.PI * 2 + state.wheelSpin;
          const wy = axleY + Math.sin(a) * wR * cosG;
          const wz = axleZ + Math.cos(a) * wR;
          wheelIn.push({ x: axleX - side * 0.04 * cosG, y: wy, z: wz });
          wheelOut.push({ x: axleX + side * 0.12 * cosG, y: wy, z: wz });
        }
        const tireRings = side > 0 ? [wheelIn, wheelOut] : [wheelOut, wheelIn];
        emitLoftedSurface(tireRings, {
          closedRing: true,
          capStart: true,
          capEnd: true,
          capStartColor: theme.ajtHub,
          capEndColor: theme.ajtHub,
          colorFn: () => theme.ajtTire,
          ringCreases: { 0: 'primary', 1: 'primary' }
        });
      });

      // Nose Landing Gear at Z = +4.2
      const nAttachY = -0.28;
      const nAttachZ = 4.2;
      const nAxleY = nAttachY - 0.86 * gear;
      const nAxleZ = nAttachZ - (1 - gear) * 0.65;

      const nStrutPts = [];
      for (let k = 0; k <= 5; k++) {
        const t = k / 5;
        nStrutPts.push({
          x: 0,
          y: lerp(nAttachY, nAxleY, t),
          z: lerp(nAttachZ, nAxleZ, t)
        });
      }
      emitPolyline3D(nStrutPts, 'primary', false, 0);

      const nwR = 0.18;
      const nwSegs = 12;
      const nwL = [];
      const nwRgt = [];
      for (let i = 0; i < nwSegs; i++) {
        const a = (i / nwSegs) * Math.PI * 2 + state.wheelSpin;
        const wy = nAxleY + Math.sin(a) * nwR;
        const wz = nAxleZ + Math.cos(a) * nwR;
        nwL.push({ x: -0.09, y: wy, z: wz });
        nwRgt.push({ x:  0.09, y: wy, z: wz });
      }
      emitLoftedSurface([nwL, nwRgt], {
        closedRing: true,
        capStart: true,
        capEnd: true,
        capStartColor: theme.ajtHub,
        capEndColor: theme.ajtHub,
        colorFn: () => theme.ajtTire,
        ringCreases: { 0: 'secondary', 1: 'secondary' }
      });
    }

    return [...faces, ...segments];
  }

  // =========================================================================
  // Vector Block Characters on Runway Surface (RWY 36 at start, RWY 18 ahead)
  // =========================================================================
  const DIGIT_STROKES = {
    '1': [
      [[-0.2, 0.8], [0.1, 1.0], [0.1, 0.0]],
      [[-0.25, 0.0], [0.35, 0.0]]
    ],
    '3': [
      [[-0.35, 0.85], [0.0, 1.0], [0.35, 0.85], [0.35, 0.58], [0.0, 0.5], [0.35, 0.42], [0.35, 0.15], [0.0, 0.0], [-0.35, 0.15]]
    ],
    '6': [
      [[0.30, 0.90], [-0.05, 1.0], [-0.35, 0.80], [-0.35, 0.15], [0.0, 0.0], [0.35, 0.15], [0.35, 0.45], [0.0, 0.55], [-0.35, 0.42]]
    ],
    '8': [
      [[0.0, 0.5], [-0.32, 0.62], [-0.32, 0.88], [0.0, 1.0], [0.32, 0.88], [0.32, 0.62], [0.0, 0.5], [-0.35, 0.38], [-0.35, 0.12], [0.0, 0.0], [0.35, 0.12], [0.35, 0.38], [0.0, 0.5]]
    ]
  };

  function drawRunwayNumber3D(ctx, cam, width, height, digits, centerZ, zLength, charWidth, direction) {
    const spacing = charWidth * 1.45;
    const startX = -((digits.length - 1) * spacing) * 0.5;

    for (let c = 0; c < digits.length; c++) {
      const ch = digits[c];
      const strokes = DIGIT_STROKES[ch];
      if (!strokes) continue;
      const cx = startX + c * spacing;

      strokes.forEach(poly => {
        ctx.beginPath();
        let started = false;
        for (let i = 0; i < poly.length; i++) {
          const wx = direction * (cx + poly[i][0] * charWidth);
          const wz = centerZ + direction * poly[i][1] * zLength;
          const p = projectPoint({ x: wx, y: 0.01, z: wz }, cam, width, height);
          if (!p) continue;
          if (!started) {
            ctx.moveTo(p.sx, p.sy);
            started = true;
          } else {
            ctx.lineTo(p.sx, p.sy);
          }
        }
        ctx.stroke();
      });
    }
  }

  // =========================================================================
  // Deterministic Starfield & Distant Gangshan (Dagangshan) Horizon Profile
  // =========================================================================
  const STARS = Array.from({ length: 112 }, (_, idx) => {
    const s1 = Math.sin(idx * 127.1 + 311.7) * 43758.5453;
    const s2 = Math.sin(idx * 269.5 + 183.3) * 43758.5453;
    const s3 = Math.sin(idx * 419.2 +  74.9) * 43758.5453;
    const rx = s1 - Math.floor(s1);
    const ry = s2 - Math.floor(s2);
    const rb = s3 - Math.floor(s3);
    const tint = idx % 5 === 0 ? [246, 224, 184] : idx % 3 === 0 ? [204, 226, 255] : [238, 244, 255];
    return {
      u: rx,                           // Horizontal sky coordinate [0..1]
      v: Math.pow(ry, 1.18) * 0.84,    // Vertical sky fraction above horizon
      size: 0.55 + Math.pow(rb, 2.2) * 1.35,
      alpha: 0.22 + rb * 0.58,
      tint
    };
  });

  // =========================================================================
  // Main Canvas Render Pipeline
  // =========================================================================
  const ctx = canvas.getContext('2d');
  const exhaust = exhaustCanvas.getContext('2d');
  let nozzleProjections = [];
  let lightProjections = null;
  let exhaustGroundReflect = null;

  function drawRadialGlow(targetCtx, x, y, coreR, haloR, coreColor, midColor, outerColor, alpha) {
    if (alpha <= 0.01) return;
    targetCtx.save();
    targetCtx.globalAlpha = alpha;
    const g = targetCtx.createRadialGradient(x, y, 0, x, y, haloR);
    g.addColorStop(0, coreColor);
    g.addColorStop(clamp(coreR / haloR, 0.08, 0.35), midColor);
    g.addColorStop(1, outerColor);
    targetCtx.fillStyle = g;
    targetCtx.beginPath();
    targetCtx.arc(x, y, haloR, 0, Math.PI * 2);
    targetCtx.fill();
    targetCtx.restore();
  }

  function drawStrobeFlare(targetCtx, x, y, radius, alpha) {
    if (alpha <= 0.01) return;
    drawRadialGlow(
      targetCtx, x, y, radius * 0.22, radius * 2.1,
      'rgba(255,255,255,1)',
      'rgba(220,240,255,0.78)',
      'rgba(180,215,255,0)',
      alpha
    );
    // Subtle crisp horizontal/vertical star glint
    targetCtx.save();
    targetCtx.globalAlpha = alpha * 0.72;
    targetCtx.strokeStyle = 'rgba(240,248,255,0.9)';
    targetCtx.lineWidth = Math.max(1, radius * 0.14);
    targetCtx.lineCap = 'round';
    targetCtx.beginPath();
    targetCtx.moveTo(x - radius * 2.6, y);
    targetCtx.lineTo(x + radius * 2.6, y);
    targetCtx.moveTo(x, y - radius * 1.4);
    targetCtx.lineTo(x, y + radius * 1.4);
    targetCtx.stroke();
    targetCtx.restore();
  }

  function drawExhaust(now, power) {
    exhaust.setTransform(1, 0, 0, 1, 0, 0);
    exhaust.clearRect(0, 0, exhaustCanvas.width, exhaustCanvas.height);

    // Map main canvas coordinates 1:1 onto the lighter-weight animated overlay canvas
    const scaleX = canvas.width > 0 ? exhaustCanvas.width / canvas.width : 1;
    const scaleY = canvas.height > 0 ? exhaustCanvas.height / canvas.height : 1;
    exhaust.save();
    exhaust.setTransform(scaleX, 0, 0, scaleY, 0, 0);
    exhaust.globalCompositeOperation = 'screen';

    // Layer 0: Soft 360°-faded Runway Exhaust Reflection during ground roll & low liftoff
    if (power > 0.05 && exhaustGroundReflect) {
      const { near, far, fade, radiusPx } = exhaustGroundReflect;
      const flicker = 0.89 + 0.11 * Math.sin(now * 0.031);
      const rdx = far.sx - near.sx;
      const rdy = far.sy - near.sy;
      const rLen = Math.hypot(rdx, rdy);
      if (rLen > 4) {
        const rx = rLen * 0.62;
        const ry = radiusPx * 1.65;
        exhaust.save();
        exhaust.translate(near.sx, near.sy);
        exhaust.rotate(Math.atan2(rdy, rdx));
        exhaust.translate(rx * 0.52, 0);
        exhaust.scale(1, ry / Math.max(1, rx));
        const gGrad = exhaust.createRadialGradient(0, 0, 0, 0, 0, rx);
        gGrad.addColorStop(0, `rgba(255, 178, 92, ${(0.24 * fade * power * flicker).toFixed(3)})`);
        gGrad.addColorStop(0.32, `rgba(255, 134, 58, ${(0.16 * fade * power * flicker).toFixed(3)})`);
        gGrad.addColorStop(0.65, `rgba(148, 172, 238, ${(0.07 * fade * power * flicker).toFixed(3)})`);
        gGrad.addColorStop(1, 'rgba(255, 72, 24, 0)');
        exhaust.fillStyle = gGrad;
        exhaust.beginPath();
        exhaust.arc(0, 0, rx, 0, Math.PI * 2);
        exhaust.fill();
        exhaust.restore();
      }
    }

    if (power > .01) {
      for (const { start, end, phase } of nozzleProjections) {
        // Multi-harmonic supersonic acoustic flutter
        const lowPulse = Math.sin(now * .0095 + phase) * .085 + Math.sin(now * .021 + phase * 1.7) * .04;
        const hiFlutter = Math.sin(now * .058 + phase * 2.3) * .02;
        const pulse = lowPulse + hiFlutter;

        const dx = end.sx - start.sx;
        const dy = end.sy - start.sy;
        const axisLen = Math.hypot(dx, dy);
        const reach = axisLen * ((0.28 + power * 0.68) + pulse * 0.68);
        const throatR = start.scale * 0.168;
        const plumeR = start.scale * (0.140 + power * 0.082 + pulse * 0.045);
        const bend = plumeR * lowPulse * 1.9;

        exhaust.save();
        exhaust.translate(start.sx, start.sy);
        exhaust.rotate(Math.atan2(dy, dx));

        // 1. Wide 360°-faded Atmospheric Heat Bloom (scaled circle => ZERO hard ellipse edge!)
        const bloomRx = Math.max(plumeR * 2.8, reach * 0.78);
        const bloomRy = plumeR * 2.6;
        exhaust.save();
        exhaust.translate(reach * 0.34, bend * 0.25);
        exhaust.scale(1, bloomRy / Math.max(1, bloomRx));
        const bloomGrad = exhaust.createRadialGradient(0, 0, 0, 0, 0, bloomRx);
        bloomGrad.addColorStop(0, `rgba(255, 146, 62, ${(0.28 * power).toFixed(3)})`);
        bloomGrad.addColorStop(0.32, `rgba(130, 174, 255, ${(0.15 * power).toFixed(3)})`);
        bloomGrad.addColorStop(0.65, `rgba(255, 88, 34, ${(0.06 * power).toFixed(3)})`);
        bloomGrad.addColorStop(1, 'rgba(255, 50, 20, 0)');
        exhaust.fillStyle = bloomGrad;
        exhaust.beginPath();
        exhaust.arc(0, 0, bloomRx, 0, Math.PI * 2);
        exhaust.fill();
        exhaust.restore();

        // 2. Nozzle Throat Incandescent Turbine Ring & Flameholder Glow
        const throatGlow = exhaust.createRadialGradient(0, 0, 0, 0, 0, throatR * 1.22);
        throatGlow.addColorStop(0, `rgba(255, 252, 240, ${(0.96 * Math.min(1, power * 1.25)).toFixed(3)})`);
        throatGlow.addColorStop(0.42, `rgba(255, 198, 128, ${(0.88 * power).toFixed(3)})`);
        throatGlow.addColorStop(0.74, `rgba(255, 118, 42, ${(0.76 * power).toFixed(3)})`);
        throatGlow.addColorStop(1, 'rgba(255, 64, 20, 0)');
        exhaust.fillStyle = throatGlow;
        exhaust.beginPath();
        exhaust.arc(0, 0, throatR * 1.22, 0, Math.PI * 2);
        exhaust.fill();

        // 3. Scalloped Supersonic Outer Shear Plume (physically pinches & expands across Mach cells)
        const stations = 20;
        const upperPts = [];
        const lowerPts = [];
        const diamondFreq = Math.PI * 8.0;
        for (let s = 0; s <= stations; s++) {
          const u = s / stations;
          const x = u * reach;
          const taper = Math.pow(1 - u, 0.74) * (0.94 + 0.16 * Math.sin(u * Math.PI));
          const machPinch = 1 + 0.13 * Math.cos(u * diamondFreq - hiFlutter * 9) * (1 - u * 0.45) * power;
          const w = Math.max(0.7, plumeR * taper * machPinch * (u === 0 ? 0.86 : 1.04));
          const cy = bend * Math.pow(u, 1.35) + Math.sin(u * 14 - now * 0.032 + phase) * plumeR * 0.05 * u;
          upperPts.push({ x, y: cy - w });
          lowerPts.push({ x, y: cy + w });
        }

        const outerGrad = exhaust.createLinearGradient(0, 0, reach, 0);
        outerGrad.addColorStop(0, 'rgba(130, 186, 255, 0.76)');
        outerGrad.addColorStop(0.18, 'rgba(92, 138, 255, 0.62)');
        outerGrad.addColorStop(0.42, 'rgba(176, 112, 232, 0.48)');
        outerGrad.addColorStop(0.66, 'rgba(255, 128, 42, 0.62)');
        outerGrad.addColorStop(0.86, 'rgba(255, 76, 26, 0.28)');
        outerGrad.addColorStop(1, 'rgba(220, 38, 14, 0)');

        exhaust.save();
        exhaust.globalAlpha = clamp(0.42 + power * 0.58, 0, 1);
        exhaust.fillStyle = outerGrad;
        exhaust.beginPath();
        exhaust.moveTo(upperPts[0].x, upperPts[0].y);
        for (let s = 1; s <= stations; s++) exhaust.lineTo(upperPts[s].x, upperPts[s].y);
        for (let s = stations; s >= 0; s--) exhaust.lineTo(lowerPts[s].x, lowerPts[s].y);
        exhaust.closePath();
        exhaust.fill();

        // 4. Translucent Supersonic Inner Core Jet (leaves headroom so Mach diamonds pop cleanly!)
        const coreReach = reach * 0.74;
        const coreGrad = exhaust.createLinearGradient(0, 0, coreReach, 0);
        coreGrad.addColorStop(0, 'rgba(255, 250, 238, 0.86)');
        coreGrad.addColorStop(0.20, 'rgba(176, 214, 255, 0.62)');
        coreGrad.addColorStop(0.56, 'rgba(255, 186, 108, 0.48)');
        coreGrad.addColorStop(0.86, 'rgba(255, 122, 46, 0.20)');
        coreGrad.addColorStop(1, 'rgba(255, 86, 30, 0)');
        exhaust.fillStyle = coreGrad;
        exhaust.beginPath();
        exhaust.moveTo(0, -plumeR * 0.36);
        exhaust.bezierCurveTo(coreReach * 0.25, -plumeR * 0.42, coreReach * 0.65, -plumeR * 0.20 + bend * 0.4, coreReach, bend * 0.62);
        exhaust.bezierCurveTo(coreReach * 0.65,  plumeR * 0.20 + bend * 0.4, coreReach * 0.25,  plumeR * 0.42, 0,  plumeR * 0.36);
        exhaust.closePath();
        exhaust.fill();

        // 5. Crisp 4-Node Supersonic Shock Diamonds (Mach Diamonds)
        const diamondPositions = [0.125, 0.28, 0.45, 0.635];
        for (let d = 0; d < diamondPositions.length; d++) {
          const uBase = diamondPositions[d];
          const jitter = Math.sin(now * 0.044 + phase + d * 1.4) * 0.007;
          const u = uBase + jitter;
          const cx = reach * u;
          const cy = bend * Math.pow(u, 1.35);
          const decay = Math.pow(0.79, d) * smoothstep(0.14, 0.48, power);
          if (decay <= 0.04) continue;

          const dLen = reach * (0.072 - d * 0.0085);
          const dRad = plumeR * (0.50 - d * 0.072);

          // Scaled circular shock halo (zero hard boundary)
          exhaust.save();
          exhaust.translate(cx, cy);
          exhaust.scale(1, (dRad * 1.35) / Math.max(1, dLen * 1.25));
          const sHalo = exhaust.createRadialGradient(0, 0, 0, 0, 0, dLen * 1.25);
          sHalo.addColorStop(0, `rgba(255, 255, 255, ${(0.95 * decay).toFixed(3)})`);
          sHalo.addColorStop(0.28, d < 2 ? `rgba(176, 224, 255, ${(0.78 * decay).toFixed(3)})` : `rgba(255, 214, 152, ${(0.76 * decay).toFixed(3)})`);
          sHalo.addColorStop(0.62, d < 2 ? `rgba(148, 156, 255, ${(0.34 * decay).toFixed(3)})` : `rgba(255, 146, 72, ${(0.32 * decay).toFixed(3)})`);
          sHalo.addColorStop(1, 'rgba(130, 170, 255, 0)');
          exhaust.fillStyle = sHalo;
          exhaust.beginPath();
          exhaust.arc(0, 0, dLen * 1.25, 0, Math.PI * 2);
          exhaust.fill();
          exhaust.restore();

          // Sharp biconical Mach diamond core
          exhaust.fillStyle = `rgba(255, 254, 246, ${(0.96 * decay).toFixed(3)})`;
          exhaust.beginPath();
          exhaust.moveTo(cx - dLen * 0.68, cy);
          exhaust.lineTo(cx, cy - dRad * 0.56);
          exhaust.lineTo(cx + dLen * 0.88, cy);
          exhaust.lineTo(cx, cy + dRad * 0.56);
          exhaust.closePath();
          exhaust.fill();

          // Oblique compression shock V-chevron highlight
          exhaust.strokeStyle = d < 2
            ? `rgba(218, 240, 255, ${(0.74 * decay).toFixed(3)})`
            : `rgba(255, 228, 182, ${(0.68 * decay).toFixed(3)})`;
          exhaust.lineWidth = Math.max(1.0, dRad * 0.16);
          exhaust.beginPath();
          exhaust.moveTo(cx - dLen * 0.66, cy - dRad * 0.88);
          exhaust.lineTo(cx + dLen * 0.24, cy);
          exhaust.lineTo(cx - dLen * 0.66, cy + dRad * 0.88);
          exhaust.stroke();
        }

        // 6. High-Velocity Plasma Filaments & Turbulent Micro-Sparks
        exhaust.globalAlpha = Math.sqrt(power);
        const transit = now / (680 - 260 * power) + phase * 0.11;
        for (let idx = 0; idx < 7; idx++) {
          const travel = (transit + idx / 7) % 1;
          const fade = Math.sin(travel * Math.PI) ** 1.35;
          const front = reach * (0.08 + travel * 0.96);
          const back = Math.max(0, front - reach * (0.07 + travel * 0.16));
          const lane = ((idx % 2 === 0 ? -1 : 1) * (0.18 + (idx % 3) * 0.14));
          const yPos = plumeR * (lane * (1 - travel * 0.68) + 0.09 * Math.sin(travel * 9 + idx + phase)) + bend * travel;
          const streak = exhaust.createLinearGradient(back, 0, front, 0);
          streak.addColorStop(0, 'rgba(255, 130, 48, 0)');
          streak.addColorStop(0.55, `rgba(255, 184, 96, ${(fade * 0.62).toFixed(3)})`);
          streak.addColorStop(0.84, `rgba(255, 248, 224, ${(fade * 0.92).toFixed(3)})`);
          streak.addColorStop(1, 'rgba(255, 206, 128, 0)');
          exhaust.strokeStyle = streak;
          exhaust.lineWidth = Math.max(1.0, plumeR * (0.16 - travel * 0.08));
          exhaust.lineCap = 'round';
          exhaust.beginPath();
          exhaust.moveTo(back, yPos - bend * 0.18);
          exhaust.quadraticCurveTo((front + back) * 0.5, yPos + plumeR * 0.08 * fade, front, yPos);
          exhaust.stroke();

          // Tiny glowing supersonic micro-ember near tail shear edge
          if (idx % 2 === 0 && travel > 0.35) {
            const emberX = front + reach * 0.04;
            const emberY = yPos * 1.12;
            const emberR = Math.max(0.8, plumeR * 0.085 * (1 - travel * 0.5));
            exhaust.fillStyle = `rgba(255, 228, 168, ${(fade * 0.78).toFixed(3)})`;
            exhaust.beginPath();
            exhaust.arc(emberX, emberY, emberR, 0, Math.PI * 2);
            exhaust.fill();
          }
        }

        exhaust.restore();
        exhaust.restore();
      }
    }

    // Night Aviation Lighting Suite (Nav lights, double-flash strobes, anti-collision beacons)
    if (lightProjections) {
      const { navLeft, navRight, strobeLeft, strobeRight, beaconDorsal, beaconFin } = lightProjections;

      // 1. Steady Wingtip Navigation Lights (Port Red / Starboard Emerald Green)
      if (navLeft) {
        const r = clamp(navLeft.scale * 0.085, 2.2, 8.5);
        drawRadialGlow(exhaust, navLeft.sx, navLeft.sy, r * 0.4, r * 3.4,
          'rgba(255,220,224,0.98)', 'rgba(255,66,82,0.72)', 'rgba(255,40,60,0)', 0.92);
      }
      if (navRight) {
        const r = clamp(navRight.scale * 0.085, 2.2, 8.5);
        drawRadialGlow(exhaust, navRight.sx, navRight.sy, r * 0.4, r * 3.4,
          'rgba(222,255,240,0.98)', 'rgba(62,240,165,0.70)', 'rgba(40,220,145,0)', 0.92);
      }

      // 2. Wingtip White Double-Flash Strobe Lights (authentic 1.25s dual-burst aviation cadence)
      const strobePhase = (now % 1250) / 1250;
      const pulse1 = Math.exp(-Math.pow((strobePhase - 0.04) / 0.020, 2));
      const pulse2 = Math.exp(-Math.pow((strobePhase - 0.14) / 0.020, 2));
      const strobeIntensity = Math.max(pulse1, pulse2 * 0.88);
      if (strobeIntensity > 0.04) {
        if (strobeLeft) {
          drawStrobeFlare(exhaust, strobeLeft.sx, strobeLeft.sy, clamp(strobeLeft.scale * 0.13, 3.0, 12.0), strobeIntensity * 0.95);
        }
        if (strobeRight) {
          drawStrobeFlare(exhaust, strobeRight.sx, strobeRight.sy, clamp(strobeRight.scale * 0.13, 3.0, 12.0), strobeIntensity * 0.95);
        }
      }

      // 3. Dorsal Spine & Vertical Fin-Tip Red Anti-Collision Beacons (1.5s cycle, offset from strobes)
      const beaconPhase = ((now + 520) % 1500) / 1500;
      const beaconIntensity = 0.12 + 0.88 * Math.exp(-Math.pow((beaconPhase - 0.12) / 0.055, 2));
      for (const bPt of [beaconDorsal, beaconFin]) {
        if (!bPt) continue;
        const r = clamp(bPt.scale * 0.095, 2.4, 9.5);
        drawRadialGlow(exhaust, bPt.sx, bPt.sy, r * 0.35, r * 3.8,
          'rgba(255,225,220,0.98)', 'rgba(255,58,68,0.76)', 'rgba(220,24,40,0)', beaconIntensity * 0.92);
      }

      // 4. Subtle Emerald Cockpit HUD Glint inside front windscreen
      if (lightProjections.hudGlint) {
        const hp = lightProjections.hudGlint;
        const hr = clamp(hp.scale * 0.055, 1.8, 5.2);
        drawRadialGlow(exhaust, hp.sx, hp.sy, hr * 0.3, hr * 2.2,
          'rgba(180,255,220,0.65)', 'rgba(56,232,168,0.32)', 'rgba(32,200,140,0)', 0.58);
      }
    }

    exhaust.restore();
  }

  function renderScene(dpr) {
    const width = canvas.width;
    const height = canvas.height;
    const theme = THEMES[state.styleMode];

    ctx.save();

    // 1. Sky Background
    const skyGrad = ctx.createLinearGradient(0, 0, 0, height);
    skyGrad.addColorStop(0, theme.skyTop);
    skyGrad.addColorStop(0.68, '#0c1629');
    skyGrad.addColorStop(1, theme.skyBottom);
    ctx.fillStyle = skyGrad;
    ctx.fillRect(0, 0, width, height);

    // 2. Aircraft & Cinematic Dynamic Rear Chase Camera Pose
    const pitchRad = (state.pitchDeg * Math.PI) / 180;
    const rollRad = (state.rollOsc * Math.PI) / 180;

    const altMeters = state.altitudeFt * 0.3048;
    const sinPitch = Math.sin(pitchRad);
    const rotationLift = sinPitch * 0.65 * (1 - smoothstep(0.65, 0.74, state.progress));
    const acPos = {
      x: 0,
      y: 1.40 + rotationLift + altMeters,
      z: state.distanceM,
      cosRoll: Math.cos(rollRad),
      sinRoll: Math.sin(rollRad),
      cosPitch: Math.cos(pitchRad),
      sinPitch
    };

    // Deterministic high-speed runway micro-vibration (drops to 0.000 the instant wheels lift off!)
    const rollShakeEnv = smoothstep(0.08, 0.32, state.progress) * (1 - smoothstep(0.61, 0.655, state.progress));
    const shakeY = rollShakeEnv * (Math.sin(state.distanceM * 0.82) * 0.024 + Math.sin(state.distanceM * 1.95) * 0.012);
    const shakeX = rollShakeEnv * Math.sin(state.distanceM * 0.53 + 1.2) * 0.016;

    // Dynamic chase distance & focal breathing: closer hero start -> acceleration surge -> heroic climb framing
    const climbLagY = Math.min(altMeters * 0.28, 12);
    const accelSurge = smoothstep(0.08, 0.42, state.progress) * (1 - 0.58 * smoothstep(0.66, 0.96, state.progress));
    const chaseOffset = lerp(2.35, 4.45, smoothstep(.66, 1, state.progress));
    const chaseDistance = 12.25 + accelSurge * 1.55;
    const fovScale = 1.02 - accelSurge * 0.055 + 0.025 * smoothstep(0.70, 1.0, state.progress);
    const yaw = -Math.atan2(chaseOffset, chaseDistance) + .025;
    const pitch = -0.165 + climbLagY * .0065 + 0.022 * smoothstep(0.72, 1, state.progress);
    const cam = {
      x: acPos.x + chaseOffset + shakeX,
      y: acPos.y + 3.35 - climbLagY * .22 - 2.85 * smoothstep(.74, 1, state.progress) + shakeY,
      z: acPos.z - chaseDistance,
      yaw,
      cosYaw: Math.cos(yaw),
      sinYaw: Math.sin(yaw),
      cosPitch: Math.cos(pitch),
      sinPitch: Math.sin(pitch),
      fov: Math.min(width, height) * 0.98 * fovScale
    };

    nozzleProjections = [-.34, .34].map((x, index) => {
      const start = projectPoint(aircraftToWorld(x, .01, -4.06, acPos), cam, width, height);
      const end = projectPoint(aircraftToWorld(x, .01, -7.55, acPos), cam, width, height);
      return { start, end, phase: index * 1.8 };
    }).filter(nozzle => nozzle.start && nozzle.end);

    // Runway exhaust reflection projection (fades out cleanly as aircraft climbs above tarmac)
    if (altMeters < 22) {
      const gNear = projectPoint({ x: acPos.x, y: 0.02, z: acPos.z - 4.4 }, cam, width, height);
      const gFar = projectPoint({ x: acPos.x, y: 0.02, z: acPos.z - 10.6 }, cam, width, height);
      exhaustGroundReflect = (gNear && gFar) ? {
        near: gNear,
        far: gFar,
        fade: 1 - smoothstep(0, 20, altMeters),
        radiusPx: clamp(gNear.scale * 0.56, 8 * dpr, 54 * dpr)
      } : null;
    } else {
      exhaustGroundReflect = null;
    }

    const enginePower = .30 + .70 * smoothstep(.025, .32, state.progress) - .52 * smoothstep(.78, 1, state.progress);
    const landingStrength = smoothstep(0.35, 0.85, state.gearDeploy);
    lightProjections = {
      navLeft: projectPoint(aircraftToWorld(-4.52, 0.03, -1.68, acPos), cam, width, height),
      navRight: projectPoint(aircraftToWorld(4.52, 0.03, -1.68, acPos), cam, width, height),
      strobeLeft: projectPoint(aircraftToWorld(-4.52, 0.03, -2.58, acPos), cam, width, height),
      strobeRight: projectPoint(aircraftToWorld(4.52, 0.03, -2.58, acPos), cam, width, height),
      beaconDorsal: projectPoint(aircraftToWorld(0, 0.77, 0.45, acPos), cam, width, height),
      beaconFin: projectPoint(aircraftToWorld(0, 2.72, -3.38, acPos), cam, width, height),
      hudGlint: projectPoint(aircraftToWorld(0, 0.94, 3.68, acPos), cam, width, height)
    };

    // 3. Starry Night Sky, Distant Gangshan Mountain Ridge & Horizon Mist
    const horizonPt = projectPoint({ x: 0, y: 0, z: cam.z + 4000 }, cam, width, height);
    const horizonY = horizonPt ? horizonPt.sy : height * 0.48;

    // Parallax Starfield above horizon (naturally fades near horizon mist, soft starlight halo on hero stars)
    if (horizonY > 20) {
      const starParallaxX = cam.yaw * width * 0.45;
      const starParallaxY = cam.pitch * height * 0.45;
      ctx.save();
      for (let i = 0; i < STARS.length; i++) {
        const st = STARS[i];
        const sx = ((st.u * width + starParallaxX) % width + width) % width;
        const sy = st.v * horizonY + starParallaxY * 0.25;
        if (sy < 6 || sy > horizonY - 14) continue;
        const horizonClear = smoothstep(horizonY - 10, horizonY * 0.42, sy);
        const a = Math.min(0.95, (0.30 + st.alpha * 1.05) * horizonClear);
        if (a <= 0.05) continue;
        const [sr, sg, sb] = st.tint;
        const rad = st.size * dpr * 1.05;
        if (st.size > 1.30 && a > 0.35) {
          const halo = ctx.createRadialGradient(sx, sy, 0, sx, sy, rad * 4.2);
          halo.addColorStop(0, `rgba(${sr},${sg},${sb},${(a * 0.55).toFixed(3)})`);
          halo.addColorStop(1, `rgba(${sr},${sg},${sb},0)`);
          ctx.fillStyle = halo;
          ctx.beginPath();
          ctx.arc(sx, sy, rad * 4.2, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.fillStyle = `rgba(${sr},${sg},${sb},${a.toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(sx, sy, rad, 0, Math.PI * 2);
        ctx.fill();
        if (st.size > 1.55 && a > 0.45) {
          ctx.strokeStyle = `rgba(${sr},${sg},${sb},${(a * 0.45).toFixed(3)})`;
          ctx.lineWidth = 0.85 * dpr;
          const glint = rad * 4.2;
          ctx.beginPath();
          ctx.moveTo(sx - glint, sy);
          ctx.lineTo(sx + glint, sy);
          ctx.moveTo(sx, sy - glint * 0.85);
          ctx.lineTo(sx, sy + glint * 0.85);
          ctx.stroke();
        }
      }
      ctx.restore();
    }

    // Subtle Distant Dagangshan / Gangshan Mountain Ridge Silhouette along horizon
    const ridgeBaseY = horizonY;
    const ridgeShift = cam.yaw * width * 0.28;
    const drawMountainLayer = (ampScale, freqOff, fillCol, rimCol) => {
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(0, ridgeBaseY + 2);
      const segs = 72;
      for (let i = 0; i <= segs; i++) {
        const u = i / segs;
        const x = u * width;
        const ang = u * Math.PI * 2 + ridgeShift / Math.max(1, width) + freqOff;
        // Gentle Gangshan coastal plain with iconic table-top Dagangshan hump to the northeast
        const envelope = Math.max(0, Math.sin(u * Math.PI));
        const profile =
          Math.max(0, Math.sin(ang * 1.4 + 0.6)) * 0.48 +
          Math.max(0, Math.sin(ang * 3.1 - 0.8)) * 0.28 +
          Math.max(0, Math.cos(ang * 5.7 + 1.2)) * 0.14 +
          Math.exp(-Math.pow((u - 0.72) / 0.095, 2)) * 0.72;
        const y = ridgeBaseY - profile * height * ampScale * (0.42 + 0.58 * envelope);
        ctx.lineTo(x, y);
      }
      ctx.lineTo(width, ridgeBaseY + 2);
      ctx.closePath();
      ctx.fillStyle = fillCol;
      ctx.fill();
      if (rimCol) {
        ctx.strokeStyle = rimCol;
        ctx.lineWidth = 0.9 * dpr;
        ctx.stroke();
      }
      ctx.restore();
    };
    drawMountainLayer(0.042, 0.4, 'rgba(13, 23, 42, 0.78)', 'rgba(132, 162, 206, 0.14)');
    drawMountainLayer(0.025, 1.9, 'rgba(10, 18, 34, 0.92)', null);

    ctx.fillStyle = theme.groundFill;
    ctx.fillRect(0, Math.max(0, horizonY), width, height - Math.max(0, horizonY));

    // Atmospheric champagne-indigo night horizon glow
    const mistSpan = Math.max(40, height * 0.16);
    const horizonMist = ctx.createLinearGradient(0, horizonY - mistSpan, 0, horizonY + mistSpan * 0.55);
    horizonMist.addColorStop(0, 'rgba(17, 28, 48, 0)');
    horizonMist.addColorStop(0.58, 'rgba(62, 88, 134, 0.16)');
    horizonMist.addColorStop(0.76, 'rgba(225, 191, 136, 0.11)');
    horizonMist.addColorStop(1, 'rgba(8, 15, 29, 0)');
    ctx.fillStyle = horizonMist;
    ctx.fillRect(0, Math.max(0, horizonY - mistSpan), width, mistSpan * 1.55);

    ctx.lineWidth = 1 * dpr;

    for (let gx = -120; gx <= 120; gx += 15) {
      if (Math.abs(gx) <= 18) continue;
      const pNear = projectPoint({ x: gx, y: 0, z: cam.z + 2 }, cam, width, height);
      const pFar = projectPoint({ x: gx, y: 0, z: cam.z + 820 }, cam, width, height);
      if (pNear && pFar) {
        const lateralFade = 1 - smoothstep(45, 125, Math.abs(gx));
        const gGrad = ctx.createLinearGradient(pNear.sx, pNear.sy, pFar.sx, pFar.sy);
        gGrad.addColorStop(0, `rgba(225, 191, 136, ${(0.14 * lateralFade).toFixed(3)})`);
        gGrad.addColorStop(0.55, `rgba(225, 191, 136, ${(0.07 * lateralFade).toFixed(3)})`);
        gGrad.addColorStop(1, 'rgba(225, 191, 136, 0)');
        ctx.strokeStyle = gGrad;
        ctx.beginPath();
        ctx.moveTo(pNear.sx, pNear.sy);
        ctx.lineTo(pFar.sx, pFar.sy);
        ctx.stroke();
      }
    }

    const firstGridZ = Math.floor((cam.z + 4) / 25) * 25;
    for (let gz = firstGridZ; gz < cam.z + 650; gz += 25) {
      const dist = gz - cam.z;
      const fog = 1 - smoothstep(110, 620, dist);
      if (fog <= 0.02) continue;
      const pL = projectPoint({ x: -120, y: 0, z: gz }, cam, width, height);
      const pR = projectPoint({ x:  120, y: 0, z: gz }, cam, width, height);
      if (pL && pR) {
        ctx.strokeStyle = `rgba(225, 191, 136, ${(0.13 * fog).toFixed(3)})`;
        ctx.beginPath();
        ctx.moveTo(pL.sx, pL.sy);
        ctx.lineTo(pR.sx, pR.sy);
        ctx.stroke();
      }
    }

    const horizonGrad = ctx.createLinearGradient(0, 0, width, 0);
    horizonGrad.addColorStop(0, 'rgba(225, 191, 136, 0.08)');
    horizonGrad.addColorStop(0.5, 'rgba(225, 191, 136, 0.36)');
    horizonGrad.addColorStop(1, 'rgba(225, 191, 136, 0.08)');
    ctx.strokeStyle = horizonGrad;
    ctx.lineWidth = 1.25 * dpr;
    ctx.beginPath();
    ctx.moveTo(0, horizonY);
    ctx.lineTo(width, horizonY);
    ctx.stroke();

    // 4. Runway 36 -> 18 Surface, Depth-Fogged Markings & Night Airport Lighting
    const rwyHalfWidth = 16.0;
    // Keep both near corners in front of the camera as it swings to starboard.
    const nearClearance = 2 + (rwyHalfWidth + Math.abs(cam.x)) * Math.abs(Math.tan(cam.yaw));
    const rwyNearZ = Math.max(-22, cam.z + nearClearance);
    const rwyFarZ = 2400;

    const rwyCorners = [
      projectPoint({ x: -rwyHalfWidth, y: 0, z: rwyNearZ }, cam, width, height),
      projectPoint({ x:  rwyHalfWidth, y: 0, z: rwyNearZ }, cam, width, height),
      projectPoint({ x:  rwyHalfWidth, y: 0, z: rwyFarZ }, cam, width, height),
      projectPoint({ x: -rwyHalfWidth, y: 0, z: rwyFarZ }, cam, width, height)
    ];

    if (rwyCorners.every(Boolean)) {
      const rwyGrad = ctx.createLinearGradient(0, Math.max(rwyCorners[0].sy, rwyCorners[1].sy), 0, Math.min(rwyCorners[2].sy, rwyCorners[3].sy));
      rwyGrad.addColorStop(0, '#132037');
      rwyGrad.addColorStop(0.55, theme.rwyFill);
      rwyGrad.addColorStop(1, theme.skyBottom);
      ctx.fillStyle = rwyGrad;
      ctx.beginPath();
      ctx.moveTo(rwyCorners[0].sx, rwyCorners[0].sy);
      ctx.lineTo(rwyCorners[1].sx, rwyCorners[1].sy);
      ctx.lineTo(rwyCorners[2].sx, rwyCorners[2].sy);
      ctx.lineTo(rwyCorners[3].sx, rwyCorners[3].sy);
      ctx.closePath();
      ctx.fill();

      // Distance-faded runway edge lines
      ctx.lineWidth = 1.9 * dpr;
      for (const [nearCorner, farCorner] of [[rwyCorners[0], rwyCorners[3]], [rwyCorners[1], rwyCorners[2]]]) {
        const edgeGrad = ctx.createLinearGradient(nearCorner.sx, nearCorner.sy, farCorner.sx, farCorner.sy);
        edgeGrad.addColorStop(0, 'rgba(187, 156, 110, 0.85)');
        edgeGrad.addColorStop(0.55, 'rgba(187, 156, 110, 0.42)');
        edgeGrad.addColorStop(1, 'rgba(187, 156, 110, 0.05)');
        ctx.strokeStyle = edgeGrad;
        ctx.beginPath();
        ctx.moveTo(nearCorner.sx, nearCorner.sy);
        ctx.lineTo(farCorner.sx, farCorner.sy);
        ctx.stroke();
      }
    }

    ctx.strokeStyle = theme.rwyMarking;
    ctx.lineWidth = 1.8 * dpr;

    for (const [from, to] of [[-17, -3], [rwyFarZ - 17, rwyFarZ - 3]]) {
      const fog = 1 - smoothstep(180, 900, Math.max(0, from - cam.z));
      if (fog <= 0.03) continue;
      ctx.save();
      ctx.globalAlpha = fog;
      for (const kx of [-13, -10.4, -7.8, -5.2, -2.6, 2.6, 5.2, 7.8, 10.4, 13]) {
        const p1 = projectPoint({ x: kx, y: 0.01, z: from }, cam, width, height);
        const p2 = projectPoint({ x: kx, y: 0.01, z: to }, cam, width, height);
        if (!p1 || !p2) continue;
        ctx.beginPath();
        ctx.moveTo(p1.sx, p1.sy);
        ctx.lineTo(p2.sx, p2.sy);
        ctx.stroke();
      }
      ctx.restore();
    }

    ctx.lineWidth = 2.4 * dpr;
    drawRunwayNumber3D(ctx, cam, width, height, '36', 26, 17, 4.2, 1);
    drawRunwayNumber3D(ctx, cam, width, height, '18', rwyFarZ - 48, 17, 4.2, -1);

    // Distance-fogged centerline dashes + recessed centerline micro-lights
    ctx.lineWidth = 2.0 * dpr;
    const startDashZ = Math.max(54, Math.floor((cam.z + 2) / 30) * 30);
    for (let dz = startDashZ; dz < Math.min(cam.z + 900, rwyFarZ - 64); dz += 30) {
      const fog = 1 - smoothstep(150, 860, dz - cam.z);
      if (fog <= 0.02) continue;
      const p1 = projectPoint({ x: 0, y: 0.01, z: dz }, cam, width, height);
      const p2 = projectPoint({ x: 0, y: 0.01, z: dz + 16 }, cam, width, height);
      if (p1 && p2) {
        ctx.strokeStyle = `rgba(237, 214, 173, ${(0.88 * fog).toFixed(3)})`;
        ctx.beginPath();
        ctx.moveTo(p1.sx, p1.sy);
        ctx.lineTo(p2.sx, p2.sy);
        ctx.stroke();
      }
      const pMid = projectPoint({ x: 0, y: 0.02, z: dz + 23 }, cam, width, height);
      if (pMid && dz - cam.z < 520) {
        const cr = clamp(pMid.scale * 0.045, 0.9 * dpr, 2.6 * dpr);
        drawRadialGlow(ctx, pMid.sx, pMid.sy, cr * 0.5, cr * 3.4,
          'rgba(255,248,232,0.85)', 'rgba(243,223,185,0.42)', 'rgba(243,223,185,0)', fog * 0.85);
      }
    }

    for (let bz = 140; bz < 1500; bz += 220) {
      if (bz < cam.z + 2 || bz > cam.z + 750) continue;
      const fog = 1 - smoothstep(140, 720, bz - cam.z);
      if (fog <= 0.02) continue;
      ctx.strokeStyle = `rgba(237, 214, 173, ${(0.85 * fog).toFixed(3)})`;
      [-1, 1].forEach(side => {
        [4.5, 6.2, 7.9].forEach(bx => {
          const p1 = projectPoint({ x: side * bx, y: 0.01, z: bz }, cam, width, height);
          const p2 = projectPoint({ x: side * bx, y: 0.01, z: bz + 26 }, cam, width, height);
          if (p1 && p2) {
            ctx.beginPath();
            ctx.moveTo(p1.sx, p1.sy);
            ctx.lineTo(p2.sx, p2.sy);
            ctx.stroke();
          }
        });
      });
    }

    // Runway 36 green threshold lights (visible at start of takeoff roll)
    if (cam.z < -21) {
      for (const tx of [-14, -10.5, -7, -3.5, 3.5, 7, 10.5, 14]) {
        const pThr = projectPoint({ x: tx, y: 0.35, z: -19.5 }, cam, width, height);
        if (!pThr) continue;
        const tr = clamp(pThr.scale * 0.075, 1.3 * dpr, 3.6 * dpr);
        drawRadialGlow(ctx, pThr.sx, pThr.sy, tr * 0.45, tr * 3.8,
          'rgba(230,255,242,0.95)', 'rgba(75,227,160,0.65)', 'rgba(75,227,160,0)', 0.88);
      }
    }

    // Runway edge lights with warm-gold bloom & wet-tarmac surface reflections
    const firstLightZ = Math.max(0, Math.floor((cam.z + 3) / 20) * 20);
    for (let lz = firstLightZ; lz < cam.z + 460; lz += 20) {
      const dist = lz - cam.z;
      const fog = 1 - smoothstep(140, 450, dist);
      if (fog <= 0.03) continue;
      [-1, 1].forEach(side => {
        const lx = side * (rwyHalfWidth + 1.2);
        const pBase = projectPoint({ x: lx, y: 0, z: lz }, cam, width, height);
        const pTop = projectPoint({ x: lx, y: 0.55, z: lz }, cam, width, height);
        if (pBase && pTop) {
          ctx.strokeStyle = `rgba(39, 57, 85, ${(0.85 * fog).toFixed(3)})`;
          ctx.lineWidth = 1.2 * dpr;
          ctx.beginPath();
          ctx.moveTo(pBase.sx, pBase.sy);
          ctx.lineTo(pTop.sx, pTop.sy);
          ctx.stroke();

          const r = clamp(pTop.scale * 0.08, 1.15 * dpr, 3.4 * dpr);

          // Subtle champagne-gold reflection streak on runway apron below lamp
          const reflH = r * 4.5;
          const reflGrad = ctx.createLinearGradient(pBase.sx, pBase.sy, pBase.sx, pBase.sy + reflH);
          reflGrad.addColorStop(0, `rgba(245, 207, 134, ${(0.24 * fog).toFixed(3)})`);
          reflGrad.addColorStop(1, 'rgba(245, 207, 134, 0)');
          ctx.fillStyle = reflGrad;
          ctx.beginPath();
          ctx.ellipse(pBase.sx, pBase.sy + reflH * 0.35, r * 1.15, reflH * 0.5, 0, 0, Math.PI * 2);
          ctx.fill();

          // Warm outer halo + bright champagne-white lamp core
          drawRadialGlow(ctx, pTop.sx, pTop.sy, r * 0.65, r * 4.2,
            'rgba(255,250,234,0.98)', 'rgba(245,207,134,0.58)', 'rgba(245,207,134,0)', fog * 0.95);
        }
      });
    }

    // Soft dual-layer Nose-Gear Landing Light Cone projected onto runway surface ahead of aircraft
    if (landingStrength > 0.02 && altMeters < 48) {
      const coneFade = landingStrength * (1 - smoothstep(0, 45, altMeters));
      const beamStartZ = acPos.z + 5.2 + altMeters * 1.6;
      const beamEndZ = beamStartZ + 96 + state.pitchDeg * 4.2;
      const drawBeamLayer = (nearHalfW, farHalfW, peakAlpha) => {
        const pNearL = projectPoint({ x: -nearHalfW, y: 0.02, z: beamStartZ }, cam, width, height);
        const pNearR = projectPoint({ x:  nearHalfW, y: 0.02, z: beamStartZ }, cam, width, height);
        const pFarR  = projectPoint({ x:  farHalfW,  y: 0.02, z: beamEndZ }, cam, width, height);
        const pFarL  = projectPoint({ x: -farHalfW,  y: 0.02, z: beamEndZ }, cam, width, height);
        if (!pNearL || !pNearR || !pFarR || !pFarL) return;
        const nearMidX = (pNearL.sx + pNearR.sx) * 0.5;
        const nearMidY = (pNearL.sy + pNearR.sy) * 0.5;
        const farMidX = (pFarL.sx + pFarR.sx) * 0.5;
        const farMidY = (pFarL.sy + pFarR.sy) * 0.5;
        const beamGrad = ctx.createLinearGradient(nearMidX, nearMidY, farMidX, farMidY);
        beamGrad.addColorStop(0, `rgba(255, 246, 224, ${(peakAlpha * coneFade).toFixed(3)})`);
        beamGrad.addColorStop(0.45, `rgba(245, 220, 172, ${(peakAlpha * 0.48 * coneFade).toFixed(3)})`);
        beamGrad.addColorStop(1, 'rgba(245, 220, 172, 0)');
        ctx.save();
        ctx.globalCompositeOperation = 'screen';
        ctx.fillStyle = beamGrad;
        ctx.beginPath();
        ctx.moveTo(pNearL.sx, pNearL.sy);
        ctx.lineTo(pNearR.sx, pNearR.sy);
        ctx.lineTo(pFarR.sx, pFarR.sy);
        ctx.lineTo(pFarL.sx, pFarL.sy);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      };
      drawBeamLayer(1.8, 13.5, 0.09);
      drawBeamLayer(0.95, 7.2, 0.16);
    }

    const glowCenter = projectPoint(acPos, cam, width, height);
    if (glowCenter) {
      const { sx, sy } = glowCenter;
      const glow = ctx.createRadialGradient(sx, sy, 0, sx, sy, Math.min(width * .64, height * .53));
      glow.addColorStop(0, light);
      glow.addColorStop(1, 'transparent');
      ctx.save();
      ctx.globalAlpha = .36 + .64 * smoothstep(.36, .70, state.progress);
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, width, height);
      ctx.restore();
    }

    // 5. Two-Layer Soft Altitude-Aware Ground Shadow on Runway Surface
    const shadowOutlineLocal = [
      { x: 0, y: 0, z: 7.8 },
      { x: 0.9, y: 0, z: 1.5 },
      { x: 4.65, y: 0, z: -1.45 },
      { x: 4.50, y: 0, z: -2.40 },
      { x: 0.82, y: 0, z: -2.10 },
      { x: 2.35, y: 0, z: -3.50 },
      { x: 2.15, y: 0, z: -4.05 },
      { x: 0, y: 0, z: -3.90 },
      { x: -2.15, y: 0, z: -4.05 },
      { x: -2.35, y: 0, z: -3.50 },
      { x: -0.82, y: 0, z: -2.10 },
      { x: -4.50, y: 0, z: -2.40 },
      { x: -4.65, y: 0, z: -1.45 },
      { x: -0.9, y: 0, z: 1.5 }
    ];
    const altSpread = 1 + clamp(altMeters * 0.012, 0, 0.35);
    const drawGroundShadowLayer = (scaleFactor, alpha) => {
      const pts = shadowOutlineLocal.map(lp => {
        const wp = aircraftToWorld(lp.x * scaleFactor, lp.y, lp.z * scaleFactor, acPos);
        return projectPoint({ x: wp.x, y: 0.02, z: wp.z }, cam, width, height);
      }).filter(Boolean);
      if (pts.length <= 4 || alpha <= 0.005) return;
      ctx.save();
      ctx.fillStyle = '#050b16';
      ctx.globalAlpha = alpha;
      ctx.beginPath();
      pts.forEach((sp, idx) => {
        if (idx === 0) ctx.moveTo(sp.sx, sp.sy);
        else ctx.lineTo(sp.sx, sp.sy);
      });
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    };
    const shadowFade = 1 - smoothstep(0, 75, altMeters);
    drawGroundShadowLayer(1.12 * altSpread, 0.11 * shadowFade);
    drawGroundShadowLayer(0.98 * altSpread, 0.16 * shadowFade);

    // 6. Unified Depth-Sorted 3D Aircraft Rendering (Real-Time 3D Shaded Livery + Watertight HLR)
    const renderables = buildAJTRenderables(state, acPos, cam, width, height, theme, altMeters, enginePower);

    renderables.sort((a, b) => b.depth - a.depth);

    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';

    renderables.forEach(item => {
      if (item.type === 'face') {
        const pts = item.scrPts;
        ctx.beginPath();
        for (let i = 0; i < pts.length; i++) {
          if (i === 0) ctx.moveTo(pts[i].sx, pts[i].sy);
          else ctx.lineTo(pts[i].sx, pts[i].sy);
        }
        ctx.closePath();

        // Fill with authentic AJT livery color + 1px seam seal to prevent anti-aliasing gaps
        const fillCol = item.fillColor || theme.occludeFill;
        ctx.fillStyle = fillCol;
        ctx.fill();
        ctx.strokeStyle = fillCol;
        ctx.lineWidth = 1.15 * dpr;
        ctx.stroke();

        // Draw visible silhouette, crease & livery boundary edges
        if (item.edges && item.edges.length > 0) {
          item.edges.forEach(e => {
            const pA = pts[e.i0];
            const pB = pts[e.i1];
            if (e.style === 'primary') {
              ctx.strokeStyle = theme.primaryLine;
              ctx.lineWidth = 1.95 * dpr;
            } else if (e.style === 'secondary') {
              ctx.strokeStyle = theme.secondaryLine;
              ctx.lineWidth = 1.3 * dpr;
            } else if (e.style === 'accent') {
              ctx.strokeStyle = theme.accentLine;
              ctx.lineWidth = 1.6 * dpr;
            } else {
              ctx.strokeStyle = theme.detailLine;
              ctx.lineWidth = 0.85 * dpr;
            }
            ctx.beginPath();
            ctx.moveTo(pA.sx, pA.sy);
            ctx.lineTo(pB.sx, pB.sy);
            ctx.stroke();
          });
        }
      } else if (item.type === 'segment') {
        if (item.style === 'primary') {
          ctx.strokeStyle = theme.primaryLine;
          ctx.lineWidth = 2.2 * dpr;
        } else if (item.style === 'secondary') {
          ctx.strokeStyle = theme.secondaryLine;
          ctx.lineWidth = 1.45 * dpr;
        } else {
          ctx.strokeStyle = theme.detailLine;
          ctx.lineWidth = 0.95 * dpr;
        }
        ctx.beginPath();
        ctx.moveTo(item.pa.sx, item.pa.sy);
        ctx.lineTo(item.pb.sx, item.pb.sy);
        ctx.stroke();
      }
    });

    drawFinMarkings(acPos, cam, width, height, theme);

    // Dual-layer soft wingtip condensation vortices (tapered outer mist + crisp core filament)
    const vortexStrength = smoothstep(0.43, 0.58, state.progress);
    if (vortexStrength > 0.02) {
      const vPhase = state.distanceM * 0.25;
      [-1, 1].forEach(side => {
        const pts = [];
        const steps = 28;
        for (let i = 0; i <= steps; i++) {
          const t = i / steps;
          const lp = wingtipWakePoint(side, t, vPhase, vortexStrength);
          const wp = aircraftToWorld(lp.x, lp.y, lp.z, acPos);
          wp.y = Math.max(0.15, wp.y - t * 0.30);
          const sp = projectPoint(wp, cam, width, height);
          if (sp) pts.push({ sx: sp.sx, sy: sp.sy, t });
        }
        if (pts.length > 2) {
          ctx.save();
          ctx.lineCap = 'round';
          for (let i = 0; i < pts.length - 1; i++) {
            const a = pts[i];
            const b = pts[i + 1];
            const fade = Math.pow(1 - a.t, 1.35) * vortexStrength;
            if (fade <= 0.015) continue;

            // Soft wide condensation outer halo
            ctx.strokeStyle = `rgba(186, 214, 246, ${(fade * 0.22).toFixed(3)})`;
            ctx.lineWidth = lerp(4.6, 1.2, a.t) * dpr;
            ctx.beginPath();
            ctx.moveTo(a.sx, a.sy);
            ctx.lineTo(b.sx, b.sy);
            ctx.stroke();

            // Crisp luminous vapor core
            ctx.strokeStyle = `rgba(232, 244, 255, ${(fade * 0.58).toFixed(3)})`;
            ctx.lineWidth = lerp(1.35, 0.35, a.t) * dpr;
            ctx.beginPath();
            ctx.moveTo(a.sx, a.sy);
            ctx.lineTo(b.sx, b.sy);
            ctx.stroke();
          }
          ctx.restore();
        }
      });
    }

    // LERX High-AoA Strake Condensation Vapor (streams over inner wings during rotation & early climb)
    const lerxVapor = smoothstep(0.45, 0.60, state.progress) * (1 - 0.55 * smoothstep(0.76, 0.96, state.progress));
    if (lerxVapor > 0.03) {
      [-1, 1].forEach(side => {
        for (const stream of [0, 1]) {
          const pts = [];
          const steps = 16;
          for (let i = 0; i <= steps; i++) {
            const t = i / steps;
            const lx = side * (lerp(0.98 + stream * 0.14, 1.62 + stream * 0.24, t) + Math.sin(t * 7 - state.distanceM * 0.12) * 0.04);
            const ly = lerp(0.32, 0.44 + stream * 0.05, t) + Math.sin(t * Math.PI) * 0.09;
            const lz = lerp(1.85 - stream * 0.35, -3.2 - stream * 0.4, t);
            const sp = projectPoint(aircraftToWorld(lx, ly, lz, acPos), cam, width, height);
            if (sp) pts.push({ sx: sp.sx, sy: sp.sy, t });
          }
          if (pts.length > 2) {
            ctx.save();
            ctx.globalCompositeOperation = 'screen';
            ctx.lineCap = 'round';
            for (let i = 0; i < pts.length - 1; i++) {
              const a = pts[i];
              const b = pts[i + 1];
              const env = Math.sin(a.t * Math.PI) * (1 - a.t * 0.35) * lerxVapor;
              if (env <= 0.015) continue;
              ctx.strokeStyle = `rgba(222, 238, 255, ${(env * (stream === 0 ? 0.30 : 0.19)).toFixed(3)})`;
              ctx.lineWidth = lerp(2.8, 7.6, a.t) * dpr;
              ctx.beginPath();
              ctx.moveTo(a.sx, a.sy);
              ctx.lineTo(b.sx, b.sy);
              ctx.stroke();
            }
            ctx.restore();
          }
        }
      });
    }

    ctx.restore();
  }

  if (!ctx || !exhaust) return null;

  let frame = null;
  let target;
  let renderedProgress = null;
  let lastExhaustFrame = -Infinity;

  function renderFrame(now) {
    const { progress, width: viewportWidth, height: viewportHeight, pixelRatio } = target;
    const area = Math.max(1, viewportWidth * viewportHeight);
    // Unlock crisp HiDPI / Retina rendering on main scene (redraws only when scrolling/resizing)
    const ratio = Math.max(1, Math.min(2, pixelRatio, Math.sqrt(2600000 / area)));
    const width = Math.max(1, Math.round(viewportWidth * ratio));
    const height = Math.max(1, Math.round(viewportHeight * ratio));
    // Keep animated glow overlay lean while mapping 1:1 to main canvas coordinates
    const overlayRatio = Math.max(1, Math.min(ratio, Math.sqrt(1200000 / area)));
    const overlayWidth = Math.max(1, Math.round(viewportWidth * overlayRatio));
    const overlayHeight = Math.max(1, Math.round(viewportHeight * overlayRatio));

    const resized = canvas.width !== width || canvas.height !== height ||
      exhaustCanvas.width !== overlayWidth || exhaustCanvas.height !== overlayHeight;
    if (resized) {
      canvas.width = width;
      canvas.height = height;
      exhaustCanvas.width = overlayWidth;
      exhaustCanvas.height = overlayHeight;
    }
    const moved = resized || renderedProgress !== progress;
    if (moved) {
      state.progress = progress;
      updateKinematics(progress);
      renderScene(ratio);
      renderedProgress = progress;
    }
    const p = state.progress;
    if (moved || now - lastExhaustFrame >= 16) {
      const power = .30 + .70 * smoothstep(.025, .32, p) - .52 * smoothstep(.78, 1, p);
      drawExhaust(now, power);
      lastExhaustFrame = now;
    }
    frame = requestAnimationFrame(renderFrame);
  }

  return {
    update(next) {
      if (!next.visible) {
        if (frame !== null) cancelAnimationFrame(frame);
        frame = null;
        return;
      }
      target = next;
      if (frame === null) frame = requestAnimationFrame(renderFrame);
    },
  };
}

const ajtSceneScript = typeof document === 'undefined' ? null : document.currentScript.src;

function createAjtScene(canvas, exhaustCanvas) {
  const pageColors = getComputedStyle(document.documentElement);
  const colors = {
    night: pageColors.getPropertyValue('--bg-deep').trim() || '#080f1d',
    navy: pageColors.getPropertyValue('--bg-navy').trim() || '#111c30',
    light: pageColors.getPropertyValue('--glow-hero').trim() || 'rgba(71,101,163,.22)',
  };
  let worker;
  if (typeof Worker === 'function' && typeof canvas.transferControlToOffscreen === 'function') {
    try {
      worker = new Worker(ajtSceneScript);
    } catch {
      // Local file previews can disallow workers.
    }
  }

  let renderer;
  let latest;
  let sent;
  let ready = false;
  let awaitingWorker = false;
  let transferStarted = false;

  function startFallback() {
    if (worker) worker.terminate();
    worker = null;
    if (transferStarted) {
      const flightReplacement = canvas.cloneNode(false);
      const exhaustReplacement = exhaustCanvas.cloneNode(false);
      canvas.replaceWith(flightReplacement);
      exhaustCanvas.replaceWith(exhaustReplacement);
      canvas = flightReplacement;
      exhaustCanvas = exhaustReplacement;
    }
    renderer = createAjtRenderer(canvas, exhaustCanvas, colors);
    if (renderer && latest) renderer.update(latest);
  }

  function sendLatest() {
    // Keep one message in flight so scrolling cannot queue stale poses.
    if (!ready || awaitingWorker || !latest || latest === sent) return;
    sent = latest;
    awaitingWorker = true;
    worker.postMessage({ state: sent });
  }

  if (worker) {
    worker.onmessage = ({ data }) => {
      if (data === 'ready') {
        try {
          transferStarted = true;
          const flight = canvas.transferControlToOffscreen();
          const exhaust = exhaustCanvas.transferControlToOffscreen();
          worker.postMessage({ flight, exhaust, colors }, [flight, exhaust]);
          ready = true;
        } catch {
          startFallback();
          return;
        }
      } else if (data === 'failed') {
        startFallback();
        return;
      } else {
        awaitingWorker = false;
      }
      sendLatest();
    };
    worker.onerror = event => {
      event.preventDefault();
      startFallback();
    };
  } else {
    startFallback();
    if (!renderer) return null;
  }

  function update(progress, visible, width, height) {
    const pixelRatio = window.devicePixelRatio || 1;
    if (latest && latest.progress === progress && latest.visible === visible &&
        latest.width === width && latest.height === height &&
        latest.pixelRatio === pixelRatio) return;
    latest = { progress, visible, width, height, pixelRatio };
    if (worker) sendLatest();
    else if (renderer) renderer.update(latest);
  }

  return { update };
}

if (typeof document === 'undefined') {
  if (typeof requestAnimationFrame !== 'function') {
    postMessage('failed');
  } else {
    let renderer;
    self.onmessage = ({ data }) => {
      if (data.flight) {
        renderer = createAjtRenderer(data.flight, data.exhaust, data.colors);
        if (!renderer) postMessage('failed');
      } else if (renderer) {
        renderer.update(data.state);
        postMessage('received');
      }
    };
    postMessage('ready');
  }
}
