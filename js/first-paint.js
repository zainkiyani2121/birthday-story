(function () {
  "use strict";

  const body = document.body;
  const defaultFinalMessage =
    "You are loved more than words can say. May the year ahead bring you laughter, joy, and all the good things you deserve.";
  const defaultGiftNote = "A little flower to brighten your day.";
  const flowerNames = { rose: "rose", tulip: "tulip", sunflower: "sunflower", blossom: "cherry blossom" };

  function safeName(value, fallback) {
    return typeof value === "string" && value.trim() ? value.trim() : fallback;
  }

  function readSnapshot() {
    try {
      return window.BirthdayStore.bootstrap();
    } catch (error) {
      console.error("Could not read the cached birthday story.", error);
      return null;
    }
  }

  function readInitialStory() {
    try {
      if (window.BirthdayStore.validate(window.BIRTHDAY_STORY)) {
        return window.BIRTHDAY_STORY;
      }
    } catch (error) {
      console.error("Could not validate the published birthday story.", error);
    }
    return readSnapshot();
  }

  function setText(id, value) {
    const node = document.getElementById(id);
    if (node) node.textContent = value;
  }

  function setFallback(id, value) {
    const node = document.getElementById(id);
    if (node && !node.textContent.trim()) node.textContent = value;
  }

  function applyCachedGiftState() {
    if (body.dataset.page !== "gift" || !window.BirthdayJourney) return;
    if (window.BirthdayJourney.getSession("birthday-story-gift-opened") !== "true") return;
    const scene = document.querySelector(".gift-scene");
    const content = document.querySelector(".gift-content");
    const card = document.getElementById("gift-card");
    const box = document.getElementById("gift-box");
    const status = document.getElementById("gift-status");
    if (scene) scene.classList.add("is-open", "is-restored");
    if (content) content.classList.add("is-open");
    if (card) card.hidden = false;
    if (box) box.setAttribute("aria-expanded", "true");
    if (status) {
      const flower = document.getElementById("gift-flower");
      const names = { rose: "rose", tulip: "tulip", sunflower: "sunflower", blossom: "cherry blossom" };
      status.textContent = "Your gift is open: a " +
        (flower && names[flower.dataset.flower] ? names[flower.dataset.flower] : "rose") + " for you";
    }
  }

  function getPhotoCount(story, countKey, photosKey) {
    const photos = Array.isArray(story[photosKey]) ? story[photosKey] : [];
    if (story[countKey] === undefined || story[countKey] === null) return photos.length;
    const count = Number(story[countKey]);
    if (!Number.isFinite(count)) return photos.length;
    return photos.length ? Math.min(photos.length, Math.max(0, count)) : Math.max(0, count);
  }

  function renderPlaceholders(containerId, count) {
    const container = document.getElementById(containerId);
    if (!container) return;
    container.replaceChildren();
    const cardCount = Math.max(0, Math.floor(count));
    container.classList.toggle("photo-grid-many", cardCount > 4);
    for (let index = 0; index < cardCount; index += 1) {
      const card = document.createElement("figure");
      card.className = "photo-card photo-placeholder";
      card.style.setProperty("--photo-index", index);
      card.setAttribute("aria-hidden", "true");
      container.appendChild(card);
    }
  }

  function hideCreatorLinks() {
    if (!window.BirthdayStore.isPublished()) return;
    document.querySelectorAll(".creator-link, a[href]").forEach(function (link) {
      if (link.classList.contains("creator-link")) {
        link.hidden = true;
        return;
      }
      try {
        if (new URL(link.href, window.location.href).pathname.split("/").pop() === "creator.html") {
          link.hidden = true;
        }
      } catch (error) {
        console.error("Could not check a page link.", error);
      }
    });
  }

  function applyFallbackContent() {
    if (body.dataset.page !== "welcome") setFallback("welcome-name", "Birthday star");
    setFallback("letter-recipient", "Birthday star");
    setFallback("cover-recipient", "Birthday star");
    setFallback("cover-wisher", "someone who loves you");
    setFallback("letter-content", "Some feelings are too big for a page. Just know you are loved, today and every day.");
    setFallback("birthday-message", "Happy Birthday, Birthday star! 🎉🎂❤️");
    setFallback("final-recipient", "Birthday star.");
    setFallback("final-wisher", "someone who loves you");
    setFallback("gift-recipient", "Birthday star");
    setFallback("gift-note", defaultGiftNote);
    setFallback("gift-status", "");
    const giftFlower = document.getElementById("gift-flower");
    if (giftFlower) giftFlower.dataset.flower = "rose";
    applyCachedGiftState();

    const message = document.getElementById("final-message");
    if (message && !message.textContent.trim()) {
      message.textContent = defaultFinalMessage;
      message.hidden = false;
      message.classList.add("message-reveal");
    }
    const memoriesEmpty = document.getElementById("memories-empty");
    if (memoriesEmpty) memoriesEmpty.hidden = false;
    const galleryEmpty = document.getElementById("gallery-empty");
    if (galleryEmpty) galleryEmpty.hidden = false;
    const subtitle = document.getElementById("memories-subtitle");
    if (subtitle && !subtitle.textContent.trim()) subtitle.textContent = "Some memories live in the heart.";

    try {
      if (body.dataset.page === "cake" && sessionStorage.getItem("birthday-story-wish-made") === "true") {
        setText("cake-title", "Wish sent into the universe.");
        setText("cake-instruction", "And now, the birthday message you've been waiting for...");
        const stage = document.getElementById("cake-stage");
        const reveal = document.getElementById("birthday-reveal");
        const blowButton = document.getElementById("blow-button");
        if (stage) stage.classList.add("cake-baked", "cake-iced", "cake-decorated", "cake-lit", "cake-blown");
        if (reveal) reveal.hidden = false;
        if (blowButton) blowButton.hidden = true;
      }
    } catch (error) {
      console.error("Could not read the birthday wish state.", error);
    }
  }

  function applyStory(story) {
    if (!story) return false;
    const birthdayName = safeName(story.birthdayName, "Birthday star");
    const wisherName = safeName(story.wisherName, "someone who loves you");
    const page = body.dataset.page;

    setText("welcome-name", birthdayName);
    setText("letter-recipient", birthdayName);
    setText("cover-recipient", birthdayName);
    setText("cover-wisher", wisherName);
    setText("birthday-message", "Happy Birthday, " + birthdayName + "! 🎉🎂❤️");
    setText("final-recipient", birthdayName + ".");
    setText("final-wisher", wisherName);
    setText("gift-recipient", birthdayName);
    setText("gift-note", typeof story.giftNote === "string" && story.giftNote.trim() ? story.giftNote : defaultGiftNote);
    const flower = flowerNames[story.giftFlower] ? story.giftFlower : "rose";
    const flowerElement = document.getElementById("gift-flower");
    if (flowerElement) flowerElement.dataset.flower = flower;
    applyCachedGiftState();

    const letterPages = Array.isArray(story.letterPages)
      ? story.letterPages.filter(function (line) { return typeof line === "string" && line.trim(); })
      : [];
    if (letterPages.length) {
      setText("letter-content", letterPages[0]);
      setText("page-number", "1/" + letterPages.length);
    }

    const memoryCount = getPhotoCount(story, "memoryCount", "memories");
    const memoryNote = typeof story.memoryNote === "string" ? story.memoryNote : "";
    renderPlaceholders("memories-gallery", memoryCount);
    const memoriesEmpty = document.getElementById("memories-empty");
    if (memoriesEmpty) memoriesEmpty.hidden = memoryCount > 0;
    const memoriesSubtitle = document.getElementById("memories-subtitle");
    if (memoriesSubtitle) {
      memoriesSubtitle.textContent = memoryCount
        ? (memoryNote ? "A few moments we keep close." : "All the moments that feel like us.")
        : "Some memories live in the heart.";
    }
    const note = document.getElementById("memories-note");
    if (note) {
      note.textContent = memoryNote;
      note.hidden = memoryCount === 0 || !memoryNote;
    }

    const galleryCount = getPhotoCount(story, "galleryCount", "gallery");
    renderPlaceholders("birthday-gallery", galleryCount);
    const galleryEmpty = document.getElementById("gallery-empty");
    if (galleryEmpty) galleryEmpty.hidden = galleryCount > 0;
    const caption = document.getElementById("gallery-caption");
    if (caption) {
      caption.textContent = typeof story.galleryCaption === "string" ? story.galleryCaption : "";
      caption.hidden = galleryCount === 0 || !caption.textContent;
    }

    const message = document.getElementById("final-message");
    if (message) {
      message.textContent = typeof story.finalMessage === "string" && story.finalMessage.trim()
        ? story.finalMessage
        : defaultFinalMessage;
      message.hidden = false;
      message.classList.add("message-reveal");
    }

    let wishMade = false;
    try {
      wishMade = sessionStorage.getItem("birthday-story-wish-made") === "true";
    } catch (error) {
      console.error("Could not read the birthday wish state.", error);
    }
    if (page === "cake" && wishMade) {
      const title = document.getElementById("cake-title");
      const instruction = document.getElementById("cake-instruction");
      const stage = document.getElementById("cake-stage");
      const reveal = document.getElementById("birthday-reveal");
      const blowButton = document.getElementById("blow-button");
      if (title) title.innerHTML = "Wish sent <em>into the universe.</em>";
      if (instruction) instruction.textContent = "And now, the birthday message you've been waiting for...";
      if (stage) stage.classList.add("cake-baked", "cake-iced", "cake-decorated", "cake-lit", "cake-blown");
      if (reveal) reveal.hidden = false;
      if (blowButton) blowButton.hidden = true;
    }
    return true;
  }

  function refreshFirstPaint() {
    const story = readInitialStory();
    if (story) {
      applyStory(story);
      hideCreatorLinks();
      window.BirthdayBoot.reveal();
    } else {
      applyFallbackContent();
      window.setTimeout(function () {
        applyFallbackContent();
        window.BirthdayBoot.reveal();
      }, 350);
    }
  }

  function replayEntranceAnimations() {
    document.querySelectorAll(".story-heading, .welcome-content, .glass-card, .letter-reader, .final-card, .final-message")
      .forEach(function (element) {
        element.style.animationName = "none";
        void element.offsetWidth;
        element.style.removeProperty("animation-name");
      });
  }

  window.BirthdayReplayEntranceAnimations = replayEntranceAnimations;
  refreshFirstPaint();
  window.addEventListener("pageshow", function (event) {
    if (!event.persisted) return;
    refreshFirstPaint();
  });
}());
