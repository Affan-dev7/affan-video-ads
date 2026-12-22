// Portfolio: play an ad in place, and jump to one of its shots.
(() => {
  document.querySelectorAll(".poster").forEach((poster) => {
    const film = poster.querySelector(".film");
    const video = film.querySelector("video");
    if (!video) return; // the empty "Yours" poster
    const jumps = [...poster.querySelectorAll(".jump button")];
    const starts = jumps.map((button) => Number(button.dataset.from));
    video.controls = false; // without JavaScript the browser's own controls stay

    const play = (from) => {
      film.classList.add("playing");
      video.controls = true;
      video.currentTime = from;
      video.play().catch(() => {}); // if the browser blocks it, its own play button is there
      video.focus({ preventScroll: true });
    };
    film.querySelector(".cover").addEventListener("click", () => play(0));
    jumps.forEach((button, i) => button.addEventListener("click", () => {
      play(starts[i]);
      film.scrollIntoView({ block: "nearest" });
    }));

    // Mark the shot that is on the screen now
    video.addEventListener("timeupdate", () => {
      const now = starts.filter((start) => video.currentTime >= start - .05).length - 1;
      jumps.forEach((button, i) => button.setAttribute("aria-pressed", String(i === now)));
    });
    video.addEventListener("ended", () => {
      film.classList.remove("playing");
      video.controls = false;
      video.load(); // back to the still picture
      jumps.forEach((button) => button.setAttribute("aria-pressed", "false"));
    });
  });
})();
