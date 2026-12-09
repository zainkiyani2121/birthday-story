(function () {
  "use strict";

  const page = document.body.dataset.page;
  const routes = ["index.html", "secret-code.html", "letter.html", "memories.html", "photo-gallery.html", "cake.html", "final.html", "gift.html"];
  const routeStages = {
    "index.html": 0,
    "secret-code.html": 1,
    "letter.html": 2,
    "memories.html": 3,
    "photo-gallery.html": 4,
    "cake.html": 5,
    "final.html": 6,
    "gift.html": 7
  };
  const stageKey = "birthday-story-stage";
  const unlockedKey = "birthday-story-unlocked";
  const stages = { welcome: 0, secret: 1, letter: 2, memories: 3, gallery: 4, cake: 5, final: 6, gift: 7 };
  let sessionStorageUnavailable = false;

  function readSession(key) {
    try {
      return window.sessionStorage.getItem(key);
    } catch (error) {
      sessionStorageUnavailable = true;
      console.error("Could not read the birthday journey state.", error);
      return null;
    }
  }

  function writeSession(key, value) {
    try {
      window.sessionStorage.setItem(key, value);
    } catch (error) {
      sessionStorageUnavailable = true;
      console.error("Could not save the birthday journey state.", error);
    }
  }

  function removeSession(key) {
    try {
      window.sessionStorage.removeItem(key);
    } catch (error) {
      sessionStorageUnavailable = true;
      console.error("Could not clear the birthday journey state.", error);
    }
  }

  function getStage() {
    if (sessionStorageUnavailable) {
      const currentRoute = window.location.pathname.split("/").pop();
      return routeStages[currentRoute] || 0;
    }
    const storedStage = readSession(stageKey);
    if (sessionStorageUnavailable) {
      const currentRoute = window.location.pathname.split("/").pop();
      return routeStages[currentRoute] || 0;
    }
    return Number(storedStage || 0);
  }

  function markStage(stage) {
    writeSession(stageKey, String(Math.max(getStage(), stage)));
  }

  function go(url) {
    window.location.href = url;
  }

  function replace(url) {
    window.location.replace(url);
  }

  if (window.BirthdayStore.isPublished()) {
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

  window.BirthdayJourney = {
    markStage: markStage,
    go: go,
    canContinue: async function () {
      return window.BirthdayStore.hasStory();
    },
    getSession: readSession,
    setSession: writeSession,
    removeSession: removeSession,
    startOver: function () {
      removeSession(stageKey);
      removeSession(unlockedKey);
      removeSession("birthday-story-wish-made");
      removeSession("birthday-story-cake-step");
      removeSession("birthday-story-gift-opened");
    }
  };

  if (!page || page === "welcome") {
    return;
  }

  const requiredStage = stages[page];
  if (typeof requiredStage === "number" && getStage() < requiredStage) {
    replace(routes[Math.min(getStage(), routes.length - 1)]);
    return;
  }

  document.querySelectorAll("[data-back]").forEach(function (link) {
    link.addEventListener("click", function (event) {
      event.preventDefault();
      const target = link.dataset.back;
      let referrerPage = "";
      try {
        const referrer = new URL(document.referrer);
        if (referrer.origin === window.location.origin) {
          referrerPage = referrer.pathname.split("/").pop();
        }
      } catch (error) {
        referrerPage = "";
      }

      if (referrerPage === target && window.history.length > 1) {
        window.history.back();
      } else {
        window.location.replace(target);
      }
    });
  });

  document.querySelectorAll("[data-next]").forEach(function (button) {
    button.addEventListener("click", function () {
      const next = button.dataset.next;
      const targetStage = routeStages[next];
      if (typeof targetStage === "number") {
        markStage(targetStage);
      }
      go(next);
    });
  });
}());
