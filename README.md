# Stegodon

**Try it at [hdragos.github.io/typegpu-stego-showcase](https://hdragos.github.io/typegpu-stego-showcase/).**

Hide a secret message in an image, and reveal it again, in your browser. A showcase
for [typegpu-stego](https://github.com/hdragos/typegpu-stego), which hides data in the
lowest bits of an image's pixels, on the GPU through [TypeGPU](https://typegpu.com)
when one is available.

The toolbar has an Encode and a Decode menu, and each lists the algorithms it can
use: LSB for now, with PVD to follow. Everything runs in the browser: images are
never uploaded.

Hide a text message, or any file that fits. A file keeps its name, and a checksum
confirms that it comes back intact.

Both pages share the channel masks: which bits of red, green and blue hold the
message. The default, 1, 1, 1, is the lowest bit of each. Change them by number, or
bit by bit. An image decodes only with the masks it was encoded with.

The slot stride is the distance between the bits that hold the secret. On the encode
page it's the largest at which the secret fits, so a short message spreads over the
whole image instead of filling its top rows, and it follows the secret as you type.
Type another to choose it yourself. An image decodes only with the slot stride it was
encoded with: the encoded image's caption says which, and Decode it fills it in.

Under the encoded image, and under the image being decoded, a status line says how the
run went: the algorithm, whether the GPU or the CPU ran it and how long it took, the
image's size, the secret's size, and the settings. The library picks the backend by
itself. With a GPU, it runs images of 65,536 pixels (256 × 256) or more there, up to what the
GPU can hold, and smaller images on the CPU, where they're faster. Without one,
everything runs on the CPU. The toolbar's Run log button opens a drawer with every run
since the page loaded, up to the latest 100, each with its time and its backend.

To compare an encoded image with the original, switch on its onion skin, as in
GitHub's image diffs. It lays the encoded image over the original, with a slider to
fade from one to the other.

## Running it

The app uses the library from a sibling folder, so clone both side by side, and build
the library first:

```bash
git clone https://github.com/hdragos/typegpu-stego.git
git clone https://github.com/hdragos/typegpu-stego-showcase.git
cd typegpu-stego
pnpm install
pnpm build
cd ../typegpu-stego-showcase
pnpm install
pnpm dev
```

## Deployment

Every push to `main` deploys the app to GitHub Pages, through the `Build and deploy`
workflow. It builds the library from a release tag, `LIBRARY_TAG` in
`.github/workflows/deploy.yml`, rather than its latest code. Pull requests run the same
checks and build, without deploying.

## Search engines and link previews

Search engines ignore everything after a `#`, so to them the app is one page. What
they and link previews read is in the HTML itself:

- `index.html` has the title, the description, and the Open Graph tags that shared
  links show, with `public/og-image.png` as their picture. Its `#root` also says what
  the app is, until the app replaces it.
- `about.html`, the About page, is plain HTML, without JavaScript, so it's a page of its
  own to search engines. Vite builds it next to the app, and the app's footer links to
  it. Its styles are in `src/styles/about.css`.
- `public/sitemap.xml` lists both pages. Submit it in Google Search Console. A
  `robots.txt` can't point to it, as one counts only at the root of
  `hdragos.github.io`.

`scripts/og-image.html` draws `public/og-image.png`. It says how to draw it again.

## Project layout

- `src/app/`: the Redux store, the router, and the layout every page shares, with its
  toolbar.
- `src/features/`: one folder per page, `encode/` and `decode/`, each with its Redux
  slice and thunks, `channelMasks/`, for the masks both pages share, `slotStride/`, for
  the slot stride box both pages use, and `runLog/`, for the runs both pages log.
- `src/components/`: generic UI, such as buttons, dropdown menus, panes and the image
  viewer. It knows nothing about steganography.
- `src/stego/`: the app's logic that isn't UI: the codec, reading and saving images,
  and loading the sample images.
- `src/assets/`: the logo, the two sample images, and the Bedstead font. The big
  sample, a lake, runs on the GPU, and the small one, a pear, on the CPU.
- `src/constants/`: the app's constants, one file per kind.
- `src/styles/global.css`: the colours, sizes and fonts every component shares, and the
  About page uses. The
  look is Teletext's, dark only for now. Headings and labels use
  [Bedstead](https://bjh21.me.uk/bedstead/), which is in the public domain and lives in
  `src/assets/fonts/`. Everything else uses IBM Plex Mono.

Pages live after a `#`, as in `/#/encode/lsb`, so any static host can serve them all
from the one `index.html`.

## How it keeps the message intact

The message lives in the bits the channel masks select, so anything that nudges pixel
values destroys it. The app avoids the three ways a browser can do that:

- **Colour management.** Images are decoded with colour conversion off, so the pixels
  are exactly the file's.
- **Transparency.** A browser canvas can round the colours of partly transparent
  pixels when it saves them. So before hiding a message, the app fills transparent
  areas with white.
- **Lossy formats.** The result is always saved as a PNG, which is lossless. A JPEG,
  or an app that recompresses images, destroys the message.

## Checks

Run these before pushing:

```bash
pnpm run format:check
pnpm run lint
pnpm run typecheck
pnpm run test
pnpm run build
```
