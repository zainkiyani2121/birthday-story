(function () {
  "use strict";

  function reveal() {
    const body = document.body;
    if (!body) return;
    body.classList.remove("creator-pending", "story-pending", "leaving", "fade-out");
    body.style.removeProperty("opacity");
    body.style.removeProperty("visibility");
    body.style.removeProperty("transform");
    const main = document.querySelector("main");
    if (main) {
      main.style.removeProperty("opacity");
      main.style.removeProperty("visibility");
      main.style.removeProperty("transform");
    }
    const secretForm = document.getElementById("secret-form");
    if (secretForm) secretForm.classList.remove("unlocking");
  }

  window.BirthdayBoot = { reveal: reveal };
  window.setTimeout(reveal, 400);
  window.addEventListener("pageshow", function (event) {
    if (event.persisted) reveal();
  });
}());
