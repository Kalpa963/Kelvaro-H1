/* ==========================================================
   main.js: Kelvaro H1 (concept)
   Har feature apne IIFE mein, taaki variables takrayein nahi.
   ========================================================== */

/* ---------- ANC toggle + noise bars ---------- */
(() => {
  // Har bar ki apni height (%), teri array
  const heights = [
    35, 65, 45, 80, 55, 95, 60, 40, 75, 50, 90, 45, 65, 35, 80, 55,
  ];

  document.querySelectorAll(".noise-card").forEach((card) => {
    const btn = card.querySelector("[data-noise-toggle]");
    const bars = [...card.querySelectorAll(".noise-bars span")];
    if (!btn || !bars.length) return;

    // Har bar: height, speed, aur NEGATIVE delay (pehle frame se hi chalte hain)
    bars.forEach((bar, i) => {
      bar.style.setProperty("--bar-height", `${heights[i % heights.length]}%`);
      bar.style.setProperty("--bar-speed", `${550 + (i % 5) * 120}ms`);
      bar.style.setProperty("--bar-delay", `${-(i * 70)}ms`);
    });

    const setAnc = (on) => {
      card.dataset.anc = on ? "on" : "off";
      btn.setAttribute("aria-pressed", String(on)); // label nahi badalta, On/Off CSS dikhata hai
    };

    setAnc(false); // start: noisy (OFF)
    btn.addEventListener("click", () =>
      setAnc(btn.getAttribute("aria-pressed") !== "true"),
    );

    // Bars sirf tab chalein jab card screen par ho
    if ("IntersectionObserver" in window) {
      new IntersectionObserver(
        ([entry]) => card.classList.toggle("is-inview", entry.isIntersecting),
        { threshold: 0.2 },
      ).observe(card);
    } else {
      card.classList.add("is-inview");
    }
  });
})();

/* ---------- Gallery carousel: dots sync, dot click, mouse drag ---------- */
(() => {
  const track = document.querySelector(".gallery-track");
  if (!track) return;

  const items = [...track.querySelectorAll(".gallery-item")];
  const dots = [...document.querySelectorAll(".gallery-dots .dot")];
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

  // Keyboard: focus karke left/right arrow se scroll
  track.tabIndex = 0;
  track.setAttribute(
    "aria-label",
    "Product gallery. Use left and right arrow keys to browse.",
  );

  // Scroll position se current item nikalo
  const currentIndex = () => {
    const atEnd = track.scrollLeft + track.clientWidth >= track.scrollWidth - 2;
    if (atEnd) return items.length - 1;
    let best = 0;
    let bestDist = Infinity;
    items.forEach((item, i) => {
      const dist = Math.abs(item.offsetLeft - track.scrollLeft);
      if (dist < bestDist) {
        bestDist = dist;
        best = i;
      }
    });
    return best;
  };

  const setActive = (index) => {
    dots.forEach((dot, i) => {
      const on = i === index;
      dot.classList.toggle("is-active", on);
      if (on) dot.setAttribute("aria-current", "true");
      else dot.removeAttribute("aria-current");
    });
  };

  const goTo = (index) => {
    track.scrollTo({
      left: items[index].offsetLeft,
      behavior: reduceMotion.matches ? "auto" : "smooth",
    });
  };

  // Scroll pe dots update (rAF se throttle)
  let ticking = false;
  track.addEventListener(
    "scroll",
    () => {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(() => {
        setActive(currentIndex());
        ticking = false;
      });
    },
    { passive: true },
  );

  dots.forEach((dot, i) => dot.addEventListener("click", () => goTo(i)));

  // Mouse drag (touch/pen ko native scroll hi sambhalta hai)
  let startX = 0;
  let startScroll = 0;
  let dragging = false;

  track.addEventListener("pointerdown", (e) => {
    if (e.pointerType !== "mouse" || e.button !== 0) return;
    dragging = true;
    startX = e.clientX;
    startScroll = track.scrollLeft;
    track.classList.add("is-dragging");
    track.style.scrollSnapType = "none"; // drag ke time snap band
    track.setPointerCapture(e.pointerId);
  });

  track.addEventListener("pointermove", (e) => {
    if (!dragging) return;
    track.scrollLeft = startScroll - (e.clientX - startX);
  });

  const endDrag = () => {
    if (!dragging) return;
    dragging = false;
    track.classList.remove("is-dragging");
    const index = currentIndex();
    track.style.scrollSnapType = ""; // snap wapas
    goTo(index);
  };

  track.addEventListener("pointerup", endDrag);
  track.addEventListener("pointercancel", endDrag);
})();

/* ---------- Specs timeline: reveal + active item + progress line ---------- */
(() => {
  const timeline = document.querySelector("[data-spec-timeline]");
  if (!timeline) return;

  const progress = timeline.querySelector("[data-timeline-progress]");
  const items = [...timeline.querySelectorAll("[data-spec-item]")];
  if (!progress || !items.length) return;

  /* Scroll reveal */
  if ("IntersectionObserver" in window) {
    const reveal = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          entry.target.classList.add("is-visible");
          reveal.unobserve(entry.target);
        });
      },
      { threshold: 0.12 },
    );
    items.forEach((item) => reveal.observe(item));
  } else {
    items.forEach((item) => item.classList.add("is-visible"));
  }

  /* Active + progress */
  let ticking = false;

  const update = () => {
    ticking = false;
    const ref = window.innerHeight * 0.5;
    const rect = timeline.getBoundingClientRect();

    // Line: timeline ke top se screen ke beech tak
    const filled = Math.min(Math.max(ref - rect.top, 0), rect.height);
    progress.style.height = `${filled}px`;

    // Active = jis item ka center screen ke beech ke sabse paas ho
    let active = 0;
    let best = Infinity;
    const centers = items.map((item) => {
      const r = item.getBoundingClientRect();
      return r.top + r.height / 2;
    });
    centers.forEach((c, i) => {
      const dist = Math.abs(c - ref);
      if (dist < best) {
        best = dist;
        active = i;
      }
    });

    items.forEach((item, i) => {
      item.classList.toggle("is-active", i === active);
      item.classList.toggle("is-passed", centers[i] <= ref);
    });
  };

  const onScroll = () => {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(update);
  };

  window.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("resize", onScroll);
  update();
})();

/* ---------- Colour & editions: swatches <-> edition cards, shared state ----------
   Mapping (HTML mein data-editions se aata hai):
     Black           -> Standard + Special
     Silver          -> Standard + Special
     Forest Graphite -> Special only
*/
window.kelvaroState = window.kelvaroState || {
  finish: "Forest Graphite",
  edition: "H1 Special Edition",
};

(() => {
  const root = document.documentElement;
  const swatches = [...document.querySelectorAll(".swatch")];
  const cards = [...document.querySelectorAll(".variant-card")];
  if (!swatches.length) return;

  const state = window.kelvaroState;

  /* Image swap: fade out -> preload -> fade in.
     Latest click jeet'ta hai (token), file na mile to purani image rehti hai. */
  const makeSwapper = (img) => {
    let token = 0;
    return (src, alt, animate = true) => {
      if (!img || !src) return;
      img.alt = alt;
      if (img.getAttribute("src") === src) return;

      if (!animate) {
        img.src = src;
        return;
      }

      const t = ++token;
      img.classList.add("is-swapping");

      const pre = new Image();
      const loaded = new Promise((resolve) => {
        pre.onload = () => resolve(true);
        pre.onerror = () => resolve(false);
        pre.src = src;
      });
      const wait = new Promise((resolve) => setTimeout(resolve, 200));

      Promise.all([loaded, wait]).then(([ok]) => {
        if (t !== token) return; // naya click aa chuka hai
        if (ok) img.src = src;
        else console.warn(`Finish image not found: ${src}`);
        img.classList.remove("is-swapping");
      });
    };
  };

  const swapPreview = makeSwapper(document.getElementById("finish-image"));
  const swapFinal = makeSwapper(document.getElementById("final-image")); // closing CTA
  const finalName = document.querySelector("[data-final-finish]");

  /* ----- data helpers ----- */
  const editionsOf = (swatch) =>
    swatch.dataset.editions.split(",").map((s) => s.trim());
  const swatchOf = (finish) =>
    swatches.find((s) => s.dataset.finish === finish);
  const firstFinishOf = (edition) =>
    swatches.find((s) => editionsOf(s).includes(edition))?.dataset.finish;

  /* ----- ek jagah jo (finish, edition) pair page pe lagata hai ----- */
  const apply = (finish, edition, animate = true) => {
    const swatch = swatchOf(finish);
    if (!swatch) return;

    state.finish = finish;
    state.edition = edition;

    swatches.forEach((s) => {
      const on = s === swatch;
      s.classList.toggle("is-selected", on);
      s.setAttribute("aria-pressed", String(on));
    });

    cards.forEach((card) => {
      const on = card.dataset.edition === edition;
      card.classList.toggle("is-selected", on);

      const pick = card.querySelector("[data-variant-pick]");
      if (pick) pick.hidden = !on;

      const buy = card.querySelector("[data-open-order]");
      if (buy) {
        buy.classList.toggle("btn-primary", on);
        buy.classList.toggle("btn-secondary", !on);
      }
    });

    // "Forest Graphite" -> "forest" (tokens.css ka glow isi se badalta hai)
    root.dataset.finish = finish.split(" ")[0].toLowerCase();

    const alt = `Kelvaro H1 in ${finish}`;
    swapPreview(swatch.dataset.image, alt, animate);
    swapFinal(swatch.dataset.image, alt, animate);
    if (finalName) finalName.textContent = finish;

    document.dispatchEvent(
      new CustomEvent("finishchange", { detail: { ...state } }),
    );
  };

  /* Colour chuna: edition tabhi badlo jab current edition mein ye colour na ho */
  const setFinish = (finish, animate = true) => {
    const swatch = swatchOf(finish);
    if (!swatch) return;
    const editions = editionsOf(swatch);
    const edition = editions.includes(state.edition)
      ? state.edition
      : editions[0];
    apply(finish, edition, animate);
  };

  /* Edition chuna: colour tabhi badlo jab naye edition mein current colour na ho */
  const setEdition = (edition) => {
    const current = swatchOf(state.finish);
    const finish =
      current && editionsOf(current).includes(edition)
        ? state.finish
        : firstFinishOf(edition);
    if (!finish) return;
    if (finish === state.finish && edition === state.edition) return;
    apply(finish, edition);
  };

  swatches.forEach((s) =>
    s.addEventListener("click", () => setFinish(s.dataset.finish)),
  );

  // Card pe kahin bhi click = edition select (button/link ko chhod ke)
  cards.forEach((card) => {
    card.addEventListener("click", (e) => {
      if (e.target.closest("button, a")) return;
      setEdition(card.dataset.edition);
    });
  });

  // Buy now: dialog khulne se pehle state sahi ho jaye
  document
    .querySelectorAll(".variant-card [data-open-order]")
    .forEach((btn) => {
      btn.addEventListener("click", () => setEdition(btn.dataset.variant));
    });

  // Start: HTML mein jo swatch selected hai wahi sach (animation ke bina)
  const initial =
    swatches.find((s) => s.classList.contains("is-selected")) || swatches[0];
  setFinish(initial.dataset.finish, false);
})();

/* ---------- Order dialog: open, prefill, submit (Web3Forms) ---------- */
(() => {
  const dialog = document.getElementById("order-dialog");
  const form = document.getElementById("order-form");
  const success = document.getElementById("order-success");
  if (!dialog || !form || !success || typeof dialog.showModal !== "function")
    return;

  const $ = (id) => document.getElementById(id);
  const root = document.documentElement;
  const state = window.kelvaroState || {
    finish: "Forest Graphite",
    edition: "H1 Special Edition",
  };
  const KEY_PLACEHOLDER = "YOUR_WEB3FORMS_ACCESS_KEY";

  const nameInput = $("order-name");
  const editionSel = $("order-variant");
  const colourSel = $("order-colour");
  const priceInput = $("order-price");
  const status = $("order-status");
  const submit = $("order-submit");
  const thumb = $("order-thumb");
  const submitLabel = submit.textContent.trim();

  let controller = null; // chalti request roke (dialog band hone par)
  let opener = null; // jis button se khula, wapas focus wahin

  /* ----- helpers ----- */
  const swatchImage = (finish) =>
    [...document.querySelectorAll(".swatch")].find(
      (s) => s.dataset.finish === finish,
    )?.dataset.image;

  const colourOptions = () => [...colourSel.options];
  const supports = (option, edition) =>
    option.dataset.editions.split(",").includes(edition);
  const defaultColour = (edition) =>
    colourOptions().find((o) => supports(o, edition))?.value;

  // Sirf selected edition ke colours dikhao
  const syncColours = () => {
    const edition = editionSel.value;
    colourOptions().forEach((o) => {
      const match = supports(o, edition);
      o.disabled = !match;
      o.hidden = !match;
    });
    if (colourSel.selectedOptions[0]?.disabled)
      colourSel.value = defaultColour(edition);
  };

  const updateSummary = () => {
    const price = editionSel.selectedOptions[0]?.dataset.price || "";
    priceInput.value = price;
    $("order-summary-name").textContent = `Kelvaro ${editionSel.value}`;
    $("order-summary-meta").textContent = colourSel.value;
    $("order-summary-price").textContent = price;
    const img = swatchImage(colourSel.value);
    if (img) thumb.src = img;
  };

  const setStatus = (type, message) => {
    status.dataset.type = type;
    status.textContent = message;
  };

  const setBusy = (busy) => {
    submit.disabled = busy;
    submit.setAttribute("aria-busy", String(busy));
    submit.textContent = busy ? "Sending…" : submitLabel;
  };

  const resetForm = () => {
    form.reset();
    form.hidden = false;
    success.hidden = true;
    setStatus("", "");
    setBusy(false);
  };

  /* ----- open / close ----- */
  const open = (btn) => {
    if (dialog.open) return;
    opener = btn;
    resetForm();

    // Variant card ka Buy now = us card ki edition, warna page ki current choice
    let edition = btn?.dataset.variant || state.edition;
    if (![...editionSel.options].some((o) => o.value === edition))
      edition = editionSel.options[0].value;

    editionSel.value = edition;
    syncColours();

    // syncColours pehle hi unsupported colour ko default pe laa chuka hai
    const wanted = state.finish;
    if (colourOptions().some((o) => o.value === wanted && !o.disabled))
      colourSel.value = wanted;

    updateSummary();
    root.classList.add("is-locked");
    dialog.showModal();

    // Desktop pe seedha name field; phone pe nahi (keyboard sheet dhak deta)
    if (window.matchMedia("(hover: hover)").matches) nameInput.focus();
  };

  document.querySelectorAll("[data-open-order]").forEach((btn) => {
    btn.addEventListener("click", () => open(btn));
  });

  dialog.querySelectorAll("[data-close-order]").forEach((btn) => {
    btn.addEventListener("click", () => dialog.close());
  });

  // Backdrop click = band (sirf jab press aur release dono bahar hon)
  let pressedOnBackdrop = false;
  dialog.addEventListener("pointerdown", (e) => {
    pressedOnBackdrop = e.target === dialog;
  });
  dialog.addEventListener("click", (e) => {
    if (pressedOnBackdrop && e.target === dialog) dialog.close();
  });

  // Escape / close(): cleanup (native Escape khud handle hota hai)
  dialog.addEventListener("close", () => {
    controller?.abort();
    root.classList.remove("is-locked");
    opener?.focus?.();
  });

  /* ----- edition <-> colour ----- */
  editionSel.addEventListener("change", () => {
    syncColours();
    updateSummary();
  });
  colourSel.addEventListener("change", updateSummary);

  /* ----- submit ----- */
  const showSuccess = () => {
    const price = priceInput.value;
    const first = nameInput.value.trim().split(/\s+/)[0];
    $("order-success-title").textContent = first
      ? `Thank you, ${first}.`
      : "Thank you.";
    $("order-success-summary").textContent =
      `${editionSel.value} · ${colourSel.value}${price ? " · " + price : ""}`;
    form.hidden = true;
    success.hidden = false;
    $("order-success-title").focus();
  };

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    if (submit.disabled) return;

    const key = form.querySelector('[name="access_key"]').value.trim();
    if (!key || key === KEY_PLACEHOLDER) {
      setStatus(
        "error",
        "Form is not connected yet: add your Web3Forms access key in index.html.",
      );
      return;
    }

    setBusy(true);
    setStatus("", "Sending your mock order…");
    controller = new AbortController();

    try {
      const res = await fetch(form.action, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
        },
        body: JSON.stringify(Object.fromEntries(new FormData(form))),
        signal: controller.signal,
      });
      const data = await res.json().catch(() => ({}));

      if (!res.ok || !data.success) {
        console.warn("Web3Forms:", data.message || res.status);
        throw new Error("send-failed");
      }
      showSuccess();
    } catch (err) {
      if (err.name === "AbortError") return; // dialog band ho gaya
      setStatus(
        "error",
        navigator.onLine === false
          ? "You seem to be offline. Check your connection, then press Place mock order again."
          : "Could not send the order. Please press Place mock order to try again.",
      );
    } finally {
      setBusy(false);
    }
  });
})();

/* ---------- FAQ: one-open-at-a-time fallback (purane browsers) ---------- */
(() => {
  const items = [...document.querySelectorAll(".faq-item")];
  if (!items.length) return;

  // Browser name attribute support karta hai to kuch karne ki zarurat nahi
  if ("name" in document.createElement("details")) return;

  items.forEach((item) => {
    item.addEventListener("toggle", () => {
      if (!item.open) return;
      items.forEach((other) => {
        if (other !== item) other.open = false;
      });
    });
  });
})();

/* ---------- Mobile nav (hamburger) ---------- */
(() => {
  const header = document.querySelector(".site-header");
  const toggle = header?.querySelector(".nav-toggle");
  const menu = document.getElementById("nav-links");
  if (!header || !toggle || !menu) return;

  const desktop = window.matchMedia("(min-width: 56.01em)");
  const isOpen = () => menu.classList.contains("is-open");

  const setOpen = (open, returnFocus = false) => {
    menu.classList.toggle("is-open", open);
    toggle.setAttribute("aria-expanded", String(open));
    toggle.setAttribute("aria-label", open ? "Close menu" : "Open menu");
    if (!open && returnFocus) toggle.focus();
  };

  toggle.addEventListener("click", () => setOpen(!isOpen()));

  // Link dabao: menu band, section tak scroll
  menu.addEventListener("click", (e) => {
    if (e.target.closest("a")) setOpen(false);
  });

  // Buy now dabao: order dialog khule to menu band ho
  document.querySelectorAll("[data-open-order]").forEach((btn) => {
    btn.addEventListener("click", () => setOpen(false));
  });

  // Bahar tap = band
  document.addEventListener("click", (e) => {
    if (isOpen() && !header.contains(e.target)) setOpen(false);
  });

  // Escape = band, focus hamburger pe wapas
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && isOpen()) setOpen(false, true);
  });

  // Desktop size pe jao to reset
  desktop.addEventListener("change", (e) => {
    if (e.matches) setOpen(false);
  });
})();
