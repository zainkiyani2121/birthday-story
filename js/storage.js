(function () {
  "use strict";

  const DB_NAME = "birthday-story";
  const STORE_NAME = "stories";
  const STORY_KEY = "active-story";
  const BOOTSTRAP_KEY = "birthday-story-bootstrap";

  function cacheBootstrap(story) {
    const snapshot = {
      version: 1,
      birthdayName: story.birthdayName,
      wisherName: story.wisherName,
      secretCode: story.secretCode,
      letterPages: story.letterPages,
      memoryCount: story.memoryCount,
      memoryNote: story.memoryNote,
      memoryNames: (story.memories || []).map(function (photo) { return photo.name; }),
      galleryCount: story.galleryCount,
      galleryCaption: story.galleryCaption,
      galleryNames: (story.gallery || []).map(function (photo) { return photo.name; }),
      finalMessage: story.finalMessage,
      giftFlower: story.giftFlower || "rose",
      giftNote: typeof story.giftNote === "string" ? story.giftNote : "A little flower to brighten your day."
    };
    try {
      localStorage.setItem(BOOTSTRAP_KEY, JSON.stringify(snapshot));
    } catch (error) {
      try {
        localStorage.setItem(BOOTSTRAP_KEY, JSON.stringify({
          birthdayName: story.birthdayName,
          wisherName: story.wisherName,
          giftFlower: story.giftFlower || "rose",
          giftNote: typeof story.giftNote === "string" ? story.giftNote : "A little flower to brighten your day."
        }));
      } catch (fallbackError) {
        console.error("Could not cache birthday story details for the first paint.", fallbackError);
      }
    }
  }

  function openDatabase() {
    return new Promise(function (resolve, reject) {
      if (!("indexedDB" in window)) {
        reject(new Error("This browser does not support local story storage."));
        return;
      }
      const request = indexedDB.open(DB_NAME, 1);
      request.onupgradeneeded = function () {
        const db = request.result;
        if (!db.objectStoreNames.contains(STORE_NAME)) {
          db.createObjectStore(STORE_NAME);
        }
      };
      request.onsuccess = function () { resolve(request.result); };
      request.onerror = function () { reject(request.error || new Error("Could not open story storage.")); };
    });
  }

  async function withStore(mode, operation) {
    const db = await openDatabase();
    return new Promise(function (resolve, reject) {
      const transaction = db.transaction(STORE_NAME, mode);
      const store = transaction.objectStore(STORE_NAME);
      let request;
      try {
        request = operation(store);
      } catch (error) {
        db.close();
        reject(error);
        return;
      }
      transaction.oncomplete = function () {
        db.close();
        resolve(request ? request.result : undefined);
      };
      transaction.onerror = function () {
        db.close();
        reject(transaction.error || new Error("Could not access story storage."));
      };
      transaction.onabort = function () {
        db.close();
        reject(transaction.error || new Error("Story storage was interrupted."));
      };
    });
  }

  function validateStory(story) {
    function validPhotos(photos) {
      return Array.isArray(photos) && photos.every(function (photo) {
        return photo &&
          typeof photo.name === "string" &&
          typeof photo.data === "string" &&
          photo.data.startsWith("data:image/");
      });
    }

    function validCount(count, length) {
      return count === undefined || count === null || (Number.isInteger(count) && count >= 0 && count <= length);
    }

    function validOptionalText(value) {
      return value === undefined || typeof value === "string";
    }

    function validGiftFlower(value) {
      return value === undefined || value === "rose" || value === "tulip" || value === "sunflower" || value === "blossom";
    }

    function validGiftNote(value) {
      return value === undefined || (typeof value === "string" && value.length <= 200);
    }

    return Boolean(
      story &&
      typeof story.birthdayName === "string" && story.birthdayName.trim() &&
      typeof story.wisherName === "string" && story.wisherName.trim() &&
      typeof story.secretCode === "string" && story.secretCode.trim() &&
      Array.isArray(story.letterPages) &&
      story.letterPages.every(function (page) { return typeof page === "string" && page.trim(); }) &&
      validOptionalText(story.memoryNote) &&
      validOptionalText(story.galleryCaption) &&
      validOptionalText(story.finalMessage) &&
      validGiftFlower(story.giftFlower) &&
      validGiftNote(story.giftNote) &&
      validPhotos(story.memories) &&
      validPhotos(story.gallery) &&
      validCount(story.memoryCount, story.memories.length) &&
      validCount(story.galleryCount, story.gallery.length)
    );
  }

  function downloadBlob(blob, filename) {
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
  }

  window.BirthdayStore = {
    isPublished: function () {
      return validateStory(window.BIRTHDAY_STORY);
    },
    hasStory: async function () {
      if (this.isPublished()) return true;
      const story = await withStore("readonly", function (store) { return store.get(STORY_KEY); });
      return validateStory(story);
    },
    load: function () {
      if (this.isPublished()) return Promise.resolve(window.BIRTHDAY_STORY);
      return withStore("readonly", function (store) { return store.get(STORY_KEY); });
    },
    save: function (story) {
      if (!validateStory(story)) {
        return Promise.reject(new Error("This birthday story is missing required information."));
      }
      return withStore("readwrite", function (store) { return store.put(story, STORY_KEY); }).then(function () {
        cacheBootstrap(story);
      });
    },
    validate: validateStory,
    bootstrap: function () {
      try {
        const cached = JSON.parse(localStorage.getItem(BOOTSTRAP_KEY) || "null");
        return cached && typeof cached.birthdayName === "string" && typeof cached.wisherName === "string"
          ? cached
          : null;
      } catch (error) {
        console.error("Could not read cached birthday names.", error);
        return null;
      }
    },
    export: async function () {
      const story = await this.load();
      if (!validateStory(story)) {
        throw new Error("Save a complete birthday story before exporting it.");
      }
      const blob = new Blob([JSON.stringify({ format: "birthday-story-v1", story: story }, null, 2)], { type: "application/json" });
      downloadBlob(blob, "birthday-story.json");
    },
    exportForHosting: function (story) {
      if (!validateStory(story)) {
        return Promise.reject(new Error("Save a complete birthday story before exporting it for hosting."));
      }
      const source = "window.BIRTHDAY_STORY = " + JSON.stringify(story) + ";\n";
      const blob = new Blob([source], { type: "text/javascript;charset=utf-8" });
      downloadBlob(blob, "story-data.js");
      return Promise.resolve(blob.size);
    },
    importFile: async function (file) {
      const text = await file.text();
      let parsed;
      try {
        parsed = JSON.parse(text);
      } catch (error) {
        throw new Error("That file is not valid birthday story JSON.");
      }
      const story = parsed && parsed.format === "birthday-story-v1" ? parsed.story : parsed;
      if (!validateStory(story)) {
        throw new Error("That file does not contain a complete birthday story.");
      }
      await this.save(story);
      return story;
    }
  };
}());
