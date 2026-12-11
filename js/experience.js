(function () {
  "use strict";

  const body = document.body;
  const page = body.dataset.page;
  let refreshCurrentPage = null;
  const pendingFailsafe = window.setTimeout(function () {
    body.classList.remove("story-pending");
  }, 400);

  function safeName(value, fallback) {
    return typeof value === "string" && value.trim() ? value.trim() : fallback;
  }

  function showError(id, message) {
    const node = document.getElementById(id);
    if (node) {
      node.textContent = message;
      node.classList.toggle("error", Boolean(message));
    }
  }

  function showLoadError(message) {
    if (window.location.protocol === "file:") {
      console.info("Open this site through a local server (for example VS Code Live Server) or add js/story-data.js.");
    }
    let error = document.getElementById("story-load-error");
    if (!error) {
      error = document.createElement("p");
      error.id = "story-load-error";
      error.className = "form-status error story-load-error";
      const main = document.querySelector("main");
      main.insertBefore(error, main.firstChild);
    }
    error.textContent = message;
  }

  function makeImage(photo, index) {
    const figure = document.createElement("figure");
    figure.className = "photo-card";
    figure.style.setProperty("--photo-index", index);
    const image = document.createElement("img");
    image.src = photo.data;
    image.alt = photo.name ? "Birthday memory: " + photo.name : "Birthday memory " + (index + 1);
    image.loading = "lazy";
    image.addEventListener("error", function () {
      figure.classList.add("photo-missing");
      image.alt = "This photo could not be displayed.";
    });
    figure.appendChild(image);
    return figure;
  }

  function getPhotoCount(story, countKey, photos) {
    if (story[countKey] === undefined || story[countKey] === null) return photos.length;
    return Math.max(0, Math.min(photos.length, Number(story[countKey]) || 0));
  }

  function renderGallery(story, id, countKey, emptyId) {
    const container = document.getElementById(id);
    const empty = document.getElementById(emptyId);
    const photos = story[countKey === "memoryCount" ? "memories" : "gallery"] || [];
    const count = getPhotoCount(story, countKey, photos);
    const displayed = photos.slice(0, count);
    const previous = container._renderedPhotos || [];
    const unchanged = displayed.length === previous.length && displayed.every(function (photo, index) {
      return photo.name === previous[index].name && photo.data === previous[index].data;
    });
    container.classList.toggle("photo-grid-many", displayed.length > 4);
    if (unchanged && !container.querySelector(".photo-placeholder")) {
      empty.hidden = displayed.length > 0;
      return;
    }
    container.replaceChildren();
    displayed.forEach(function (photo, index) {
      container.appendChild(makeImage(photo, index));
    });
    container._renderedPhotos = displayed;
    empty.hidden = displayed.length > 0;
  }

  function startWelcome(story) {
    const name = document.getElementById("welcome-name");
    const button = document.getElementById("begin-button");
    name.textContent = safeName(story.birthdayName, "Birthday star");
    button.addEventListener("click", async function () {
      button.disabled = true;
      let canContinue = false;
      try {
        canContinue = await window.BirthdayJourney.canContinue();
      } catch (error) {
        console.error("Could not check the birthday story.", error);
      }
      button.disabled = false;
      if (!canContinue) {
        console.error("Birthday story unavailable: no valid exported story or locally saved story was found.");
        showError("welcome-error", "The birthday story is no longer available. Save it again on creator.html, then try again.");
        return;
      }
      showError("welcome-error", "");
      window.BirthdayJourney.startOver();
      window.BirthdayJourney.markStage(1);
      window.BirthdayJourney.go("secret-code.html");
    });
    return function (updatedStory) {
      name.textContent = safeName(updatedStory.birthdayName, "Birthday star");
    };
  }

  function startSecret(story) {
    const form = document.getElementById("secret-form");
    const input = document.getElementById("secret-input");
    const submit = form.querySelector("button[type='submit']");
    const label = form.querySelector("label[for='secret-input']");
    const unlockedMessage = document.getElementById("secret-unlocked-message");
    const continueLink = document.getElementById("secret-continue");
    input.addEventListener("input", function () {
      showError("secret-error", "");
      input.classList.remove("shake");
    });
    input.addEventListener("focus", function () {
      window.setTimeout(function () {
        const scene = document.querySelector(".secret-scene");
        const submitButton = form.querySelector("button[type='submit']");
        const viewportHeight = window.visualViewport ? window.visualViewport.height : window.innerHeight;
        const overflow = submitButton.getBoundingClientRect().bottom - viewportHeight + 12;
        if (overflow > 0) {
          scene.scrollBy({ top: overflow, behavior: "smooth" });
        } else {
          input.scrollIntoView({ behavior: "smooth", block: "center" });
        }
      }, 250);
    });

    function renderUnlockedState() {
      const unlocked = window.BirthdayJourney.getSession("birthday-story-unlocked") === "true";
      unlockedMessage.hidden = !unlocked;
      continueLink.hidden = !unlocked;
      label.hidden = unlocked;
      input.hidden = unlocked;
      submit.hidden = unlocked;
      if (unlocked) {
        window.BirthdayJourney.markStage(2);
      }
    }

    form.addEventListener("submit", function (event) {
      event.preventDefault();
      const expected = typeof story.secretCode === "string" ? story.secretCode.trim() : "";
      if (!expected) {
        showError("secret-error", "This surprise is unavailable right now. Please try again later.");
        return;
      }
      if (input.value.trim().toLocaleLowerCase() !== expected.toLocaleLowerCase()) {
        showError("secret-error", "That's not quite it, try again.");
        input.classList.remove("shake");
        void input.offsetWidth;
        input.classList.add("shake");
        window.setTimeout(function () { input.classList.remove("shake"); }, 450);
        input.select();
        return;
      }
      form.classList.add("unlocking");
      window.BirthdayJourney.setSession("birthday-story-unlocked", "true");
      window.BirthdayJourney.markStage(2);
      window.setTimeout(function () { window.BirthdayJourney.go("letter.html"); }, 550);
    });

    renderUnlockedState();
    return function (updatedStory) {
      story = updatedStory;
      renderUnlockedState();
    };
  }

  function startLetter(story) {
    const closedBook = document.getElementById("closed-book");
    const openButton = document.getElementById("open-book");
    const reader = document.getElementById("letter-reader");
    const paper = document.getElementById("letter-paper");
    const content = document.getElementById("letter-content");
    const pageNumber = document.getElementById("page-number");
    const nextButton = document.getElementById("next-letter-page");
    const previousButton = document.getElementById("previous-letter-page");
    const closeButton = document.getElementById("close-letter");
    const recipient = document.getElementById("letter-recipient");
    const coverRecipient = document.getElementById("cover-recipient");
    const coverWisher = document.getElementById("cover-wisher");
    const turnCue = document.querySelector(".turn-cue");
    const endmark = document.getElementById("page-endmark");
    let pages = [];
    let currentPage = 0;
    let opened = false;
    let touchStart = null;
    let ignoreNextTap = false;

    function renderPage(animate) {
      if (animate) {
        paper.classList.remove("page-turn");
        void paper.offsetWidth;
        paper.classList.add("page-turn");
      }
      const hasLetter = pages.length > 0;
      content.textContent = hasLetter
        ? pages[currentPage]
        : "Some feelings are too big for a page. Just know you are loved, today and every day.";
      pageNumber.textContent = hasLetter ? (currentPage + 1) + "/" + pages.length : "";
      const finalPage = !hasLetter || currentPage === pages.length - 1;
      previousButton.hidden = !hasLetter || currentPage === 0;
      endmark.textContent = finalPage ? "With love, always ✿" : "";
      turnCue.textContent = hasLetter
        ? (finalPage ? "The last page ♡" : "Click this page to turn it →")
        : "A little note, from the heart ♡";
      nextButton.textContent = finalPage ? "Continue to our memories ❤️" : "Next →";
      nextButton.dataset.final = finalPage ? "true" : "false";
    }

    function applyStory(updatedStory) {
      story = updatedStory;
      recipient.textContent = safeName(story.birthdayName, "Birthday star");
      coverRecipient.textContent = safeName(story.birthdayName, "Birthday star");
      coverWisher.textContent = safeName(story.wisherName, "someone who loves you");
      pages = (story.letterPages || []).filter(function (line) {
        return typeof line === "string" && line.trim();
      });
      currentPage = Math.min(currentPage, Math.max(pages.length - 1, 0));
      if (opened) renderPage(false);
    }

    openButton.addEventListener("click", function () {
      if (!pages.length) {
        closedBook.hidden = true;
        openButton.hidden = true;
        reader.hidden = false;
        opened = true;
        renderPage(false);
        return;
      }
      closedBook.classList.add("book-opening");
      window.setTimeout(function () {
        closedBook.hidden = true;
        openButton.hidden = true;
        reader.hidden = false;
        opened = true;
        renderPage(false);
      }, 650);
    });

    function advancePage() {
      if (nextButton.dataset.final === "true") return;
      currentPage += 1;
      renderPage(true);
    }

    function continueToMemories() {
      if (nextButton.dataset.final !== "true") return;
      window.BirthdayJourney.markStage(3);
      window.BirthdayJourney.go("memories.html");
    }

    function previousPage() {
      if (currentPage === 0 || !pages.length) return;
      currentPage -= 1;
      renderPage(true);
    }

    function closeBook() {
      currentPage = 0;
      opened = false;
      closedBook.hidden = false;
      closedBook.classList.remove("book-opening");
      reader.hidden = true;
      openButton.hidden = false;
    }

    nextButton.addEventListener("click", function () {
      if (nextButton.dataset.final === "true") continueToMemories();
      else advancePage();
    });
    previousButton.addEventListener("click", previousPage);
    closeButton.addEventListener("click", closeBook);
    paper.addEventListener("click", function () {
      if (ignoreNextTap) {
        ignoreNextTap = false;
        return;
      }
      advancePage();
    });
    paper.addEventListener("touchstart", function (event) {
      if (event.touches.length === 1) {
        touchStart = { x: event.touches[0].clientX, y: event.touches[0].clientY };
      }
    }, { passive: true });
    paper.addEventListener("touchend", function (event) {
      if (!touchStart || event.changedTouches.length !== 1) return;
      const deltaX = event.changedTouches[0].clientX - touchStart.x;
      const deltaY = event.changedTouches[0].clientY - touchStart.y;
      touchStart = null;
      if (Math.abs(deltaX) > 48 && Math.abs(deltaX) > Math.abs(deltaY)) {
        ignoreNextTap = true;
        window.setTimeout(function () { ignoreNextTap = false; }, 500);
        if (deltaX < 0) advancePage();
        else previousPage();
      }
    }, { passive: true });
    document.addEventListener("keydown", function (event) {
      if (reader.hidden || event.target.matches("input, textarea, [contenteditable='true']")) return;
      if (event.key === "ArrowRight") {
        event.preventDefault();
        advancePage();
      } else if (event.key === "ArrowLeft") {
        event.preventDefault();
        previousPage();
      } else if ((event.key === "Enter" || event.key === " ") && event.target === paper) {
        event.preventDefault();
        advancePage();
      }
    });

    applyStory(story);
    return applyStory;
  }

  function startMemories(story) {
    function applyStory(updatedStory) {
      story = updatedStory;
      const photos = Array.isArray(story.memories) ? story.memories : [];
      const hasPhotos = getPhotoCount(story, "memoryCount", photos) > 0;
      renderGallery(story, "memories-gallery", "memoryCount", "memories-empty");
      document.getElementById("memories-subtitle").textContent = hasPhotos
        ? (story.memoryNote ? "A few moments we keep close." : "All the moments that feel like us.")
        : "Some memories live in the heart.";
      const note = document.getElementById("memories-note");
      note.textContent = story.memoryNote || "";
      note.hidden = !hasPhotos || !story.memoryNote;
    }
    applyStory(story);
    return applyStory;
  }

  function startGallery(story) {
    function applyStory(updatedStory) {
      story = updatedStory;
      renderGallery(story, "birthday-gallery", "galleryCount", "gallery-empty");
      const photos = Array.isArray(story.gallery) ? story.gallery : [];
      const displayedCount = getPhotoCount(story, "galleryCount", photos);
      const caption = document.getElementById("gallery-caption");
      caption.textContent = story.galleryCaption || "";
      caption.hidden = displayedCount === 0 || !story.galleryCaption;
    }
    applyStory(story);
    return applyStory;
  }

  function startCake(story) {
    const stage = document.getElementById("cake-stage");
    const instruction = document.getElementById("cake-instruction");
    const title = document.getElementById("cake-title");
    const blowButton = document.getElementById("blow-button");
    const reveal = document.getElementById("birthday-reveal");
    const candles = document.getElementById("candles");
    const steps = [
      { className: "cake-baked", title: "Something delicious is rising...", text: "The cake is baking to chocolatey perfection." },
      { className: "cake-iced", title: "A little chocolate, please.", text: "Adding a silky layer of chocolate icing." },
      { className: "cake-decorated", title: "Made with extra love.", text: "A few special decorations, just for you." },
      { className: "cake-lit", title: "Make a wish.", text: "Make a wish and blow out the candles! 🎂" }
    ];
    let step = Math.max(0, Math.min(steps.length, Number(window.BirthdayJourney.getSession("birthday-story-cake-step")) || 0));
    let sequenceTimer = 0;
    let revealTimer = 0;

    candles.replaceChildren();
    for (let index = 0; index < 5; index += 1) {
      const candle = document.createElement("span");
      candle.className = "candle";
      candle.innerHTML = "<i class=\"flame\"></i>";
      candles.appendChild(candle);
    }

    function applyStory(updatedStory) {
      story = updatedStory;
      document.getElementById("birthday-message").textContent =
        "Happy Birthday, " + safeName(story.birthdayName, "Birthday star") + "! 🎉🎂❤️";
    }

    function showFinishedCake() {
      window.clearTimeout(sequenceTimer);
      steps.forEach(function (item) { stage.classList.add(item.className); });
      stage.classList.add("cake-blown");
      blowButton.hidden = true;
      title.innerHTML = "Wish sent <em>into the universe.</em>";
      instruction.textContent = "And now, the birthday message you've been waiting for...";
      reveal.hidden = false;
      reveal.classList.add("reveal-in");
      window.BirthdayJourney.markStage(6);
      showCelebration();
      window.requestAnimationFrame(function () {
        const continueButton = reveal.querySelector("button");
        const bounds = continueButton.getBoundingClientRect();
        if (bounds.top < 0 || bounds.bottom > window.innerHeight) {
          continueButton.scrollIntoView({ behavior: "auto", block: "center" });
        }
      });
    }

    function advance() {
      if (step >= steps.length) return;
      const current = steps[step];
      stage.classList.add(current.className);
      title.innerHTML = current.title.replace(/\.\.\.$/, "<em>...</em>");
      instruction.textContent = current.text;
      step += 1;
      window.BirthdayJourney.setSession("birthday-story-cake-step", String(step));
      if (step === steps.length) {
        blowButton.hidden = false;
        if (window.matchMedia("(max-width: 600px), (max-height: 500px)").matches) {
          blowButton.scrollIntoView({ behavior: "smooth", block: "center" });
        }
        return;
      }
      sequenceTimer = window.setTimeout(advance, 1250);
    }

    if (window.BirthdayJourney.getSession("birthday-story-wish-made") === "true") {
      showFinishedCake();
    } else {
      steps.slice(0, step).forEach(function (item) { stage.classList.add(item.className); });
      if (step > 0) {
        title.innerHTML = steps[step - 1].title.replace(/\.\.\.$/, "<em>...</em>");
        instruction.textContent = steps[step - 1].text;
      }
      if (step === steps.length) {
        blowButton.hidden = false;
      } else {
        sequenceTimer = window.setTimeout(advance, 500);
      }
    }

    blowButton.addEventListener("click", function () {
      window.BirthdayJourney.setSession("birthday-story-wish-made", "true");
      stage.classList.add("cake-blown");
      blowButton.hidden = true;
      title.innerHTML = "Wish sent <em>into the universe.</em>";
      instruction.textContent = "And now, the birthday message you've been waiting for...";
      revealTimer = window.setTimeout(function () {
        reveal.hidden = false;
        reveal.classList.add("reveal-in");
        window.BirthdayJourney.markStage(6);
        showCelebration();
        reveal.scrollIntoView({ behavior: "smooth", block: "center" });
      }, 700);
    });

    applyStory(story);
    return function (updatedStory) {
      applyStory(updatedStory);
      if (window.BirthdayJourney.getSession("birthday-story-wish-made") === "true" && reveal.hidden) {
        window.clearTimeout(revealTimer);
        showFinishedCake();
      }
    };
  }

  function startGift(story) {
    const scene = document.querySelector(".gift-scene");
    const content = document.querySelector(".gift-content");
    const box = document.getElementById("gift-box");
    const flower = document.getElementById("gift-flower");
    const card = document.getElementById("gift-card");
    const status = document.getElementById("gift-status");
    const note = document.getElementById("gift-note");
    const closeButton = document.getElementById("gift-close");
    const replayButton = document.getElementById("gift-replay-start");
    const petalsLayer = document.getElementById("gift-falling-petals");
    const defaultNote = "A little flower to brighten your day.";
    const flowers = {
      rose: "rose",
      tulip: "tulip",
      sunflower: "sunflower",
      blossom: "cherry blossom"
    };
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let opened = false;
    let hintTimer = 0;

    function currentFlowerName() {
      return Object.prototype.hasOwnProperty.call(flowers, flower.dataset.flower)
        ? flowers[flower.dataset.flower]
        : flowers.rose;
    }

    function clearHint() {
      window.clearTimeout(hintTimer);
      box.classList.remove("hint-shake");
    }

    function scheduleHint() {
      clearHint();
      if (reducedMotion) return;
      hintTimer = window.setTimeout(function () {
        if (!opened) box.classList.add("hint-shake");
      }, 4000);
    }

    function createFallingPetals() {
      if (reducedMotion) return;
      const maxItems = window.matchMedia("(max-width: 600px), (max-height: 500px)").matches ? 8 : 24;
      const remaining = Math.max(0, maxItems - petalsLayer.childElementCount);
      for (let index = 0; index < remaining; index += 1) {
        const petal = document.createElement("span");
        petal.className = "falling-petal";
        petal.textContent = index % 2 ? "✿" : "❀";
        petal.style.setProperty("--petal-left", (Math.random() * 100) + "%");
        petal.style.setProperty("--petal-size", (12 + Math.random() * 12) + "px");
        petal.style.setProperty("--petal-drift", ((Math.random() * 140) - 70) + "px");
        petal.style.animationDuration = (3.8 + Math.random() * 1.8) + "s";
        petal.addEventListener("animationend", function () { petal.remove(); }, { once: true });
        petalsLayer.appendChild(petal);
      }
    }

    function showCardActionsIfOffscreen() {
      window.requestAnimationFrame(function () {
        const bounds = card.getBoundingClientRect();
        if (bounds.top < 0 || bounds.bottom > window.innerHeight) {
          card.scrollIntoView({ behavior: reducedMotion ? "auto" : "smooth", block: "nearest" });
        }
      });
    }

    function showOpenedState(restored, persist) {
      opened = true;
      clearHint();
      scene.classList.add("is-open");
      scene.classList.toggle("is-restored", Boolean(restored || reducedMotion));
      content.classList.add("is-open");
      card.hidden = false;
      showCardActionsIfOffscreen();
      box.setAttribute("aria-expanded", "true");
      status.textContent = "Your gift is open: a " + currentFlowerName() + " for you";
      if (persist) window.BirthdayJourney.setSession("birthday-story-gift-opened", "true");
      if (!restored) createFallingPetals();
    }

    function showClosedState(clearSavedState) {
      opened = false;
      clearHint();
      scene.classList.remove("is-open", "is-restored");
      content.classList.remove("is-open");
      card.hidden = true;
      box.setAttribute("aria-expanded", "false");
      status.textContent = "";
      if (clearSavedState) window.BirthdayJourney.removeSession("birthday-story-gift-opened");
      scheduleHint();
    }

    function applyStory(updatedStory) {
      story = updatedStory;
      document.getElementById("gift-recipient").textContent =
        safeName(story.birthdayName, "Birthday star");
      note.textContent = typeof story.giftNote === "string" && story.giftNote.trim()
        ? story.giftNote
        : defaultNote;
      flower.dataset.flower = Object.prototype.hasOwnProperty.call(flowers, story.giftFlower)
        ? story.giftFlower
        : "rose";
      if (opened) status.textContent = "Your gift is open: a " + currentFlowerName() + " for you";
    }

    box.addEventListener("click", function () {
      if (!opened) showOpenedState(false, true);
    });
    box.addEventListener("animationend", function (event) {
      if (event.animationName === "gift-hint-shake") box.classList.remove("hint-shake");
    });
    closeButton.addEventListener("click", function () {
      showClosedState(true);
      box.focus();
    });
    replayButton.addEventListener("click", function () {
      window.BirthdayJourney.startOver();
      window.BirthdayJourney.go("index.html");
    });
    window.addEventListener("pageshow", function (event) {
      if (!event.persisted) return;
      if (window.BirthdayJourney.getSession("birthday-story-gift-opened") === "true") {
        showOpenedState(true, false);
      } else {
        showClosedState(false);
      }
    });

    applyStory(story);
    if (window.BirthdayJourney.getSession("birthday-story-gift-opened") === "true") {
      showOpenedState(true, false);
    } else {
      showClosedState(false);
    }
    return applyStory;
  }

  function showCelebration() {
    const layer = document.getElementById("celebration-layer");
    const items = ["🎈", "✨", "🎉", "💖", "🎊", "✦"];
    const maxItems = window.matchMedia("(max-width: 600px), (max-height: 500px)").matches ? 8 : 24;
    layer.replaceChildren();
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    for (let index = 0; index < maxItems; index += 1) {
      const item = document.createElement("span");
      item.className = "celebration-item";
      item.textContent = items[index % items.length];
      item.style.setProperty("--start-left", (Math.random() * 100) + "%");
      item.style.animationDelay = (Math.random() * 1.2) + "s";
      item.style.setProperty("--drift", ((Math.random() * 100) - 50) + "px");
      item.addEventListener("animationend", function () { item.remove(); }, { once: true });
      layer.appendChild(item);
    }
  }

  function startFinal(story) {
    const message = document.getElementById("final-message");
    const scrollHint = document.getElementById("final-scroll-hint");
    let currentMessage = "";
    function applyStory(updatedStory) {
      story = updatedStory;
      document.getElementById("final-recipient").textContent =
        safeName(story.birthdayName, "Birthday star") + ".";
      document.getElementById("final-wisher").textContent =
        safeName(story.wisherName, "someone who loves you");
      const nextMessage = story.finalMessage && story.finalMessage.trim()
        ? story.finalMessage
        : "You are loved more than words can say. May the year ahead bring you laughter, joy, and all the good things you deserve.";
      if (nextMessage !== currentMessage) {
        currentMessage = nextMessage;
        message.classList.remove("message-reveal");
        message.textContent = currentMessage;
        message.hidden = false;
        requestAnimationFrame(function () { message.classList.add("message-reveal"); });
      }
      requestAnimationFrame(function () {
        scrollHint.hidden = message.scrollHeight <= message.clientHeight + 1;
      });
    }

    const scene = document.querySelector(".final-scene");
    if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      const maxItems = window.matchMedia("(max-width: 600px), (max-height: 500px)").matches ? 6 : 14;
      for (let index = 0; index < maxItems; index += 1) {
        const heart = document.createElement("span");
        heart.className = "floating-heart";
        heart.textContent = index % 3 === 0 ? "✿" : "♡";
        heart.style.left = (Math.random() * 100) + "%";
        const duration = 8 + Math.random() * 4;
        heart.style.animationDuration = duration + "s";
        heart.style.animationDelay = (-Math.random() * duration) + "s";
        heart.addEventListener("animationend", function () { heart.remove(); }, { once: true });
        scene.appendChild(heart);
      }
    }
    applyStory(story);
    return applyStory;
  }

  const startByPage = {
    welcome: startWelcome,
    secret: startSecret,
    letter: startLetter,
    memories: startMemories,
    gallery: startGallery,
    cake: startCake,
    final: startFinal,
    gift: startGift
  };

  function applyStory(story) {
    const beginButton = page === "welcome" ? document.getElementById("begin-button") : null;
    if (beginButton) beginButton.disabled = true;
    if (!window.BirthdayStore.validate(story)) {
      console.error("Birthday story data is missing or invalid. For GitHub Pages, js/story-data.js must contain the exported window.BIRTHDAY_STORY object.");
      showLoadError("Birthday story data is missing or invalid. Replace js/story-data.js with your Export for hosting file, then redeploy.");
      window.clearTimeout(pendingFailsafe);
      window.BirthdayBoot.reveal();
      return;
    }
    if (refreshCurrentPage) {
      refreshCurrentPage(story);
    } else if (startByPage[page]) {
      refreshCurrentPage = startByPage[page](story);
    }
    if (beginButton) beginButton.disabled = false;
    window.clearTimeout(pendingFailsafe);
    body.classList.remove("story-pending", "leaving", "fade-out");
  }

  function loadAndApplyStory() {
    try {
      return window.BirthdayStore.load().then(applyStory).catch(function (error) {
        console.error("Could not load the birthday story.", error);
        showLoadError(window.location.protocol === "file:"
          ? "Story storage is unavailable when opening this file directly. Open the site through a local server, or replace js/story-data.js with the hosting export."
          : "The birthday story could not be loaded. Check the browser console for details and try again.");
        window.clearTimeout(pendingFailsafe);
        window.BirthdayBoot.reveal();
      });
    } catch (error) {
      console.error("Could not load the birthday story.", error);
      showLoadError(window.location.protocol === "file:"
        ? "Story storage is unavailable when opening this file directly. Open the site through a local server, or replace js/story-data.js with the hosting export."
        : "The birthday story could not be loaded. Check the browser console for details and try again.");
      window.clearTimeout(pendingFailsafe);
      window.BirthdayBoot.reveal();
      return Promise.resolve();
    }
  }

  loadAndApplyStory();
  window.addEventListener("pageshow", function (event) {
    if (!event.persisted) return;
    if (window.BirthdayApplyCachedNames) {
      try {
        window.BirthdayApplyCachedNames();
      } catch (error) {
        console.error("Could not reapply cached birthday details.", error);
      }
    }
    if (window.BirthdayReplayEntranceAnimations) {
      window.BirthdayReplayEntranceAnimations();
    }
    loadAndApplyStory();
  });
}());
