// Home page: the visitor's product name goes on the jar, and Play shows a short ad for it.
(() => {
  const DEFAULT_NAME = "Night cream";
  const input = document.querySelector("#t-name");
  const label = document.querySelector(".mark .label");
  const show = document.querySelector(".show");
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const pen = document.createElement("canvas").getContext("2d");
  const productName = () => input.value.trim().replace(/\s+/g, " ") || DEFAULT_NAME;

  /** Breaks the name into the lines that give the biggest letters in a box. */
  const fit = (name, width, height, biggest) => {
    pen.font = "600 100px Poppins, sans-serif";
    const words = name.split(" ");
    const options = words.map((_, count) => {
      // Fill count + 1 lines as evenly as possible
      const share = name.length / (count + 1);
      return words.reduce((lines, word) => {
        const last = lines.at(-1);
        const full = last && last.length + word.length / 2 > share && lines.length <= count;
        return !last ? [word] : full ? [...lines, word] : [...lines.slice(0, -1), `${last} ${word}`];
      }, []);
    });
    return options.map((lines) => {
      const widest = Math.max(...lines.map((line) => pen.measureText(line).width)) * .97;
      return { lines, size: Math.min(biggest, width / widest * 100, height / lines.length) };
    }).reduce((best, option) => (option.size > best.size ? option : best));
  };

  const drawLabel = () => {
    const { lines, size } = fit(productName(), 205, 104, 62);
    label.replaceChildren(...lines.map((line, i) => {
      const text = document.createElementNS("http://www.w3.org/2000/svg", "text");
      text.textContent = line;
      text.style.fontSize = `${size}px`;
      text.setAttribute("y", (i - (lines.length - 1) / 2) * size + size * .34);
      return text;
    }));
  };

  /* ---------- the ad ---------- */
  const SCENES = [[".s1", 480], [".s2", 2000], [".s3", 3500], [".s4", 5200]]; // milliseconds from Play
  const LENGTH = 6300;
  const scenes = SCENES.map(([name]) => show.querySelector(name));
  let timers = [];
  const cutTo = (index) => {
    scenes.forEach((scene, i) => scene.classList.toggle("on", i === index));
    show.classList.toggle("dark", index === 2);
  };
  const stop = () => { timers.forEach(clearTimeout); timers = []; show.classList.remove("run", "done"); cutTo(-1); };

  const drawAd = () => show.querySelectorAll(".big").forEach((big, i) => {
    const { clientWidth: w, clientHeight: h } = show;
    const { lines, size } = i === 0 ? fit(productName(), w * .88, h * .7, h * .5) : fit(productName(), w * .84, h * .2, h * .13);
    big.replaceChildren(...lines.map((line) => Object.assign(document.createElement("span"), { textContent: line, style: "display:block" })));
    big.style.fontSize = `${size}px`;
  });
  const play = () => {
    stop();
    if (!show.open) show.showModal();
    drawAd();
    if (calm) { cutTo(3); show.classList.add("done"); return; } // no movement: straight to the last picture
    void show.offsetWidth; // restarts the movement
    show.classList.add("run");
    timers = [
      ...SCENES.map(([, at], i) => setTimeout(() => cutTo(i), at)),
      setTimeout(() => show.classList.add("done"), LENGTH),
    ];
  };

  input.addEventListener("input", drawLabel);
  document.fonts.load("600 40px Poppins").then(drawLabel, drawLabel);
  drawLabel();
  document.querySelector(".try").addEventListener("submit", (event) => { event.preventDefault(); input.blur(); play(); });
  document.querySelector(".mark").addEventListener("click", play);
  addEventListener("resize", () => show.open && drawAd());
  show.addEventListener("close", stop);
  show.querySelector(".close").addEventListener("click", () => show.close());
  show.querySelector("[data-again]").addEventListener("click", play);
  show.querySelector("[data-real]").addEventListener("click", () => { show.close(); document.querySelector("#free-ad").scrollIntoView(); });
})();
