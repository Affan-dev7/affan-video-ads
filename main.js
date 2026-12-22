// Menu, the five openings, the crossed-out list, the ad with sound, and the form.
(() => {
  const $ = (selector) => document.querySelector(selector);

  /* ---------- phone menu ---------- */
  const menu = $(".menu");
  const nav = $(".nav");
  const setMenu = (open) => {
    nav.classList.toggle("open", open);
    menu.setAttribute("aria-expanded", String(open));
    menu.setAttribute("aria-label", open ? "Close menu" : "Menu");
    document.body.style.overflow = open ? "hidden" : "";
  };
  menu.addEventListener("click", () => setMenu(menu.getAttribute("aria-expanded") !== "true"));
  nav.addEventListener("click", (event) => event.target.closest("a") && setMenu(false));
  addEventListener("keydown", (event) => {
    if (event.key === "Escape" && nav.classList.contains("open")) { setMenu(false); menu.focus(); }
  });
  matchMedia("(min-width: 820px)").addEventListener("change", () => setMenu(false));

  /* ---------- the ad with sound ---------- */
  const dialog = $("dialog");
  if (dialog) {
    const film = dialog.querySelector("video");
    document.querySelectorAll("[data-watch]").forEach((button) => button.addEventListener("click", () => {
      dialog.showModal();
      film.currentTime = Number(button.dataset.from || 0);
      film.play().catch(() => {}); // if the browser blocks it, the play button is still there
    }));
    dialog.addEventListener("close", () => film.pause());
    dialog.addEventListener("click", (event) => event.target === dialog && dialog.close());
    dialog.querySelector("button").addEventListener("click", () => dialog.close());
  }

  /* ---------- one product, five openings ---------- */
  const reel = $(".reel");
  if (reel) {
    const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const files = (window.SITE || {}).openings || [];
    const names = [...document.querySelectorAll(".names button")];
    const why = $(".why");
    // A finished video replaces the animated words
    const takes = [...reel.querySelectorAll(".take")].map((words, i) => {
      if (!files[i]) return words;
      const video = Object.assign(document.createElement("video"), { src: files[i], muted: true, playsInline: true, preload: "metadata", className: "take" });
      video.setAttribute("aria-label", words.getAttribute("aria-label"));
      video.addEventListener("error", () => video.replaceWith(words)); // a wrong path falls back to the words
      words.replaceWith(video);
      return video;
    });
    let current = 0;
    const show = (index, play) => {
      current = index;
      names.forEach((name, i) => {
        name.setAttribute("aria-pressed", String(i === index));
        name.classList.remove("playing");
      });
      why.textContent = names[index].dataset.why;
      takes.forEach((take, i) => {
        take.classList.toggle("on", i === index);
        take.classList.remove("play");
        if (take.pause) take.pause();
      });
      if (!play) return;
      const take = takes[index];
      void names[index].offsetWidth; // restarts the filling colour
      names[index].classList.add("playing");
      if (take.play) names[index].style.setProperty("--len", `${take.duration || 4}s`); // the colour fills as long as the video runs
      if (take.play) { take.currentTime = 0; take.play().catch(() => {}); return; }
      void take.offsetWidth; // restarts the animation
      take.classList.add("play");
    };
    names.forEach((name, i) => {
      name.addEventListener("click", () => {
        show(i, true);
        // On phones the buttons are under the screen, so make sure the whole screen can be seen
        if (reel.getBoundingClientRect().top < 62) reel.scrollIntoView({ block: "start", behavior: calm ? "auto" : "smooth" });
      });
    });
    reel.addEventListener("click", () => show(current, true)); // tapping the screen plays it again
    // Videos start muted, like in a feed. The button only exists once there is a video to hear.
    const videos = takes.filter((take) => take.play);
    if (videos.length) {
      const sound = Object.assign(document.createElement("button"), { type: "button", className: "textlink sound", textContent: "Turn sound on" });
      sound.addEventListener("click", () => {
        const muted = !videos[0].muted;
        videos.forEach((video) => { video.muted = muted; });
        sound.textContent = muted ? "Turn sound on" : "Turn sound off";
        if (!muted) show(current, true);
      });
      why.after(sound);
    }
    show(0, false);
    let seen = false;
    new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting && !seen && !calm) { seen = true; show(current, true); }
    }, { threshold: .5 }).observe(reel);
  }

  /* ---------- cross the four things out as they are read ---------- */
  const cut = new IntersectionObserver((entries) => entries.forEach((entry) => {
    if (entry.isIntersecting) { entry.target.classList.add("cut"); cut.unobserve(entry.target); }
  }), { rootMargin: "0px 0px -32% 0px" });
  document.querySelectorAll(".never li").forEach((line) => cut.observe(line));

  /* ---------- the form ---------- */
  const form = $(".letter");
  if (!form) return;
  const site = window.SITE || {};
  const { name, link, point } = form.elements;
  const error = form.querySelector(".err");
  const send = form.querySelector(".btn");
  const copy = form.querySelector("[data-copy]");
  const note = form.querySelector(".sent");

  const channel = site.whatsapp ? "WhatsApp" : site.email ? "email" : site.instagram ? "Instagram" : "";
  if (channel) send.textContent = `Send on ${channel}`.replace("on email", "by email");

  const looksLikeShop = (text) => /^@[\w.]{2,}$/.test(text) || /^(https?:\/\/)?[\w-]+(\.[\w-]+)+(\/\S*)?$/i.test(text);
  const message = () => [
    `Hi Affan, I'm ${name.value.trim() || "a store owner"}.`,
    `Please make a free ad for ${link.value.trim()}.`,
    point.value.trim() && `The best thing about it: ${point.value.trim().replace(/\.$/, "")}.`,
  ].filter(Boolean).join(" ");

  const valid = () => {
    const ok = looksLikeShop(link.value.trim());
    link.setAttribute("aria-invalid", String(!ok));
    error.textContent = ok ? "" : "I need a link to find your product. Paste a web address like yourstore.com, or an Instagram name like @yourstore.";
    if (!ok) link.focus();
    return ok;
  };
  link.addEventListener("input", () => {
    if (link.getAttribute("aria-invalid") === "true" && looksLikeShop(link.value.trim())) {
      link.setAttribute("aria-invalid", "false");
      error.textContent = "";
    }
  });

  const copyMessage = async () => {
    try {
      await navigator.clipboard.writeText(message());
      return true;
    } catch {
      note.textContent = `Copying is blocked in this browser. Here is your message: ${message()}`;
      return false;
    }
  };
  copy.addEventListener("click", async () => {
    if (valid() && await copyMessage()) note.textContent = "Copied. You can paste it anywhere.";
  });

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (!valid()) return;
    const text = encodeURIComponent(message());
    if (site.whatsapp) {
      window.open(`https://wa.me/${site.whatsapp}?text=${text}`, "_blank", "noopener");
    } else if (site.email) {
      location.href = `mailto:${site.email}?subject=${encodeURIComponent("Free ad for my product")}&body=${text}`;
    } else if (site.instagram) {
      if (!await copyMessage()) return;
      window.open(`https://ig.me/m/${site.instagram}`, "_blank", "noopener");
    } else {
      note.textContent = "This form is not connected yet, so nothing was sent. Affan: add your WhatsApp, email or Instagram in config.js.";
      return;
    }
    setTimeout(() => { location.href = `thanks.html?by=${channel}`; }, 900);
  });
})();
