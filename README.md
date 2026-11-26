# BHVSH — Video Editor & Post-Production Studio

A cinematic scroll-scrubbed portfolio and booking website for **BHVSH**.

## Project Structure

```text
bloom-rose-to-website/
├── index.html          # Main HTML structure & content
├── css/
│   └── styles.css      # Design system, colors, layout & responsive rules
├── js/
│   └── main.js         # Production slate, hero frame scrub, Edit Bay, Color Lab & WhatsApp brief
├── hero-frames/        # 300 sequential frames (ezgif-frame-001.jpg ... 300.jpg) for Hero & thumbnails
├── videos/             # Reference video files (.webm / .mp4) used across video sections
├── favicon.png         # Browser tab icon
└── README.md           # Editing & asset replacement guide
```

---

## Which Video Is Used Where (`videos/`)

| Video File | Used In | Role |
| :--- | :--- | :--- |
| `videos/ref-01-kinetic-action.webm` | **Craft Rail** (Panel 01), **Recent Cuts** (*Apex Trail*), **Edit Bay** (`STAGE 02`), **Master Exports** (`16:9` preview) | Fast commercial / action cut |
| `videos/ref-02-color-scopes.webm` | **Craft Rail** (Panel 02), **Recent Cuts** (*Veloce Pro*), **Edit Bay** (`STAGE 03`) | Color grading scopes & timeline |
| `videos/ref-03-tactile-edit.webm` | **Craft Rail** (Panel 03), **Recent Cuts** (*Kinetic Desk*), **Edit Bay** (`STAGE 04`), **Master Exports** (`9:16` preview) | Tactile edit & speed-ramp showcase |
| `videos/ref-04-studio-finish.webm` | **Craft Rail** (Panel 04), **Recent Cuts** (*Nocturne*), **Edit Bay** (`STAGE 06`) | Studio finish & director review |
| `videos/ref-05-wedding-film.webm` | **Recent Cuts** (*Aarav & Meera*), **Edit Bay** (`STAGE 01`) | Warm Kodak-graded wedding highlight |
| `videos/ref-06-youtube-docu.webm` | **Recent Cuts** (*Midnight Edit Suite*), **Edit Bay** (`STAGE 05`) | Multi-cut YouTube / documentary sequence |

### How to Replace Any Video
1. Drop your new `.mp4` or `.webm` clip inside the `videos/` folder (keep filenames short, no spaces).
2. Update the matching path in:
   - **Recent Cuts cards** (`#work` in `index.html`): edit `data-video="videos/your-clip.mp4"` and the card's `<img src="...">` thumbnail.
   - **Craft Rail** (`#craft-rail` in `index.html`): edit `<video class="craft-video" ... src="videos/your-clip.mp4">`.
   - **Master Exports** (`#deliverables` in `index.html`): edit `<video ... src="videos/your-clip.mp4">` inside `.aspect-screens`.
   - **Edit Bay** (`bayClips` array in `js/main.js`): update `video: 'videos/your-clip.mp4'` and `thumb: '...'`.

> **Tip:** To use a video with sound in **Recent Cuts**, replace one of the `.webm` files with an `.mp4` that includes an audio track; `#modal-video` already has native volume & playback controls enabled.

---

## Which Images / Frames Are Used Where (`hero-frames/`)

- **Hero Scroll Scrub (`#hero`)**: Uses `hero-frames/ezgif-frame-001.jpg` through `ezgif-frame-300.jpg` (configured via `TOTAL_FRAMES` in `js/main.js`).
- **Services Sticky Panel (`#explainer` in `index.html`)**: `#exp-img-1` to `#exp-img-4` (`010`, `075`, `155`, `295`).
- **Parallax Statement (`#statement`)**: `hero-frames/ezgif-frame-075.jpg`.
- **Core Disciplines (`#columns`)**: `025`, `060`, `240`.
- **Color Lab Before/After (`#grades`)**: `hero-frames/ezgif-frame-001.jpg` (swap all 5 `<img>` sources inside `#grades` if you want a different test shot).
- **Edit Suite (`#suite`)**: `040`, `075`, `225`.
- **Contact Section Background (`#contact`)**: `hero-frames/ezgif-frame-260.jpg`.

To swap any still image, place your `.jpg`/`.png` in a folder (e.g., `hero-frames/` or `assets/`) and update the corresponding `src="..."` attribute in `index.html`.

---

## Common Edits

- **Colors & Fonts**: Edit CSS custom properties (`--bg-dark`, `--accent-amber`, `--accent-cyan`, `--font-display`, etc.) at the top of `css/styles.css`.
- **Services / Packages / Pricing**: Edit the copy and `data-base` / `data-mult` / `data-add` pricing attributes directly in `index.html` (`#packages` and `#contact`).
- **Studio WhatsApp Number**: Update `919372690567` in `js/main.js` (inside `bookingForm` submit) and in the footer `WhatsApp` link in `index.html`.
- **Footer Credit (`Design by Sanket`)**: Edit `.footer-credit` at the bottom of `index.html` (`wa.me/919324608194`).
- **Favicon**: Replace `favicon.png` in the root folder.

---

## Previewing Locally

Open `index.html` directly in Chrome/Edge, or run a quick local static server from this folder:

```bash
python -m http.server 8080
```

Then visit `http://localhost:8080`.
