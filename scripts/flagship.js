import { mountBeforeAfterLab } from "../modules/before-after-lab.js";

const root = document.documentElement;
const reduce = matchMedia("(prefers-reduced-motion: reduce)");
const finePointer = matchMedia("(hover: hover) and (pointer: fine)");

if (!reduce.matches) root.classList.add("motion-ok");
root.dataset.reducedMotion = reduce.matches ? "true" : "false";

const lab = mountBeforeAfterLab("#before-after", {
  beforeSrc: "./assets/img/before-scuff-panel.jpg",
  afterSrc: "./assets/img/after-refinished-panel.jpg",
  showCrossSection: false,
  showHeader: false,
  title: "Same car. Same lights.",
  sampleNote: "Sample photos, not a client job.",
});
window.__RAS = { lab };

/* Hero parallax stays decorative. Contact is live at first paint. */
(() => {
  const hero = document.querySelector(".hero");
  if (!hero) return;
  let tx = 0, ty = 0, cx = 0, cy = 0, raf = 0, last = performance.now(), ramp = 0;
  const enable = () => !reduce.matches && finePointer.matches && window.innerWidth > 767;
  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    const k = 1 - Math.exp(-10 * dt);
    cx += (tx - cx) * k; cy += (ty - cy) * k;
    ramp = Math.min(1, ramp + dt / 0.4);
    hero.style.setProperty("--px", (cx * ramp).toFixed(4));
    hero.style.setProperty("--py", (cy * ramp).toFixed(4));
    const r = hero.getBoundingClientRect();
    const scrollT = Math.min(1, Math.max(0, -r.top / Math.max(1, r.height)));
    hero.style.setProperty("--scroll-hero", (scrollT * (reduce.matches ? 0 : 1)).toFixed(4));
    const moving = Math.abs(tx - cx) > 0.001 || Math.abs(ty - cy) > 0.001 || ramp < 1;
    raf = moving ? requestAnimationFrame(frame) : 0;
  }
  const kick = () => { if (!raf) { last = performance.now(); raf = requestAnimationFrame(frame); } };
  setTimeout(() => {
    if (enable()) {
      hero.addEventListener("pointermove", (e) => {
        const r = hero.getBoundingClientRect();
        tx = (e.clientX - r.left) / r.width - 0.5;
        ty = (e.clientY - r.top) / r.height - 0.5;
        kick();
      }, { passive: true });
      hero.addEventListener("pointerleave", () => { tx = 0; ty = 0; kick(); }, { passive: true });
    }
    if (!reduce.matches && window.innerWidth > 767) addEventListener("scroll", kick, { passive: true });
    kick();
  }, 800);
})();

/* Quiet scroll reveals. Content is visible if motion is reduced or JS is late. */
(() => {
  const items = [...document.querySelectorAll("[data-reveal]")];
  if (reduce.matches || !("IntersectionObserver" in window)) {
    items.forEach((el) => el.classList.add("is-in"));
    return;
  }
  root.classList.add("reveal-ready");
  const io = new IntersectionObserver((entries) => {
    for (const en of entries) {
      if (!en.isIntersecting) continue;
      en.target.classList.add("is-in");
      io.unobserve(en.target);
    }
  }, { threshold: 0.16, rootMargin: "0px 0px -8% 0px" });
  items.forEach((el) => io.observe(el));
})();

/* Mobile dock: hidden over the hero CTAs, the estimate, and the footer. */
(() => {
  const dock = document.getElementById("dock");
  const heroCta = document.querySelector(".hero__cta");
  const estimate = document.querySelector("#photo-estimate");
  const footer = document.querySelector("footer");
  if (!dock || !heroCta) return;
  const mobile = matchMedia("(max-width: 860px)");
  let heroVisible = true, endVisible = false, kbOpen = false;
  function apply() {
    const show = mobile.matches && !heroVisible && !endVisible && !kbOpen;
    dock.classList.toggle("is-visible", show);
    dock.toggleAttribute("inert", !show);
    dock.setAttribute("aria-hidden", String(!show));
  }
  const io = new IntersectionObserver((entries) => {
    for (const en of entries) {
      if (en.target === heroCta) heroVisible = en.isIntersecting;
      else en.target.dataset.inview = en.isIntersecting ? "1" : "0";
    }
    endVisible = [estimate, footer].some((el) => el && el.dataset.inview === "1");
    apply();
  }, { threshold: 0.05 });
  io.observe(heroCta);
  if (estimate) io.observe(estimate);
  if (footer) io.observe(footer);
  if (window.visualViewport) {
    const base = visualViewport.height;
    visualViewport.addEventListener("resize", () => { kbOpen = visualViewport.height < base * 0.75; apply(); });
  }
  mobile.addEventListener("change", apply);
  apply();
})();

function scrollToEstimate() {
  const target = document.getElementById("photo-estimate");
  if (!target) return;
  const y = target.getBoundingClientRect().top + window.scrollY - 72;
  window.scrollTo({ top: Math.max(0, y), behavior: reduce.matches ? "auto" : "smooth" });
}

document.querySelectorAll('a[href="#photo-estimate"]').forEach((a) => {
  a.addEventListener("click", (e) => {
    e.preventDefault();
    if (a.dataset.preselect) selectService(a.dataset.preselect);
    scrollToEstimate();
  });
});

/* 3-step photo estimate */
const form = document.getElementById("estimate-form");
const confirm = document.getElementById("confirm");
const confirmCopy = document.getElementById("confirm-copy");
const dropzone = document.getElementById("dropzone");
const fileInput = document.getElementById("photos");
const thumbs = document.getElementById("thumbs");
const serviceInput = document.getElementById("service");
const files = [];

function selectService(value) {
  if (!form || !value) return;
  form.querySelectorAll("[data-scope]").forEach((btn) => {
    btn.setAttribute("aria-checked", btn.dataset.scope === value ? "true" : "false");
  });
  serviceInput.value = value;
  const err = form.querySelector('[data-error-for="service"]');
  if (err) err.textContent = "";
}

const phoneOk = (v) => {
  const digits = String(v || "").replace(/\D/g, "");
  return digits.length >= 10 && digits.length <= 15;
};
const setError = (name, msg) => {
  const el = form.querySelector(`[data-error-for="${name}"]`);
  if (el) el.textContent = msg || "";
};
const showStep = (n) => {
  form.querySelectorAll(".step").forEach((s) => { s.hidden = Number(s.dataset.step) !== n; });
  document.querySelectorAll("[data-step-label]").forEach((li) => {
    if (Number(li.dataset.stepLabel) === n) li.setAttribute("aria-current", "step");
    else li.removeAttribute("aria-current");
  });
};

form.querySelectorAll("[data-scope]").forEach((btn) => {
  btn.addEventListener("click", () => selectService(btn.dataset.scope));
});

function renderThumbs() {
  thumbs.innerHTML = "";
  files.forEach((file, i) => {
    const url = URL.createObjectURL(file);
    const fig = document.createElement("div");
    fig.className = "thumb";
    fig.innerHTML = `<img alt="Selected damage photo ${i + 1}" src="${url}" /><button type="button" aria-label="Remove photo ${i + 1}">×</button>`;
    fig.querySelector("button").addEventListener("click", () => {
      files.splice(i, 1);
      renderThumbs();
      syncSmsLinks();
    });
    thumbs.appendChild(fig);
  });
}
const PHOTO_LIMIT = 6;
const PHOTO_MAX_BYTES = 10 * 1024 * 1024;

function addFiles(list) {
  const incoming = [...list];
  let rejectedType = 0;
  let rejectedSize = 0;
  let rejectedLimit = 0;
  for (const file of incoming) {
    if (!file.type.startsWith("image/")) {
      rejectedType += 1;
      continue;
    }
    if (file.size > PHOTO_MAX_BYTES) {
      rejectedSize += 1;
      continue;
    }
    if (files.length >= PHOTO_LIMIT) {
      rejectedLimit += 1;
      continue;
    }
    files.push(file);
  }
  renderThumbs();
  syncSmsLinks();
  const notes = [];
  if (rejectedType) notes.push(rejectedType === 1 ? "That file is not a photo. Attach an image." : `${rejectedType} files were not photos. Attach images only.`);
  if (rejectedSize) notes.push(rejectedSize === 1 ? "That photo is over the 10 MB limit." : `${rejectedSize} photos are over the 10 MB limit.`);
  if (rejectedLimit) notes.push(`You can attach up to ${PHOTO_LIMIT} photos. Extra photos were not added.`);
  setError("photos", notes.join(" "));
}

function smsHref() {
  const vehicle = form.vehicle.value.trim();
  const service = serviceInput.value.trim();
  const parts = [];
  if (vehicle) parts.push(`Vehicle: ${vehicle}`);
  if (service) parts.push(`Service: ${service}`);
  if (files.length) parts.push(`${files.length} damage photo${files.length === 1 ? "" : "s"} to follow`);
  const body = parts.length ? `Photo estimate. ${parts.join(". ")}.` : "Photo estimate. I will send damage photos.";
  return `sms:+16467096196?&body=${encodeURIComponent(body)}`;
}

function syncSmsLinks() {
  const href = smsHref();
  document.querySelectorAll('a[href^="sms:+16467096196"]').forEach((a) => { a.href = href; });
}
dropzone.addEventListener("click", () => fileInput.click());
dropzone.addEventListener("keydown", (e) => {
  if (e.key === "Enter" || e.key === " ") { e.preventDefault(); fileInput.click(); }
});
fileInput.addEventListener("change", () => { addFiles(fileInput.files); fileInput.value = ""; });
["dragenter", "dragover"].forEach((ev) => dropzone.addEventListener(ev, (e) => { e.preventDefault(); dropzone.classList.add("is-drag"); }));
["dragleave", "drop"].forEach((ev) => dropzone.addEventListener(ev, (e) => { e.preventDefault(); dropzone.classList.remove("is-drag"); }));
dropzone.addEventListener("drop", (e) => addFiles(e.dataTransfer.files));

function validateStep(n) {
  if (n === 1) {
    const vehicle = form.vehicle.value.trim();
    setError("vehicle", vehicle ? "" : "Enter the vehicle.");
    setError("service", serviceInput.value ? "" : "Choose a service.");
    return Boolean(vehicle && serviceInput.value);
  }
  if (n === 2) {
    setError("photos", files.length ? "" : "Attach at least one photo of the damage.");
    return files.length > 0;
  }
  if (n === 3) {
    const name = form.name.value.trim();
    const phone = form.phone.value.trim();
    setError("name", name ? "" : "Enter your name.");
    setError("phone", phoneOk(phone) ? "" : "Enter a valid phone number.");
    return Boolean(name && phoneOk(phone));
  }
  return true;
}

form.querySelectorAll("[data-next]").forEach((btn) => {
  btn.addEventListener("click", () => {
    const current = Number(btn.dataset.next) - 1;
    if (!validateStep(current)) return;
    showStep(Number(btn.dataset.next));
  });
});
form.querySelectorAll("[data-prev]").forEach((btn) => {
  btn.addEventListener("click", () => showStep(Number(btn.dataset.prev)));
});

form.addEventListener("submit", (e) => {
  e.preventDefault();
  if (!validateStep(1) || !validateStep(2) || !validateStep(3)) {
    if (!validateStep(1)) showStep(1);
    else if (!validateStep(2)) showStep(2);
    else showStep(3);
    return;
  }
  form.hidden = true;
  confirm.classList.add("is-on");
  confirmCopy.textContent = `${form.name.value.trim()}, ${form.phone.value.trim()}, ${form.vehicle.value.trim()}, ${serviceInput.value}, ${files.length} photo${files.length === 1 ? "" : "s"}. Preview only. Nothing was submitted.`;
  syncSmsLinks();
  confirm.focus();
});

form.vehicle.addEventListener("input", syncSmsLinks);
form.querySelectorAll("[data-scope]").forEach((btn) => btn.addEventListener("click", syncSmsLinks));
syncSmsLinks();
