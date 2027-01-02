(function () {
  var header = document.querySelector(".site-header");
  var toggle = document.querySelector(".nav-toggle");
  var nav = document.getElementById("site-nav");
  var scrim = document.querySelector(".nav-scrim");
  if (!header || !toggle || !nav) return;

  var desktop = window.matchMedia("(min-width: 880px)");

  function setOpen(open) {
    if (desktop.matches) open = false;
    header.classList.toggle("is-open", open);
    toggle.setAttribute("aria-expanded", open ? "true" : "false");
    toggle.setAttribute("aria-label", open ? "Close menu" : "Open menu");
    if (scrim) {
      if (open) scrim.removeAttribute("hidden");
      else scrim.setAttribute("hidden", "");
    }
  }

  toggle.addEventListener("click", function () {
    setOpen(toggle.getAttribute("aria-expanded") !== "true");
  });

  nav.addEventListener("click", function (event) {
    if (event.target.closest("a")) setOpen(false);
  });

  if (scrim) {
    scrim.addEventListener("click", function () {
      setOpen(false);
      toggle.focus();
    });
  }

  document.addEventListener("keydown", function (event) {
    if (event.key === "Escape" && header.classList.contains("is-open")) {
      setOpen(false);
      toggle.focus();
    }
  });

  document.addEventListener("click", function (event) {
    if (!header.classList.contains("is-open")) return;
    if (header.contains(event.target) || (scrim && scrim.contains(event.target))) return;
    setOpen(false);
  });

  function onDesktopChange() {
    if (desktop.matches) setOpen(false);
  }
  if (desktop.addEventListener) desktop.addEventListener("change", onDesktopChange);
  else if (desktop.addListener) desktop.addListener(onDesktopChange);

  function onScroll() {
    header.classList.toggle("is-scrolled", window.scrollY > 10);
  }
  onScroll();
  window.addEventListener("scroll", onScroll, { passive: true });
})();

(function () {
  var buttons = Array.prototype.slice.call(document.querySelectorAll(".photo-strip .photo-zoom"));
  if (!buttons.length) return;

  function largest(srcset) {
    if (!srcset) return "";
    var bestUrl = "";
    var bestW = -1;
    srcset.split(",").forEach(function (part) {
      var bits = part.trim().split(/\s+/);
      if (!bits[0]) return;
      var w = bits[1] && /w$/.test(bits[1]) ? parseInt(bits[1], 10) || 0 : 0;
      if (w >= bestW) {
        bestW = w;
        bestUrl = bits[0];
      }
    });
    return bestUrl;
  }

  var photos = buttons.map(function (button) {
    var img = button.querySelector("img");
    var source = button.querySelector("source[type='image/webp']");
    var src = largest(source && source.getAttribute("srcset")) || largest(img.getAttribute("srcset")) || img.getAttribute("src");
    var alt = img.getAttribute("alt") || "";
    button.setAttribute("aria-label", alt ? "Enlarge photo: " + alt : "Enlarge photo");
    return { src: src, alt: alt };
  });

  var dialog = document.createElement("dialog");
  dialog.className = "lightbox";
  dialog.setAttribute("aria-label", "Enlarged truck photo");
  dialog.innerHTML =
    '<button type="button" class="lightbox-close" aria-label="Close photo">' +
      '<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>' +
    '</button>' +
    '<button type="button" class="lightbox-nav lightbox-prev" aria-label="Previous photo">' +
      '<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M14.5 5.5 8 12l6.5 6.5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>' +
    '</button>' +
    '<div class="lightbox-stage"><img class="lightbox-photo" alt=""></div>' +
    '<button type="button" class="lightbox-nav lightbox-next" aria-label="Next photo">' +
      '<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M9.5 5.5 16 12l-6.5 6.5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>' +
    '</button>';
  document.body.appendChild(dialog);

  var photo = dialog.querySelector(".lightbox-photo");
  var index = 0;
  var trigger = null;
  var touchStart = null;

  function fit() {
    var nw = photo.naturalWidth;
    var nh = photo.naturalHeight;
    if (!nw || !nh) return;
    var maxW = window.innerWidth;
    var maxH = window.innerHeight * 0.88;
    var scale = Math.min(maxW / nw, maxH / nh);
    photo.style.width = Math.max(1, Math.round(nw * scale)) + "px";
    photo.style.height = Math.max(1, Math.round(nh * scale)) + "px";
  }

  function show(next) {
    var count = photos.length;
    index = (next + count) % count;
    var item = photos[index];
    photo.alt = item.alt;
    if (photo.getAttribute("src") !== item.src) photo.removeAttribute("src");
    photo.src = item.src;
    if (photo.complete) fit();
  }

  function open(i, opener) {
    stopMotion();
    trigger = opener || null;
    show(i);
    if (!dialog.open) {
      document.documentElement.classList.add("lightbox-open");
      dialog.showModal();
    }
  }

  buttons.forEach(function (button, i) {
    button.addEventListener("click", function () {
      open(i, button);
    });
  });

  dialog.querySelector(".lightbox-close").addEventListener("click", function () {
    dialog.close();
  });
  dialog.querySelector(".lightbox-prev").addEventListener("click", function () {
    step(-1);
  });
  dialog.querySelector(".lightbox-next").addEventListener("click", function () {
    step(1);
  });

  function step(delta) {
    show(index + delta);
  }

  dialog.addEventListener("click", function (event) {
    if (event.target === dialog) dialog.close();
  });

  dialog.addEventListener("cancel", function () {
    document.documentElement.classList.remove("lightbox-open");
  });

  dialog.addEventListener("close", function () {
    document.documentElement.classList.remove("lightbox-open");
    photo.removeAttribute("src");
    if (trigger) trigger.focus({ preventScroll: true });
  });

  dialog.addEventListener("keydown", function (event) {
    if (event.key === "ArrowRight") {
      event.preventDefault();
      step(1);
    } else if (event.key === "ArrowLeft") {
      event.preventDefault();
      step(-1);
    }
  });

  photo.addEventListener("load", fit);
  window.addEventListener("resize", function () {
    if (dialog.open) fit();
  });

  dialog.addEventListener("touchstart", function (event) {
    if (event.touches.length !== 1) {
      touchStart = null;
      return;
    }
    touchStart = { x: event.touches[0].clientX, y: event.touches[0].clientY };
  }, { passive: true });


  // Animate the whole track on the compositor rather than stepping scrollLeft.
  var strip = document.querySelector(".photo-strip");
  var hint = document.querySelector(".scroll-hint");
  var reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
  var paused = reduced.matches;
  var pointerDown = false;
  var inView = !("IntersectionObserver" in window);
  var track = null;
  var loopStart = null;
  var motion = null;
  var loopWidth = 0;
  var duration = 0;
  var resumeTimer = null;
  var speed = 22; // CSS pixels per second
  var control = document.createElement("button");
  control.type = "button";
  control.className = "scroll-hint reel-toggle";
  var canAnimate = typeof strip.animate === "function" && buttons.length >= 4;
  if (canAnimate && hint) hint.replaceWith(control);

  function updateControl() {
    control.textContent = paused ? "Resume scroll" : "Pause scroll";
    control.setAttribute("aria-label", paused ? "Resume automatic photo scrolling" : "Pause automatic photo scrolling");
  }

  function ensureLoop() {
    if (track || !canAnimate) return;
    track = document.createElement("div");
    track.className = "photo-track";
    while (strip.firstElementChild) track.appendChild(strip.firstElementChild);
    strip.appendChild(track);
    for (var i = 0; i < 3; i++) {
      var figure = buttons[i].closest("figure").cloneNode(true);
      var cloneButton = figure.querySelector(".photo-zoom");
      cloneButton.tabIndex = -1;
      figure.setAttribute("aria-hidden", "true");
      (function (photoIndex, button) {
        button.addEventListener("click", function () {
          open(photoIndex, buttons[photoIndex]);
        });
      })(i, cloneButton);
      track.appendChild(figure);
      if (i === 0) loopStart = figure;
    }
    strip.classList.add("is-auto-reel");
  }

  // Transfer the animated position to the native scroller without a visible jump.
  function stopMotion() {
    if (!motion) return;
    var time = Number(motion.currentTime) || 0;
    var position = ((time % duration + duration) % duration) / duration * loopWidth;
    motion.cancel();
    motion = null;
    strip.classList.remove("is-moving");
    strip.scrollLeft = position;
  }

  function startMotion() {
    if (!canAnimate || motion || paused || dialog.open || document.hidden || !inView || pointerDown) return;
    ensureLoop();
    if (!loopStart) return;
    loopWidth = loopStart.getBoundingClientRect().left - track.firstElementChild.getBoundingClientRect().left;
    if (loopWidth <= 0) return;
    duration = loopWidth / speed * 1000;
    var position = ((strip.scrollLeft % loopWidth) + loopWidth) % loopWidth;
    strip.scrollLeft = 0;
    strip.classList.add("is-moving");
    motion = track.animate([
      { transform: "translate3d(0, 0, 0)" },
      { transform: "translate3d(" + (-loopWidth) + "px, 0, 0)" }
    ], { duration: duration, iterations: Infinity, easing: "linear" });
    motion.currentTime = position / speed * 1000;
  }

  function scheduleResume(ms) {
    clearTimeout(resumeTimer);
    stopMotion();
    resumeTimer = setTimeout(startMotion, ms);
  }

  control.addEventListener("click", function () {
    paused = !paused;
    clearTimeout(resumeTimer);
    if (paused) stopMotion();
    else startMotion();
    updateControl();
  });
  updateControl();

  function onReducedChange(event) {
    if (event.matches) {
      paused = true;
      stopMotion();
    }
    updateControl();
  }
  if (reduced.addEventListener) reduced.addEventListener("change", onReducedChange);
  else if (reduced.addListener) reduced.addListener(onReducedChange);

  if ("IntersectionObserver" in window) {
    var observer = new IntersectionObserver(function (entries) {
      inView = entries[0].isIntersecting;
      if (inView) startMotion();
      else stopMotion();
    }, { threshold: 0.1 });
    observer.observe(strip);
  }
  document.addEventListener("visibilitychange", function () {
    if (document.hidden) stopMotion();
    else startMotion();
  });

  strip.addEventListener("pointerdown", function () {
    pointerDown = true;
    scheduleResume(1600);
  }, { passive: true });
  function releasePointer() {
    if (!pointerDown) return;
    pointerDown = false;
    scheduleResume(1600);
  }
  window.addEventListener("pointerup", releasePointer, { passive: true });
  window.addEventListener("pointercancel", releasePointer, { passive: true });
  window.addEventListener("blur", releasePointer);
  strip.addEventListener("wheel", function () { scheduleResume(1600); }, { passive: true });
  strip.addEventListener("keydown", function () { scheduleResume(2500); });
  strip.addEventListener("scroll", function () {
    if (!motion && !paused && !dialog.open) scheduleResume(1500);
  }, { passive: true });
  window.addEventListener("resize", function () { scheduleResume(250); });
  dialog.addEventListener("close", function () {
    clearTimeout(resumeTimer);
    pointerDown = false;
    startMotion();
  });
  startMotion();

  dialog.addEventListener("touchend", function (event) {
    if (!touchStart || !event.changedTouches.length) return;
    var end = event.changedTouches[0];
    var dx = end.clientX - touchStart.x;
    var dy = end.clientY - touchStart.y;
    touchStart = null;
    if (Math.abs(dx) < 48 || Math.abs(dx) < Math.abs(dy)) return;
    step(dx < 0 ? 1 : -1);
  }, { passive: true });
})();
