(function () {
  var mobileMenuBtn = document.getElementById('mobile-menu-btn');
  var mobileMenu = document.getElementById('mobile-menu');
  var iconOpen = document.getElementById('menu-icon-open');
  var iconClose = document.getElementById('menu-icon-close');
  var registerLink = document.querySelector('.header-register-button');
  var main = document.getElementById('main-content');

  function setMobileMenu(open) {
    mobileMenu.hidden = !open;
    iconOpen.toggleAttribute('hidden', open);
    iconClose.toggleAttribute('hidden', !open);
    mobileMenuBtn.setAttribute('aria-expanded', String(open));
    mobileMenuBtn.setAttribute('aria-label', open ? '關閉導覽選單' : '開啟導覽選單');
  }

  mobileMenuBtn.hidden = false;
  mobileMenuBtn.addEventListener('click', function () {
    setMobileMenu(mobileMenu.hidden);
  });
  document.querySelectorAll('.mobile-nav-link, .header-register-button').forEach(function (link) {
    link.addEventListener('click', function () {
      setMobileMenu(false);
      var destination = link.hash && document.querySelector(link.hash);
      if (destination) destination.focus({ preventScroll: true });
    });
  });
  mobileMenu.querySelectorAll('a').forEach(function (link) {
    document.querySelector(link.hash).tabIndex = -1;
  });
  document.addEventListener('keydown', function (event) {
    var sensorDialog = document.getElementById('sensor-modal');
    if (event.key === 'Escape' && !event.defaultPrevented && !mobileMenu.hidden && !document.getElementById('info-modal').open && !(sensorDialog && sensorDialog.open)) {
      setMobileMenu(false);
      mobileMenuBtn.focus();
    }
  });
  matchMedia('(max-width: 900px)').addEventListener('change', function (event) {
    if (event.matches) return;
    if (mobileMenu.contains(document.activeElement) || document.activeElement === mobileMenuBtn) {
      registerLink.focus({ preventScroll: true });
    }
    setMobileMenu(false);
  });

  var siteHeader = document.querySelector('.site-header');
  var opening = document.getElementById('hero');
  var openingStage = opening.querySelector('.opening-stage');
  var headerInner = document.querySelector('.header-inner');
  var openingProgressNav = document.getElementById('opening-progress');
  var openingDots = openingProgressNav ? Array.from(openingProgressNav.querySelectorAll('.opening-dot')) : [];
  var navSectionLinks = Array.from(document.querySelectorAll('.desktop-nav a[href^="#"], .mobile-menu a[href^="#"]'));
  var trackedSections = ['#journal', '#info', '#schedule', '#faq']
    .map(function (sel) { return document.querySelector(sel); })
    .filter(Boolean);
  var activeNavHash = '';
  var lastTakeoffFlight = 0;
  var heroStage = opening.querySelector('.hero-stage');
  var invitationCaption = opening.querySelector('.invitation-caption');
  var ticketPlane = opening.querySelector('.tear-ticket-plane');
  var ticketTab = opening.querySelector('.tear-ticket-tab');
  var ticketArrival = opening.querySelector('.ticket-stage .scene-arrival');
  var ticketBaseRx = 6;
  var ticketBaseRy = -6;
  var ticketBaseRz = -2.5;
  var ticketBaseLx = -0.35;
  var ticketBaseLy = -0.25;
  var ticketTiltRx = 0;
  var ticketTiltRy = 0;
  var ticketTargetRx = 0;
  var ticketTargetRy = 0;
  var ticketInputMode = 'scroll'; // 'scroll' | 'mouse' | 'sensor'
  var ticketLightX = -0.35;
  var ticketLightY = -0.25;
  var ticketTargetLx = -0.35;
  var ticketTargetLy = -0.25;
  var ticketTiltFrame = 0;
  var ticketLastFrameTime = 0;
  var sensorActive = false;
  var sensorBaseX = null;
  var sensorBaseY = null;
  var sensorListening = false;
  var countdownArrival = opening.querySelector('.countdown-stage .scene-arrival');
  var takeoffScene = opening.querySelector('.takeoff-scene');
  var takeoffCaption = takeoffScene.querySelector('.takeoff-caption');
  var mottoScene = opening.querySelector('.ball-motto');
  var mottoStage = mottoScene.querySelector('.motto-stage');
  var ajtScriptUrl = (document.currentScript && document.currentScript.dataset.ajtSrc) || 'assets/js/ajt-scene.js?v=20270319-ajt-b';
  var takeoffRenderer = null;
  var ajtLoadStarted = false;
  var ajtUnavailable = false;
  takeoffScene.hidden = false;

  // Distances are expressed as fractions of one stable stage height.
  var titlePhase = { layer: opening.querySelector('.hero-copy'), enter: 0, hold: 0.14, exit: 0.24 };
  var logoPhase = { layer: opening.querySelector('.hero-orbit'), enter: 0.58, hold: 0.22, exit: 0.58 };
  var ticketPhase = { layer: opening.querySelector('.ticket-section'), enter: 0.22, hold: 0.78, exit: 0.24 };
  var countdownPhase = { layer: opening.querySelector('.countdown'), enter: 0.24, hold: 0.40, exit: 0.24 };
  var takeoffPhase = { layer: takeoffScene, enter: 0.25, hold: 1.17, exit: 0.25 };
  var mottoPhase = { layer: mottoScene, enter: 0.25, hold: 0.64, exit: 0.22 };
  var openingPhases = [titlePhase, logoPhase, ticketPhase, countdownPhase, takeoffPhase, mottoPhase];

  function disableTakeoffScene() {
    if (ajtUnavailable) return;
    ajtUnavailable = true;
    takeoffRenderer = null;
    takeoffScene.hidden = true;
    var takeoffDot = openingProgressNav && openingProgressNav.querySelector('[data-phase="4"]');
    if (takeoffDot) takeoffDot.hidden = true;
    var idx = openingPhases.indexOf(takeoffPhase);
    if (idx !== -1) {
      openingPhases.splice(idx, 1);
      measureOpening();
    }
  }

  function initTakeoffRenderer() {
    if (takeoffRenderer || ajtUnavailable) return;
    if (typeof createAjtScene !== 'function') {
      disableTakeoffScene();
      return;
    }
    takeoffRenderer = createAjtScene(
      takeoffScene.querySelector('.takeoff-flight'),
      takeoffScene.querySelector('.takeoff-exhaust')
    );
    if (!takeoffRenderer) {
      disableTakeoffScene();
      return;
    }
    takeoffScene.hidden = false;
    lastPosition = undefined;
    queueSceneUpdate();
  }

  function loadAjtScene() {
    if (ajtLoadStarted || takeoffRenderer || ajtUnavailable) return;
    ajtLoadStarted = true;
    if (typeof createAjtScene === 'function') {
      initTakeoffRenderer();
      return;
    }
    var script = document.createElement('script');
    script.src = ajtScriptUrl;
    script.async = true;
    script.onload = initTakeoffRenderer;
    script.onerror = disableTakeoffScene;
    document.head.appendChild(script);
  }

  var sceneFrame = 0;
  var openingStart = 0;
  var openingWidth = 0;
  var openingHeight = 0;
  var lastPosition;

  function limitProgress(value) {
    return Math.max(0, Math.min(1, value));
  }

  function easeScene(value) {
    var progress = limitProgress(value);
    return progress * progress * (3 - 2 * progress);
  }

  function measureOpening() {
    var headerHeight = headerInner.getBoundingClientRect().height;
    document.documentElement.style.setProperty('--header-height', headerHeight + 'px');
    openingStart = window.scrollY + opening.getBoundingClientRect().top - headerHeight;
    openingWidth = openingStage.clientWidth;
    openingHeight = openingStage.clientHeight;
    var distance = Math.max(280, Math.min(820, openingHeight));
    var position = 0;
    openingPhases.forEach(function (phase) {
      phase.start = position;
      phase.enterEnd = position + phase.enter * distance;
      phase.exitStart = phase.enterEnd + phase.hold * distance;
      phase.end = phase.exitStart + phase.exit * distance;
      position = phase.end;
    });
    opening.style.setProperty('--opening-length', Math.ceil(openingHeight + position) + 'px');
    lastPosition = undefined;
    queueSceneUpdate();
  }

  function departure(phase, position) {
    return easeScene((position - phase.exitStart) / (phase.end - phase.exitStart));
  }

  function arrival(phase, position) {
    return easeScene((position - phase.start) / (phase.enterEnd - phase.start));
  }

  function clampUnit(value) {
    return Math.max(-1, Math.min(1, value));
  }

  function applyTicket3D() {
    var rx = ticketBaseRx + ticketTiltRx;
    var ry = ticketBaseRy + ticketTiltRy;
    var rz = ticketBaseRz;

    // 3D surface normal N for rotateX(rx) rotateY(ry)
    var radX = rx * (Math.PI / 180);
    var radY = ry * (Math.PI / 180);
    var nx = Math.sin(radY);
    var ny = -Math.sin(radX) * Math.cos(radY);
    var nz = Math.cos(radX) * Math.cos(radY);

    // Real-time incident light vector L (driven by mouse on desktop, physical sensor on mobile, or scroll baseline)
    var lx = ticketLightX * 1.15;
    var ly = ticketLightY * 1.0;
    var lz = 1.25;
    var lLen = Math.hypot(lx, ly, lz);
    lx /= lLen;
    ly /= lLen;
    lz /= lLen;

    // Blinn-Phong half-vector H = normalize(L + V), V = (0, 0, 1)
    var hx = lx;
    var hy = ly;
    var hz = lz + 1;
    var hLen = Math.hypot(hx, hy, hz);
    hx /= hLen;
    hy /= hLen;
    hz /= hLen;

    var ndoth = Math.max(0, nx * hx + ny * hy + nz * hz);
    var ndotl = Math.max(0, nx * lx + ny * ly + nz * lz);
    var fresnel = Math.pow(Math.max(0, 1 - nz), 1.35);

    // Real-time planar metallic foil sheen position (driven smoothly by 2D light + 3D tilt normal)
    var sheenPos = Math.max(-18, Math.min(118, 50 + ticketLightX * 48 + ticketLightY * 16 - nx * 36 + ny * 18));

    // Dynamic shading direction + subtle diagonal sheen rotation
    var shadeRad = Math.atan2(ly - ny * 0.5, lx - nx * 0.5);
    var shadeAngle = (shadeRad * (180 / Math.PI)) + 90;
    var sheenAngle = 116 - ry * 1.4 + rx * 0.65 + ticketLightY * 12;

    // Physical intensities: subtle, restrained luxury foil response
    var foil = 0.52 + Math.pow(ndoth, 2.2) * 0.34 + fresnel * 0.20;
    var satin = 0.34 + Math.pow(ndoth, 1.6) * 0.28 + ndotl * 0.14;

    // Dynamic 1.5px metallic edge bevel catches whichever edges face the light
    var bevelX = (-lx * 1.7 + nx * 0.8);
    var bevelY = (-ly * 1.6 + ny * 0.7);
    // Soft diffused shadow shifts subtly opposite the light source without detaching
    var shadowX = (-ticketLightX * 6 + ry * 0.3);
    var shadowY = (-ticketLightY * 4 - rx * 0.25 + 8);

    ticketPlane.style.setProperty('--ticket-rx', rx.toFixed(2) + 'deg');
    ticketPlane.style.setProperty('--ticket-ry', ry.toFixed(2) + 'deg');
    ticketPlane.style.setProperty('--ticket-rz', rz.toFixed(2) + 'deg');
    ticketPlane.style.setProperty('--ticket-sheen-pos', sheenPos.toFixed(1) + '%');
    ticketPlane.style.setProperty('--ticket-sheen-angle', sheenAngle.toFixed(1) + 'deg');
    ticketPlane.style.setProperty('--ticket-shade-angle', shadeAngle.toFixed(1) + 'deg');
    ticketPlane.style.setProperty('--ticket-foil', Math.min(0.96, foil).toFixed(3));
    ticketPlane.style.setProperty('--ticket-satin', Math.min(0.76, satin).toFixed(3));
    ticketPlane.style.setProperty('--bevel-x', bevelX.toFixed(2) + 'px');
    ticketPlane.style.setProperty('--bevel-y', bevelY.toFixed(2) + 'px');
    ticketPlane.style.setProperty('--shadow-x', shadowX.toFixed(1) + 'px');
    ticketPlane.style.setProperty('--shadow-y', shadowY.toFixed(1) + 'px');
  }

  function stepTicketTilt(now) {
    ticketTiltFrame = 0;
    var dt = ticketLastFrameTime ? Math.min(0.05, (now - ticketLastFrameTime) / 1000) : 0.016;
    ticketLastFrameTime = now;

    var interactive = ticketInputMode !== 'scroll';
    var goalRx = interactive ? ticketTargetRx : 0;
    var goalRy = interactive ? ticketTargetRy : 0;
    var goalLx = interactive ? ticketTargetLx : ticketBaseLx;
    var goalLy = interactive ? ticketTargetLy : ticketBaseLy;

    // Frame-rate independent exponential smoothing (silky on 60Hz & 120Hz displays)
    var rate = ticketInputMode === 'sensor' ? 10 : 8.5;
    var alpha = 1 - Math.exp(-dt * rate);

    ticketTiltRx += (goalRx - ticketTiltRx) * alpha;
    ticketTiltRy += (goalRy - ticketTiltRy) * alpha;
    ticketLightX += (goalLx - ticketLightX) * alpha;
    ticketLightY += (goalLy - ticketLightY) * alpha;
    applyTicket3D();

    if (
      Math.abs(goalRx - ticketTiltRx) > 0.03 ||
      Math.abs(goalRy - ticketTiltRy) > 0.03 ||
      Math.abs(goalLx - ticketLightX) > 0.002 ||
      Math.abs(goalLy - ticketLightY) > 0.002
    ) {
      ticketTiltFrame = requestAnimationFrame(stepTicketTilt);
    } else {
      ticketLastFrameTime = 0;
    }
  }

  function queueTicketTilt() {
    if (!ticketTiltFrame) {
      ticketLastFrameTime = performance.now();
      ticketTiltFrame = requestAnimationFrame(stepTicketTilt);
    }
  }

  function updateTicketTear(position) {
    // Peel from the top in 3D with the bottom anchored, then let the stub tumble away.
    var holdDistance = ticketPhase.exitStart - ticketPhase.enterEnd;
    var tearStart = ticketPhase.enterEnd + holdDistance * 0.15;
    var tearEnd = ticketPhase.exitStart - holdDistance * 0.15;
    var tear = limitProgress((position - tearStart) / (tearEnd - tearStart));
    var peel = easeScene(tear / 0.52);
    var drop = easeScene((tear - 0.52) / 0.48);
    var zLift = peel * 26 + drop * 40;
    var rx = peel * 7 + drop * 16;
    var ry = -(peel * 24 + drop * 30);
    var rz = peel * 9 + drop * 14;
    var peelFlash = Math.sin(peel * Math.PI);
    ticketTab.style.transform =
      'translate3d(' + (drop * 74) + '%, ' + (drop * 42) + '%, ' + zLift.toFixed(1) + 'px) ' +
      'rotateX(' + rx.toFixed(2) + 'deg) rotateY(' + ry.toFixed(2) + 'deg) rotateZ(' + rz.toFixed(2) + 'deg)';
    ticketTab.style.opacity = 1 - drop;
    ticketTab.style.setProperty('--stub-sheen-shift', (-(peel * 28 + drop * 18)).toFixed(2) + '%');
    ticketTab.style.setProperty('--stub-foil-boost', (peelFlash * 0.22).toFixed(3));
    ticketTab.style.setProperty('--stub-satin-boost', (peelFlash * 0.20).toFixed(3));
  }

  function updateHeaderAndScrollSpy(position) {
    var scrollY = window.scrollY;
    if (siteHeader) {
      siteHeader.classList.toggle('is-scrolled', scrollY > 12);
      var ratio = limitProgress(position / Math.max(1, mottoPhase.end));
      var inOpening = scrollY > 12 && scrollY < openingStart + mottoPhase.end + 48;
      siteHeader.style.setProperty('--opening-progress', ratio.toFixed(4));
      siteHeader.style.setProperty('--opening-progress-opacity', inOpening ? '1' : '0');
    }

    var headerHeight = headerInner.getBoundingClientRect().height;
    var spyOffset = headerHeight + Math.min(220, window.innerHeight * 0.3);
    var nextHash = '';
    for (var i = 0; i < trackedSections.length; i++) {
      if (trackedSections[i].getBoundingClientRect().top <= spyOffset) {
        nextHash = '#' + trackedSections[i].id;
      }
    }
    if (nextHash !== activeNavHash) {
      activeNavHash = nextHash;
      navSectionLinks.forEach(function (link) {
        if (link.getAttribute('href') === activeNavHash) {
          link.setAttribute('aria-current', 'location');
        } else {
          link.removeAttribute('aria-current');
        }
      });
    }
  }

  function updateScrollScenes() {
    sceneFrame = 0;
    var position = Math.max(0, Math.min(mottoPhase.end, window.scrollY - openingStart));
    updateHeaderAndScrollSpy(position);
    if (position === lastPosition) return;
    lastPosition = position;

    // Each scene reaches zero at the same scroll position where the next one begins.
    var activePhaseIdx = 0;
    var bestOpacity = -1;
    openingPhases.forEach(function (phase, idx) {
      var opacity = position < phase.enterEnd ? arrival(phase, position) : 1 - departure(phase, position);
      if (opacity > bestOpacity) {
        bestOpacity = opacity;
        activePhaseIdx = idx;
      }
      if (phase.opacity === opacity) return;
      phase.opacity = opacity;
      phase.layer.style.opacity = opacity;
    });

    if (openingDots.length) {
      var activePhaseObj = openingPhases[activePhaseIdx];
      var allPhaseMap = [titlePhase, logoPhase, ticketPhase, countdownPhase, takeoffPhase, mottoPhase];
      var canonicalIdx = allPhaseMap.indexOf(activePhaseObj);
      openingDots.forEach(function (dot) {
        if (Number(dot.dataset.phase) === canonicalIdx) {
          dot.setAttribute('aria-current', 'step');
        } else {
          dot.removeAttribute('aria-current');
        }
      });
    }

    var titleExit = departure(titlePhase, position);
    titlePhase.layer.style.transform = 'translate3d(0, ' + (-48 * titleExit) + 'px, 0) scale(' + (1 - 0.10 * titleExit) + ')';
    // Keep the stage fixed and move only the ticket and countdown artwork.
    var entranceOffset = Math.min(openingHeight / 6, 104);
    var ticketIn = arrival(ticketPhase, position);
    var ticketOut = departure(ticketPhase, position);
    var ticketOffset = entranceOffset * (1 - ticketIn) - 42 * ticketOut;
    var ticketHold = limitProgress((position - ticketPhase.enterEnd) / Math.max(1, ticketPhase.exitStart - ticketPhase.enterEnd));
    var countdownIn = arrival(countdownPhase, position);
    var countdownOffset = entranceOffset * (1 - countdownIn) - 42 * departure(countdownPhase, position);
    ticketArrival.style.transform = 'translate3d(0, ' + ticketOffset + 'px, 0) scale(' + (0.93 + 0.07 * ticketIn).toFixed(4) + ')';
    ticketBaseRx = 18 * (1 - ticketIn) + 5.5 - 12 * ticketOut;
    ticketBaseRy = -12 * (1 - ticketIn) + (-5.5 + 11 * ticketHold);
    ticketBaseRz = -2.5 + 1.2 * (1 - ticketIn);
    ticketBaseLx = -0.68 + ticketHold * 1.36;
    ticketBaseLy = -0.34 + Math.sin(ticketHold * Math.PI) * 0.42;
    if (ticketInputMode === 'scroll') {
      ticketLightX = ticketBaseLx;
      ticketLightY = ticketBaseLy;
    }
    applyTicket3D();
    countdownArrival.style.transform = 'translate3d(0, ' + countdownOffset + 'px, 0) scale(' + (0.90 + 0.10 * countdownIn) + ')';
    updateTicketTear(position);

    var glow = titlePhase.opacity + logoPhase.opacity;
    heroStage.style.setProperty('--scene-glow-opacity', glow);
    var invitation = easeScene((arrival(logoPhase, position) - 0.72) / 0.28) * logoPhase.opacity;
    invitationCaption.style.setProperty('--caption-opacity', invitation);
    var mottoReveal = mottoPhase.enterEnd + (mottoPhase.exitStart - mottoPhase.enterEnd) * 0.58;
    mottoStage.style.setProperty('--motto-progress', limitProgress((position - mottoPhase.start) / (mottoReveal - mottoPhase.start)));
    if (takeoffRenderer) {
      var flightStart = takeoffPhase.enterEnd + (takeoffPhase.exitStart - takeoffPhase.enterEnd) * 0.10;
      var flight = limitProgress((position - flightStart) / (takeoffPhase.end - flightStart));
      lastTakeoffFlight = flight;
      takeoffCaption.style.setProperty('--caption-opacity', easeScene((flight - 0.65) / 0.17));
      takeoffRenderer.update(flight, !document.hidden && takeoffPhase.opacity > 0, openingWidth, openingHeight);
    } else if (!ajtLoadStarted && position > 10) {
      loadAjtScene();
    }
  }

  function queueSceneUpdate() {
    if (!sceneFrame) sceneFrame = requestAnimationFrame(updateScrollScenes);
  }

  main.classList.add('has-scroll-scenes');
  if (openingProgressNav) {
    openingProgressNav.hidden = false;
    var allPhaseMap = [titlePhase, logoPhase, ticketPhase, countdownPhase, takeoffPhase, mottoPhase];
    openingDots.forEach(function (dot) {
      dot.addEventListener('click', function () {
        var targetPhase = allPhaseMap[Number(dot.dataset.phase)];
        if (!targetPhase || openingPhases.indexOf(targetPhase) === -1) return;
        var targetPos = targetPhase === titlePhase
          ? 0
          : (targetPhase.enterEnd + targetPhase.exitStart) * 0.5;
        window.scrollTo({ top: Math.max(0, openingStart + targetPos), behavior: 'smooth' });
      });
    });
  }
  measureOpening();
  if ('requestIdleCallback' in window) {
    window.requestIdleCallback(loadAjtScene, { timeout: 1800 });
  } else {
    setTimeout(loadAjtScene, 1500);
  }
  if ('ResizeObserver' in window) {
    var openingObserver = new ResizeObserver(measureOpening);
    openingObserver.observe(openingStage);
    openingObserver.observe(headerInner);
  } else {
    window.addEventListener('resize', measureOpening);
  }
  window.addEventListener('scroll', queueSceneUpdate, { passive: true });
  window.addEventListener('pageshow', measureOpening);
  // Desktop: real-time 3D reflection driven directly by viewport mouse position.
  var hasFinePointer = matchMedia('(hover: hover) and (pointer: fine)').matches;
  if (hasFinePointer) {
    window.addEventListener('pointermove', function (event) {
      if (event.pointerType !== 'mouse' || !(ticketPhase.opacity > 0.05)) return;
      var stageRect = openingStage.getBoundingClientRect();
      if (!stageRect.width || !stageRect.height) return;
      var cx = stageRect.left + stageRect.width * 0.5;
      var cy = stageRect.top + stageRect.height * 0.5;
      var spanX = Math.max(280, Math.min(stageRect.width * 0.46, 520));
      var spanY = Math.max(180, Math.min(stageRect.height * 0.42, 340));
      var mx = clampUnit((event.clientX - cx) / spanX);
      var my = clampUnit((event.clientY - cy) / spanY);
      ticketInputMode = 'mouse';
      ticketTargetRy = mx * 8;
      ticketTargetRx = -my * 6.5;
      ticketTargetLx = mx;
      ticketTargetLy = my;
      queueTicketTilt();
    }, { passive: true });
    document.addEventListener('pointerleave', function () {
      if (ticketInputMode !== 'mouse') return;
      ticketInputMode = 'scroll';
      queueTicketTilt();
    });
  }

  // Mobile: real-time physical reflection driven by DeviceOrientationEvent sensor.
  function onDeviceOrientation(event) {
    if (document.hidden || event.beta == null || event.gamma == null) return;
    if (!sensorActive) sensorActive = true;
    if (!(ticketPhase.opacity > 0.05)) return;

    var screenAngle = (screen.orientation && typeof screen.orientation.angle === 'number')
      ? screen.orientation.angle
      : (typeof window.orientation === 'number' ? window.orientation : 0);
    var normAngle = ((screenAngle % 360) + 360) % 360;
    var tiltX = event.gamma;
    var tiltY = event.beta;
    if (normAngle === 90) {
      tiltX = event.beta;
      tiltY = -event.gamma;
    } else if (normAngle === 270) {
      tiltX = -event.beta;
      tiltY = event.gamma;
    } else if (normAngle === 180) {
      tiltX = -event.gamma;
      tiltY = -event.beta;
    }

    if (sensorBaseX === null || sensorBaseY === null) {
      sensorBaseX = tiltX;
      sensorBaseY = tiltY;
    } else {
      // Very gentle posture drift adaptation so the reflection stays centered when posture shifts.
      sensorBaseY += (tiltY - sensorBaseY) * 0.004;
    }

    var sx = clampUnit((tiltX - sensorBaseX) / 28);
    var sy = clampUnit((tiltY - sensorBaseY) / 24);
    ticketInputMode = 'sensor';
    ticketTargetRy = sx * 9;
    ticketTargetRx = -sy * 7.2;
    ticketTargetLx = -sx;
    ticketTargetLy = clampUnit(-sy - 0.12);
    queueTicketTilt();
  }

  function startOrientationSensor() {
    if (sensorListening) return;
    sensorListening = true;
    window.addEventListener('deviceorientation', onDeviceOrientation, { passive: true });
    window.addEventListener('orientationchange', function () {
      sensorBaseX = null;
      sensorBaseY = null;
    });
  }

  var isTouchDevice = matchMedia('(hover: none), (pointer: coarse)').matches;
  var sensorModal = document.getElementById('sensor-modal');
  var sensorAllowBtn = document.getElementById('sensor-allow-btn');
  var sensorDismissBtn = document.getElementById('sensor-dismiss-btn');
  var closeSensorModalBtn = document.getElementById('close-sensor-modal-btn');

  var _supportsDispTrans;
  function canTransitionDisplay() {
    if (_supportsDispTrans !== undefined) return _supportsDispTrans;
    if (!window.CSS || !window.CSS.supports || !window.CSS.supports('transition-behavior', 'allow-discrete') || !document.body) {
      return false;
    }
    var probe = document.createElement('div');
    probe.style.cssText = 'transition: display 1s allow-discrete !important; display: block;';
    document.body.appendChild(probe);
    getComputedStyle(probe).display;
    probe.style.display = 'none';
    _supportsDispTrans = getComputedStyle(probe).display === 'block';
    probe.remove();
    return _supportsDispTrans;
  }

  function closeDialogAnimated(dialogEl) {
    if (!dialogEl || !dialogEl.open) return;
    var nativeExit = window.CSS && window.CSS.supports && window.CSS.supports('overlay', 'auto') && canTransitionDisplay();
    if (nativeExit || typeof dialogEl.getAnimations !== 'function') {
      dialogEl.close();
      return;
    }
    if (dialogEl.hasAttribute('data-closing')) return;
    dialogEl.setAttribute('data-closing', '');
    var anims = dialogEl.getAnimations({ subtree: true });
    if (!anims.length) {
      dialogEl.removeAttribute('data-closing');
      dialogEl.close();
      return;
    }
    Promise.race([
      Promise.all(anims.map(function (a) { return a.finished.catch(function () {}); })),
      new Promise(function (resolve) { setTimeout(resolve, 400); })
    ]).then(function () {
      if (!dialogEl.hasAttribute('data-closing')) return;
      dialogEl.removeAttribute('data-closing');
      if (dialogEl.open) dialogEl.close();
    });
  }

  function bindBackdropDismissFallback(dialogEl, onDismiss) {
    if ('closedBy' in HTMLDialogElement.prototype) return;
    dialogEl.addEventListener('click', function (event) {
      if (event.target !== dialogEl) return;
      var rect = dialogEl.getBoundingClientRect();
      var inside = rect.top <= event.clientY && event.clientY <= rect.top + rect.height &&
        rect.left <= event.clientX && event.clientX <= rect.left + rect.width;
      if (inside) return;
      onDismiss();
    });
  }

  function setupSensorModal() {
    if (!sensorModal) return;
    var dismissKey = 'rocafa-sensor-dismissed';
    var markDismissed = function () {
      try { sessionStorage.setItem(dismissKey, '1'); } catch (err) {}
    };
    var closeSensorModal = function (rememberDismiss) {
      if (rememberDismiss) markDismissed();
      closeDialogAnimated(sensorModal);
    };

    if (sensorAllowBtn) {
      sensorAllowBtn.addEventListener('click', function () {
        // Call requestPermission synchronously inside the click gesture for iOS Safari.
        var req;
        try {
          req = window.DeviceOrientationEvent.requestPermission();
        } catch (err) {
          closeSensorModal(true);
          return;
        }
        closeSensorModal(false);
        Promise.resolve(req)
          .then(function (state) {
            if (state === 'granted') {
              startOrientationSensor();
            } else {
              markDismissed();
            }
          })
          .catch(function () {
            markDismissed();
          });
      });
    }
    if (sensorDismissBtn) {
      sensorDismissBtn.addEventListener('click', function () { closeSensorModal(true); });
    }
    if (closeSensorModalBtn) {
      closeSensorModalBtn.addEventListener('click', function () { closeSensorModal(true); });
    }
    bindBackdropDismissFallback(sensorModal, function () { closeSensorModal(true); });
    sensorModal.addEventListener('cancel', function (event) {
      event.preventDefault();
      closeSensorModal(true);
    });
    sensorModal.addEventListener('keydown', function (event) {
      if (event.key !== 'Tab') return;
      var focusables = Array.from(sensorModal.querySelectorAll(
        'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])'
      )).filter(function (el) { return !el.hidden && el.offsetParent !== null; });
      if (!focusables.length) return;
      var first = focusables[0];
      var last = focusables[focusables.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    });

    // Listen briefly in case permission was already granted for this origin.
    var alreadyGranted = false;
    var probeOrientation = function (event) {
      if (event.beta != null || event.gamma != null) {
        alreadyGranted = true;
        window.removeEventListener('deviceorientation', probeOrientation);
        startOrientationSensor();
        closeDialogAnimated(sensorModal);
      }
    };
    window.addEventListener('deviceorientation', probeOrientation, { passive: true });

    var dismissed = false;
    try { dismissed = sessionStorage.getItem(dismissKey) === '1'; } catch (err) {}
    if (!dismissed) {
      setTimeout(function () {
        window.removeEventListener('deviceorientation', probeOrientation);
        if (alreadyGranted || sensorActive || sensorModal.open || document.getElementById('info-modal').open) return;
        sensorModal.removeAttribute('data-closing');
        sensorModal.showModal();
      }, 360);
    }
  }

  if (isTouchDevice && typeof window.DeviceOrientationEvent !== 'undefined') {
    if (typeof window.DeviceOrientationEvent.requestPermission === 'function') {
      setupSensorModal();
    } else {
      // Android & browsers without explicit permission gate activate immediately.
      startOrientationSensor();
    }
  }

  // 活動四階段時程：優先讀取頁面 <time datetime>，自動依序切換開放報名、報名截止、晚會進行中與圓滿結束。
  var deadlineEl = document.querySelector('#protocol time[datetime]');
  var eventSchedule = {
    registrationDeadline: (deadlineEl && deadlineEl.dateTime) || '2027-02-14T21:00:00+08:00',
    start: document.querySelector('.hero-details time').dateTime,
    end: '2027-03-19T22:00:00+08:00'
  };
  var deadlineTime = eventSchedule.registrationDeadline ? new Date(eventSchedule.registrationDeadline).getTime() : null;
  var targetTime = new Date(eventSchedule.start).getTime();
  var endTime = new Date(eventSchedule.end).getTime();
  var elDays = document.getElementById('cd-days');
  var elHours = document.getElementById('cd-hours');
  var elMinutes = document.getElementById('cd-minutes');
  var elSeconds = document.getElementById('cd-seconds');
  var elNote = document.getElementById('cd-status-note');
  var protocolStatusNote = document.getElementById('protocol-status-note');
  var protocolRegisterBtn = document.getElementById('protocol-register-btn');
  var currentEventPhase = null;

  var countdownTimer;
  var phaseTransitionTimer;

  function pad2(n) { return String(n).padStart(2, '0'); }

  function setCountdownValue(element, value) {
    var text = pad2(value);
    if (element.textContent !== text) element.textContent = text;
  }

  function resolveEventPhase(now) {
    if (now >= endTime) return 'ended';
    if (now >= targetTime) return 'live';
    if (deadlineTime && now >= deadlineTime) return 'closed';
    return 'open';
  }

  function applyEventPhase(phase) {
    if (currentEventPhase === phase) return;
    currentEventPhase = phase;
    if (phase === 'open') {
      if (protocolStatusNote) protocolStatusNote.hidden = true;
      return;
    }
    if (phase === 'closed') {
      elNote.textContent = '報名已截止，期待於 3 月 19 日與您相見。';
      if (protocolStatusNote) {
        protocolStatusNote.textContent = '本屆網路報名已截止，已報名者請留意官方 IG 通知。';
        protocolStatusNote.hidden = false;
      }
      if (protocolRegisterBtn) {
        protocolRegisterBtn.textContent = '報名已截止';
        protocolRegisterBtn.setAttribute('aria-disabled', 'true');
        protocolRegisterBtn.removeAttribute('href');
        protocolRegisterBtn.classList.add('is-phase-closed');
      }
    } else if (phase === 'live') {
      elNote.textContent = '晚會進行中（18:00–22:00），祝您有個難忘的夜晚。';
      if (registerLink) registerLink.textContent = '晚會進行中';
      if (protocolStatusNote) {
        protocolStatusNote.textContent = '晚會已正式開場，現場依報名名單與法定證件入場。';
        protocolStatusNote.hidden = false;
      }
      if (protocolRegisterBtn) {
        protocolRegisterBtn.textContent = '晚會進行中（已停止報名）';
        protocolRegisterBtn.setAttribute('aria-disabled', 'true');
        protocolRegisterBtn.removeAttribute('href');
        protocolRegisterBtn.classList.add('is-phase-closed');
      }
    } else if (phase === 'ended') {
      elNote.textContent = '2027《越境·寰宇》已圓滿結束，感謝每一份星光與同行。';
      if (registerLink) {
        registerLink.textContent = '查看寰宇航誌';
        registerLink.setAttribute('href', '#journal');
      }
      if (protocolStatusNote) {
        protocolStatusNote.textContent = '2027《越境·寰宇》已圓滿結束，歡迎前往官方 IG 查看活動花絮。';
        protocolStatusNote.hidden = false;
      }
      if (protocolRegisterBtn) {
        protocolRegisterBtn.textContent = '本屆晚會已結束';
        protocolRegisterBtn.setAttribute('aria-disabled', 'true');
        protocolRegisterBtn.removeAttribute('href');
        protocolRegisterBtn.classList.add('is-phase-closed');
      }
    }
  }

  function scheduleNextPhaseCheck(now) {
    if (phaseTransitionTimer) {
      clearTimeout(phaseTransitionTimer);
      phaseTransitionTimer = 0;
    }
    var nextMark = now < targetTime ? targetTime : (now < endTime ? endTime : null);
    if (!nextMark) return;
    var wait = nextMark - now;
    if (wait > 0 && wait <= 2147483000) {
      phaseTransitionTimer = setTimeout(updateCountdown, wait + 250);
    }
  }

  function updateCountdown() {
    var now = Date.now();
    var phase = resolveEventPhase(now);
    applyEventPhase(phase);
    var diff = targetTime - now;
    if (diff <= 0) {
      elDays.textContent = '00';
      elHours.textContent = '00';
      elMinutes.textContent = '00';
      elSeconds.textContent = '00';
      stopCountdown();
      scheduleNextPhaseCheck(now);
      return;
    }
    setCountdownValue(elDays, Math.floor(diff / 86400000));
    setCountdownValue(elHours, Math.floor((diff / 3600000) % 24));
    setCountdownValue(elMinutes, Math.floor((diff / 60000) % 60));
    setCountdownValue(elSeconds, Math.floor((diff / 1000) % 60));
  }
  function startCountdown() {
    if (countdownTimer || Date.now() >= targetTime) return;
    countdownTimer = setInterval(updateCountdown, 1000);
  }

  function stopCountdown() {
    if (!countdownTimer) return;
    clearInterval(countdownTimer);
    countdownTimer = 0;
  }

  updateCountdown();
  document.getElementById('countdown-values').hidden = false;
  if (!document.hidden) startCountdown();
  document.addEventListener('visibilitychange', function () {
    if (document.hidden) {
      stopCountdown();
      if (takeoffRenderer) {
        takeoffRenderer.update(lastTakeoffFlight, false, openingWidth, openingHeight);
      }
    } else {
      updateCountdown();
      startCountdown();
      lastPosition = undefined;
      queueSceneUpdate();
    }
  });

  var calendarButton = document.getElementById('download-ics-btn');
  calendarButton.hidden = false;
  calendarButton.addEventListener('click', function () {
    var icsLines = [
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      'PRODID:-//ROCAFA 2027//Beyond Borders Ball//ZH',
      'BEGIN:VEVENT',
      'UID:rocafa-2027-ball@rocafa.edu.tw',
      'DTSTAMP:20261222T150000Z',
      'SEQUENCE:1',
      'DTSTART:20270319T100000Z',
      'DTEND:20270319T140000Z',
      'SUMMARY:2027 空軍官校禮儀示範晚會《越境·寰宇》',
      'LOCATION:空軍軍官學校（高雄市岡山區介壽西路1號）',
      'DESCRIPTION:空軍官校禮儀示範晚會《越境·寰宇》\\n時間：2027年3月19日 18:00-22:00\\n服裝規範：正裝、晚禮服或典雅洋裝（禁拖鞋/涼鞋/短褲）',
      'END:VEVENT',
      'END:VCALENDAR',
      ''
    ].join('\r\n');
    var blob = new Blob([icsLines], { type: 'text/calendar;charset=utf-8' });
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url;
    a.download = 'ROCAFA_2027_Ball_0319.ics';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
  });


  var scheduleList = document.querySelector('.schedule-list');
  var scheduleEntries = scheduleList.querySelectorAll('.schedule-event');
  var scheduleFrame = 0;
  var scheduleIdle = false;

  function updateScheduleRail() {
    scheduleFrame = 0;
    var first = scheduleEntries[0];
    var viewport = document.documentElement.clientHeight;
    var distance = viewport * 0.74 - first.getBoundingClientRect().top;
    if (distance < 0 && scheduleIdle) return;
    scheduleIdle = distance < 0;

    var start = first.offsetTop;
    var offsets = Array.from(scheduleEntries, function (entry) { return entry.offsetTop - start; });
    var length = offsets[offsets.length - 1];
    var progress = limitProgress(distance / Math.max(1, length));

    scheduleList.style.setProperty('--schedule-rail-length', length + 'px');
    scheduleList.style.setProperty('--schedule-progress', progress);
    scheduleList.style.setProperty('--schedule-rail-opacity', Math.min(1, progress * 10));
    scheduleEntries.forEach(function (entry, index) {
      entry.classList.toggle('is-lit', distance >= offsets[index]);
    });
  }

  function queueScheduleUpdate() {
    if (!scheduleFrame) scheduleFrame = requestAnimationFrame(updateScheduleRail);
  }

  window.addEventListener('scroll', queueScheduleUpdate, { passive: true });
  window.addEventListener('resize', queueScheduleUpdate);
  window.addEventListener('pageshow', queueScheduleUpdate);
  if ('ResizeObserver' in window) new ResizeObserver(queueScheduleUpdate).observe(scheduleList);
  queueScheduleUpdate();

  var modal = document.getElementById('info-modal');
  var modalTitle = document.getElementById('modal-title');
  var modalSubtitle = document.getElementById('modal-subtitle');
  var modalBody = document.getElementById('modal-body');
  var closeModalBtn = document.getElementById('close-modal-btn');
  var modalOkBtn = document.getElementById('modal-ok-btn');
  var modalOpener;

  function connectDialog(id, subtitle, title, content) {
    var button = document.getElementById(id);
    button.hidden = false;
    button.addEventListener('click', function () {
      modalOpener = button;
      modal.classList.remove('is-lightbox');
      modalSubtitle.textContent = subtitle;
      modalTitle.textContent = title;
      modalBody.innerHTML = content;
      modal.removeAttribute('data-closing');
      modal.showModal();
    });
  }

  connectDialog('open-kv-modal-btn', 'ROCAFA 2027', '《越境·寰宇》主視覺', '<img class="modal-key-visual" src="assets/materials/brand/hero-watermark.webp?v=20270319-logo" width="768" height="768" alt="金色星軌環繞地球與共舞的身影"><p>午夜深藍星河與香檳金星軌環繞共舞的身影，呼應《越境·寰宇》的晚會主題。</p>');
  connectDialog('open-transit-modal-btn', 'ROCAFA 2027', '交通方式與接駁說明', '<p><strong>大會接駁專車</strong>：填表時選擇接駁車，當日於高雄捷運紅線 R24 岡山高醫站搭車。詳細班次以官方公告為準。</p><p><strong>自行前往</strong>：導航至高雄市岡山區介壽西路 1 號（空軍軍官學校）。入場請出示法定身分證件正本。</p><div class="modal-map-links"><a class="btn-outline" href="https://www.google.com/maps/search/?api=1&query=%E4%B8%AD%E8%8F%AF%E6%B0%91%E5%9C%8B%E7%A9%BA%E8%BB%8D%E8%BB%8D%E5%AE%98%E5%AD%B8%E6%A0%A1" target="_blank" rel="noopener noreferrer">開啟空軍官校地圖</a><a class="btn-outline" href="https://www.google.com/maps/search/?api=1&query=%E9%AB%98%E9%9B%84%E6%8D%B7%E9%81%8B%E5%B2%A1%E5%B1%B1%E9%AB%98%E9%86%AB%E7%AB%99" target="_blank" rel="noopener noreferrer">開啟岡山高醫站（R24）地圖</a></div>');

  closeModalBtn.addEventListener('click', function () { closeDialogAnimated(modal); });
  modalOkBtn.addEventListener('click', function () { closeDialogAnimated(modal); });
  bindBackdropDismissFallback(modal, function () { closeDialogAnimated(modal); });
  modal.addEventListener('cancel', function (event) {
    event.preventDefault();
    closeDialogAnimated(modal);
  });
  modal.addEventListener('keydown', function (event) {
    if (event.key !== 'Tab') return;
    var focusables = Array.from(modal.querySelectorAll(
      'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
    )).filter(function (el) { return !el.hidden && el.offsetParent !== null; });
    if (!focusables.length) return;
    var first = focusables[0];
    var last = focusables[focusables.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  });
  modal.addEventListener('close', function () {
    modal.classList.remove('is-lightbox');
    if (modalOpener && typeof modalOpener.focus === 'function') {
      modalOpener.focus({ preventScroll: true });
    }
  });

  var journalList = document.getElementById('journal-list');
  var journalControls = document.querySelector('.journal-controls');
  var journalButtons = journalControls.querySelectorAll('button');
  var journalCards = Array.from(journalList.children);
  var journalPagination = document.getElementById('journal-pagination');
  var journalDotsWrap = journalPagination && journalPagination.querySelector('.journal-dots');
  var journalCounter = document.getElementById('journal-counter');
  var journalDots = [];

  function journalCardStep() {
    if (journalCards.length < 2) return journalList.clientWidth;
    return journalCards[1].offsetLeft - journalCards[0].offsetLeft;
  }

  if (journalPagination && journalDotsWrap && journalCards.length > 1) {
    journalPagination.hidden = false;
    journalCards.forEach(function (card, index) {
      var titleEl = card.querySelector('.item-title');
      var titleText = titleEl ? titleEl.textContent.trim() : '';
      var dot = document.createElement('button');
      dot.type = 'button';
      dot.className = 'journal-dot';
      dot.setAttribute('aria-label', '前往第 ' + (index + 1) + ' 篇航誌：' + titleText);
      dot.addEventListener('click', function () {
        var step = journalCardStep();
        journalList.scrollTo({ left: index * step, behavior: 'smooth' });
      });
      journalDotsWrap.appendChild(dot);
      journalDots.push(dot);
    });
  }

  // In-page photo lightbox for all journal photos
  journalCards.forEach(function (card) {
    var titleEl = card.querySelector('.item-title');
    var metaEl = card.querySelector('.journal-meta');
    var copyEl = card.querySelector('.journal-entry-copy');
    var linkEl = card.querySelector('.journal-link');
    var imgs = Array.from(card.querySelectorAll('img.journal-media'));
    imgs.forEach(function (img) {
      var titleText = titleEl ? titleEl.textContent.trim() : '寰宇航誌';
      img.setAttribute('role', 'button');
      img.tabIndex = 0;
      img.setAttribute('aria-label', '放大檢視照片：' + titleText);
      var openLightbox = function () {
        modalOpener = img;
        modal.classList.add('is-lightbox');
        modalSubtitle.textContent = metaEl ? metaEl.textContent.trim() : 'ROCAFA 2027';
        modalTitle.textContent = titleText;
        modalBody.textContent = '';

        var photo = document.createElement('img');
        photo.className = 'modal-lightbox-img';
        photo.src = img.currentSrc || img.src;
        photo.alt = img.alt;
        if (img.width && img.height) {
          photo.width = img.width;
          photo.height = img.height;
        }
        modalBody.appendChild(photo);

        if (copyEl) {
          var caption = document.createElement('p');
          caption.className = 'modal-lightbox-caption';
          caption.textContent = copyEl.textContent.trim();
          modalBody.appendChild(caption);
        }

        if (linkEl) {
          var wrap = document.createElement('div');
          wrap.className = 'modal-lightbox-link';
          var anchor = document.createElement('a');
          anchor.className = 'btn-outline';
          anchor.href = linkEl.href;
          anchor.target = '_blank';
          anchor.rel = 'noopener noreferrer';
          anchor.textContent = '在 Instagram 查看原文';
          wrap.appendChild(anchor);
          modalBody.appendChild(wrap);
        }

        modal.removeAttribute('data-closing');
        modal.showModal();
      };
      img.addEventListener('click', openLightbox);
      img.addEventListener('keydown', function (event) {
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault();
          openLightbox();
        }
      });
    });
  });

  function updateJournalControls() {
    var maxScroll = journalList.scrollWidth - journalList.clientWidth;
    journalControls.hidden = maxScroll <= 1;
    journalButtons[0].setAttribute('aria-disabled', String(journalList.scrollLeft <= 1));
    journalButtons[1].setAttribute('aria-disabled', String(journalList.scrollLeft >= maxScroll - 1));

    if (journalDots.length) {
      var step = Math.max(1, journalCardStep());
      var activeIdx = journalList.scrollLeft >= maxScroll - 2
        ? journalCards.length - 1
        : Math.max(0, Math.min(journalCards.length - 1, Math.round(journalList.scrollLeft / step)));
      journalDots.forEach(function (dot, idx) {
        if (idx === activeIdx) dot.setAttribute('aria-current', 'true');
        else dot.removeAttribute('aria-current');
      });
      if (journalCounter) {
        journalCounter.textContent = (activeIdx + 1) + ' / ' + journalCards.length;
      }
    }
  }

  journalButtons.forEach(function (button, index) {
    button.addEventListener('click', function () {
      if (button.getAttribute('aria-disabled') === 'true') return;
      var step = journalCardStep();
      journalList.scrollBy({ left: index === 0 ? -step : step, behavior: 'smooth' });
    });
  });
  journalList.addEventListener('scroll', updateJournalControls, { passive: true });
  window.addEventListener('resize', updateJournalControls);
  updateJournalControls();

  if ('IntersectionObserver' in window) {
    var entranceTargets = document.querySelectorAll([
      '.ticket-star-trails',
      '.section-heading > *',
      '#info .card', '.journal-entry',
      '.schedule-entry', '.protocol-steps > .card',
      '.faq-item', '.footer-inner > *'
    ].join(','));
    var entranceObserver = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('has-entered');
        entranceObserver.unobserve(entry.target);
      });
    }, { rootMargin: '-64px 0px -8px' });

    entranceTargets.forEach(function (target) {
      entranceObserver.observe(target);
    });

    // Warm alternate photos inside multi-photo journal cards when the journal enters view.
    var journalGalleries = document.querySelectorAll('.journal-gallery');
    if (journalGalleries.length) {
      var galleryPrefetchObserver = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          if (!entry.isIntersecting) return;
          entry.target.querySelectorAll('img + img').forEach(function (altImg) {
            var pre = new Image();
            pre.src = altImg.currentSrc || altImg.src;
          });
          galleryPrefetchObserver.unobserve(entry.target);
        });
      }, { rootMargin: '200px 0px' });
      journalGalleries.forEach(function (g) { galleryPrefetchObserver.observe(g); });
    }
  }
})();
