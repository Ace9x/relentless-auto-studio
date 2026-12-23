(function () {
  const TZ = "America/New_York";

  function nyParts(date) {
    const fmt = new Intl.DateTimeFormat("en-US", {
      timeZone: TZ,
      weekday: "short",
      hour: "numeric",
      minute: "numeric",
      hour12: false,
    });
    const map = {};
    fmt.formatToParts(date).forEach((p) => {
      map[p.type] = p.value;
    });
    const days = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };
    return {
      day: days[map.weekday],
      hour: Number(map.hour) % 24,
      minute: Number(map.minute),
    };
  }

  function hoursState(date) {
    const { day, hour, minute } = nyParts(date || new Date());
    const mins = hour * 60 + minute;
    let open = false;
    let until = "";
    if (day >= 1 && day <= 5) {
      open = mins >= 8 * 60 && mins < 18 * 60;
      until = "6:00 PM ET";
    } else if (day === 6) {
      open = mins >= 9 * 60 && mins < 15 * 60;
      until = "3:00 PM ET";
    }
    return {
      open,
      until,
      short: open ? "Open now" : "Closed",
      long: open ? "Open now · Until " + until : "Closed · Elmwood Park ET",
    };
  }

  function paintHours() {
    const state = hoursState();
    document.querySelectorAll("[data-hours]").forEach((el) => {
      const mode = el.getAttribute("data-hours");
      el.textContent = mode === "short" ? state.short : state.long;
      el.classList.toggle("is-open", state.open);
      el.classList.toggle("is-closed", !state.open);
      el.setAttribute("data-open", state.open ? "true" : "false");
    });
  }

  async function copyText(text, btn) {
    try {
      await navigator.clipboard.writeText(text);
    } catch (err) {
      const ta = document.createElement("textarea");
      ta.value = text;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      ta.remove();
    }
    if (btn) {
      const prev = btn.textContent;
      btn.textContent = "Copied";
      setTimeout(() => {
        btn.textContent = prev;
      }, 1600);
    }
  }

  document.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-copy]");
    if (!btn) return;
    const sel = btn.getAttribute("data-copy");
    const src = sel ? document.querySelector(sel) : null;
    const text = src ? src.innerText.trim() : btn.getAttribute("data-copy-text") || "";
    if (text) copyText(text, btn);
  });

  paintHours();
  setInterval(paintHours, 30000);

  window.RAS = { hoursState, paintHours, copyText };
})();
