// Tap to enlarge: opens a labelled diagram (chapter notes, guided lessons, "Look at the diagram" questions) on the full screen.
//
// A diagram can be enlarged when its box holds a button from zoomBtn() (js/util.js): the button and the drawing itself both open
// it. In the full-screen view a tap zooms in on that spot and a second tap shows the whole picture again; two fingers, the + and −
// buttons, the + and − keys and Ctrl + wheel zoom too, and dragging moves the picture. Close, Escape and the phone's back button
// close it, and it closes by itself when the question behind it goes away (a timed game moves on).
// It is a native <dialog>: nothing behind it can be reached. Key presses stop inside it, so 1-4 never answers the question behind.

const Zoom = (() => {
  const MAX = 5, TAP = 2.5;
  const ok = () => typeof HTMLDialogElement === "function" && "showModal" in HTMLDialogElement.prototype;
  let view = null;

  function open(box) {
    const src = box.querySelector("svg:not(.i)");
    if (view || !src || !ok()) return;
    const head = box.querySelector("h3");
    // A question's diagram has no title here: "Dispersion of white light" would answer "What is this called?"
    const title = head ? [...head.childNodes].filter((n) => n.nodeType === 3).map((n) => n.textContent).join("").trim() : t("Diagram");
    const dlg = document.createElement("dialog");
    dlg.className = "zoom-view";
    dlg.setAttribute("aria-labelledby", "zoom-h");
    dlg.innerHTML = `
      <div class="zoom-bar">
        <h2 id="zoom-h">${esc(title)}</h2>
        <button class="btn" type="button" data-z="out" aria-label="${t("Zoom out")}"><span aria-hidden="true">−</span></button>
        <button class="btn" type="button" data-z="in" aria-label="${t("Zoom in")}"><span aria-hidden="true">+</span></button>
        <button class="btn" type="button" data-z="close" aria-label="${t("Close")}">${icon("x")}</button>
      </div>
      <div class="zoom-pane diagram-art" tabindex="0" role="group" aria-label="${esc(title)}"></div>
      <p class="zoom-hint small muted">${t("Tap the picture to zoom in. Drag to move it.")}</p>`;
    const pane = dlg.querySelector(".zoom-pane"), svg = src.cloneNode(true);
    svg.removeAttribute("style");
    pane.appendChild(svg);
    document.body.appendChild(dlg);

    let z = 1, ratio = 16 / 9;
    // Leaves out the empty margins round the drawing, so that it fills the screen. Never shows more than the picture did: a
    // question may show only a part of a diagram.
    const trim = () => {
      const v = svg.viewBox.baseVal;
      if (!v || !v.width || !v.height) return;
      const b = svg.getBBox(), pad = 12;
      const x = Math.max(v.x, b.x - pad), y = Math.max(v.y, b.y - pad);
      const w = Math.min(v.x + v.width, b.x + b.width + pad) - x, h = Math.min(v.y + v.height, b.y + b.height + pad) - y;
      if (w > 20 && h > 20) svg.setAttribute("viewBox", `${x} ${y} ${w} ${h}`);
      ratio = svg.viewBox.baseVal.width / svg.viewBox.baseVal.height;
    };
    const draw = () => {
      const css = getComputedStyle(pane);
      const W = pane.clientWidth - parseFloat(css.paddingLeft) - parseFloat(css.paddingRight);
      const H = pane.clientHeight - parseFloat(css.paddingTop) - parseFloat(css.paddingBottom);
      const w = Math.max(80, Math.min(W, H * ratio)) * z;
      svg.style.width = `${w}px`;
      svg.style.height = `${w / ratio}px`;
      dlg.querySelector('[data-z="out"]').disabled = z <= 1;
      dlg.querySelector('[data-z="in"]').disabled = z >= MAX;
    };
    // Zooms to `next`, keeping the point (x, y) of the screen where it is.
    const zoom = (next, x, y) => {
      const p = pane.getBoundingClientRect(), a = svg.getBoundingClientRect();
      const cx = x ?? p.left + p.width / 2, cy = y ?? p.top + p.height / 2;
      const fx = (cx - a.left) / a.width, fy = (cy - a.top) / a.height;
      z = Math.min(MAX, Math.max(1, next));
      draw();
      const b = svg.getBoundingClientRect();
      pane.scrollLeft += b.left + fx * b.width - cx;
      pane.scrollTop += b.top + fy * b.height - cy;
    };

    dlg.addEventListener("click", (e) => {
      const b = e.target.closest("[data-z]");
      if (b) {
        if (b.dataset.z === "close") return dlg.close();
        zoom(b.dataset.z === "in" ? z * 1.5 : z / 1.5);
        if (b.disabled) pane.focus(); // a disabled button would drop the focus
      } else if (pane.contains(e.target)) zoom(z > 1.05 ? 1 : TAP, e.clientX, e.clientY);
    });
    dlg.addEventListener("keydown", (e) => {
      e.stopPropagation();
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.key === "+" || e.key === "=") zoom(z * 1.5);
      else if (e.key === "-") zoom(z / 1.5);
      else if (e.key === "0") zoom(1);
    });
    pane.addEventListener("wheel", (e) => {
      if (!e.ctrlKey) return;
      e.preventDefault();
      zoom(z * Math.exp(-e.deltaY / 200), e.clientX, e.clientY);
    }, { passive: false });
    // Two fingers.
    let pinch = null;
    const two = ([a, b]) => ({ d: Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY) || 1, x: (a.clientX + b.clientX) / 2, y: (a.clientY + b.clientY) / 2 });
    pane.addEventListener("touchstart", (e) => {
      if (e.touches.length === 2) pinch = { ...two(e.touches), z };
    }, { passive: true });
    pane.addEventListener("touchmove", (e) => {
      if (!pinch || e.touches.length !== 2) return;
      e.preventDefault();
      const n = two(e.touches);
      zoom((pinch.z * n.d) / pinch.d, n.x, n.y);
    }, { passive: false });
    const lift = (e) => e.touches.length < 2 && (pinch = null);
    pane.addEventListener("touchend", lift);
    pane.addEventListener("touchcancel", lift);

    const back = () => dlg.close();
    const gone = setInterval(() => box.isConnected || dlg.close(), 300);
    const size = new ResizeObserver(draw);
    dlg.addEventListener("close", () => {
      clearInterval(gone);
      size.disconnect();
      window.removeEventListener("popstate", back);
      if (history.state && history.state.zoom) history.back(); // take out our own step; after the phone's back button it is gone already
      dlg.remove();
      view = null;
    });

    view = dlg;
    dlg.showModal();
    pane.focus({ preventScroll: true });
    trim();
    draw();
    size.observe(pane);
    history.pushState({ zoom: true }, "");
    window.addEventListener("popstate", back);
  }

  document.addEventListener("click", (e) => {
    const box = e.target.closest && e.target.closest(".q-dia, figure.diagram");
    if (!box || !e.target.closest(".zoom-btn, .diagram-art") || !box.querySelector(".zoom-btn") || box.closest(".ws")) return;
    open(box);
  });

  return { open, ok };
})();
