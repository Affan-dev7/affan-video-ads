// Portfolio page: the slab you point at (or swipe to) opens and plays once. Tapping the open slab plays the full ad.
(() => {
  const row = document.querySelector(".slabs");
  if (!row) return;
  const slabs = [...row.querySelectorAll(".slab")];
  const title = document.querySelector(".now h2");
  const note = document.querySelector(".now p");
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const swipes = matchMedia("(max-width: 819px)");
  let current = -1;

  const open = (index) => {
    if (index === current) return;
    current = index;
    slabs.forEach((slab, i) => {
      slab.classList.toggle("on", i === index);
      const film = slab.querySelector("video");
      if (i !== index) { film.pause(); return; }
      title.textContent = slab.dataset.title;
      note.textContent = slab.dataset.note;
      if (calm) return;
      film.currentTime = 0;
      film.play().catch(() => {}); // the still picture stays if the browser refuses
    });
  };

  let pressedOpen = false; // was this slab already open when the finger came down?
  slabs.forEach((slab, i) => {
    slab.addEventListener("pointermove", (event) => {
      if (event.pointerType === "mouse" && (event.movementX || event.movementY)) open(i);
    });
    slab.addEventListener("focus", () => slab.matches(":focus-visible") && open(i));
    slab.addEventListener("pointerdown", () => { pressedOpen = i === current; });
    slab.addEventListener("click", (event) => {
      if (event.detail === 0 || pressedOpen) return; // keyboard, or already open: main.js shows the full ad
      event.preventDefault();
      event.stopImmediatePropagation();
      if (swipes.matches) slab.scrollIntoView({ behavior: calm ? "auto" : "smooth", inline: "center", block: "nearest" });
      open(i);
    });
  });

  // Phones: the slab nearest the middle of the screen is the open one
  const openMiddle = () => {
    if (!swipes.matches) return;
    const gaps = slabs.map((slab) => {
      const box = slab.getBoundingClientRect();
      return Math.abs(box.left + box.width / 2 - innerWidth / 2);
    });
    open(gaps.indexOf(Math.min(...gaps)));
  };
  let waiting = false;
  row.addEventListener("scroll", () => {
    if (waiting) return;
    waiting = true;
    requestAnimationFrame(() => { waiting = false; openMiddle(); });
  }, { passive: true });

  // The first one starts after the slabs have come in
  setTimeout(() => { if (current < 0) open(0); }, calm ? 0 : 1100);
})();
