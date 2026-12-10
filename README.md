# A Little Birthday Story

A responsive birthday journey built with HTML, CSS, and vanilla JavaScript. The creator page personalizes the names, secret code, letter, photo galleries, final note, and flower gift.

## Run locally

Serve this folder over HTTP or HTTPS rather than opening the HTML files directly. For example:

1. Open a terminal in this folder.
2. Run `python -m http. server 8000` (or use the VS Code Live Server extension).
3. Visit `http://localhost:8000/creator.html`.

No build step or package installation is required.

## Create and share a birthday link

1. On `creator.html`, enter both names and a secret code, write the letter, optionally add photos and a final note, and choose a flower and gift-card note.
2. Select **Save birthday website**.
3. Select **Export for hosting**. This saves the current form and downloads a `story-data.js` file with the story embedded.
4. In a copy of the site folder, replace `js/story-data.js` with the downloaded file.
5. Deploy that folder following [PUBLISH.md](./PUBLISH.md). Do not deploy `creator.html`.
6. Share the deployed `index.html` URL.

Uploaded images are compressed to JPEG (maximum 1600 px on the longest side, quality 0.8) before saving. The hosting export reports its size and warns when it exceeds 10 MB.

**Privacy:** the published story and secret code are included in client-side JavaScript, and photos are embedded in that file. Anyone who can access the site can inspect those values; the code is a reveal gate, not security. Share the site only with people you trust. The pages use `noindex`, but that is not access control.

## Other export option

**Export JSON** downloads a `birthday-story.json` backup. Use **Import a birthday story** on another creator page to load it into that browser. JSON import is not needed for a hosted birthday link.

## Pages

- `creator.html` — story editing, preview, import, and exports.
- `index.html` — birthday welcome.
- `secret-code.html` — secret-code check.
- `letter.html` — interactive letter.
- `memories.html` — shared memories.
- `photo-gallery.html` — birthday person's gallery.
- `cake.html` — animated cake and birthday wish.
- `final.html` — final personal message.
- `gift.html` — animated flower gift and birthday card.

The creator's **06 The gift** section chooses a rose, tulip, sunflower, or cherry blossom and an optional card note. Older story exports without these fields continue to use a rose and the default gift note.

## Themes

| Page | Theme |
|---|---|
| `index.html` | `navy-silver` |
| `secret-code.html` | `black-gold` |
| `letter.html` | `choc-beige` |
| `memories.html` | `olive-offwhite` |
| `photo-gallery.html` | `sky-white` |
| `cake.html` | `maroon-cream` |
| `final.html` | `pink-white` |
| `gift.html` | `black-gold` |
| `creator.html` | `maroon-cream-light` |

To change a page's colors, change its `data-theme` value on the `<html>` element. To add a theme, copy a theme block in `css/themes.css` and set its token values.
