# Shapeshifters · shapeshifters.supply

The store for Affinity templates, brushes, textures and social media packs.
Built with **Astro**, edited in **Pages CMS**, hosted on **Cloudflare Pages**, checkout through **Polar**.

## Run it locally

Needs Node 22.23 or newer.

```bash
npm install
npm run dev      # http://localhost:4321
npm run build    # outputs to dist/
```

## What's where

| Path | What it is |
| --- | --- |
| `src/content/products/` | One Markdown file per product (frontmatter + description) |
| `src/content/tutorials/` | One Markdown file per tutorial |
| `src/content/tools/` | One YAML file per tool on the Tools page |
| `src/data/site.json` | Announcement bar, pricing plans, FAQ, Discord and all-access links |
| `src/styles/global.css` | Brand tokens (lime is now mint `#5ef8b0`): change `--lime`, `--lilac` and `--ink` here to restyle everything |
| `public/images/` | Uploaded images (Pages CMS puts uploads here) |
| `.pages.yml` | Pages CMS configuration |

### Pages

- `/` homepage, with two ways in: "I design in Affinity" and "I build for the web"
- `/shop/` everything, with live search and a "Works with" filter (`/shop/?q=halftone`, `?tool=framer`)
- Four sections, each with a page per type:
  - `/graphics/`: `effects`, `textures`, `brushes`, `icons`
  - `/templates/`: `social`, `brand`, `print`, `presentations`
  - `/mockups/`: `devices`, `posters`, `stationery`, `signage`, `social-ads`
  - `/web/`: `webgl`, `framer`, `code`, `sites`
- `/collections/offset/`, `/collections/detach/`, `/collections/glass/` collections
- `/products/<file-name>/` product pages
- `/learn/` with `/learn/tutorials/`, `/learn/cheat-sheets/`, `/learn/tips/` and `/learn/tools/`; lessons at `/learn/<file-name>/`
- `/license/`, `/thanks/` (after signing up), `/welcome/` (after confirming by email), `/start/` (after paying for All-access), `404`

### Structure

Sections, types, the "Works with" tools and collections are defined in `src/lib/structure.ts`. A product's **Type** (in Pages CMS) puts it in a section; a type without products shows as **Soon** in the menu until the first one is published. To add a new type, add it to `categories` in `structure.ts` and to the Type options in `.pages.yml`. Old addresses (`/shop/brushes/`, `/tools/`…) redirect via `public/_redirects`.

## Go live

1. **GitHub.** Create a repository and push this folder to it.
2. **Cloudflare Pages.** Workers & Pages → Create → Pages → Connect to Git → pick the repo. Framework preset **Astro**, build command `npm run build`, output folder `dist`. If the build complains about Node, add the environment variable `NODE_VERSION` = `22`. You get a free `*.pages.dev` address to test on first.
3. **Domain.** In the Pages project → Custom domains → add `shapeshifters.supply`. With the domain registered at Cloudflare, the DNS is set up for you.
4. **Pages CMS.** Sign in at pagescms.org with GitHub and open the repo. The editor reads `.pages.yml`, so Products, Tutorials, Tools and Site settings show up straight away. Every save is a commit, and Cloudflare redeploys automatically.

## Web products: live demos and videos

Web products (WebGL effects, Framer components, code) have three extra fields in Pages CMS:

- **Live demo URL**: a page that runs the effect. Adds an "Open live preview" button, and with
  **Show the demo in the gallery** on, the demo runs as the first gallery slide. Use a full URL
  (e.g. `https://fx.shiftedshape.com/embed/retro-screen/`) or a page in this site under
  `public/demos/<name>/index.html` (then the URL is `/demos/<name>/`). Retro Screen, Glass Trail,
  Selection Stage FX and Shift Reel live there now: each has the effect's JavaScript next to its page, and
  `embed/` is the bare effect for the gallery slide. An embed on another domain
  must allow `https://shapeshifters.supply` in its `frame-ancestors` header.
- **Demo shape**: the aspect ratio of the demo slide.
- **Cover video**: a short muted loop (MP4/WebM, a few MB) that plays on cards instead of the
  cover image. Keep the cover image too: it is the poster and the share image.

## Home hero

Pick the hero in Pages CMS → Site settings → **Hero (home page)** → Hero style. The default is
`reel` with Hero reel → direction `vertical`: the copy on the left on a soft canvas grid (Hero →
Background grid, `studio` at strength 0.05; it runs edge to edge and fades out), two lanes of
covers on the right running in opposite directions, with the selection frame and handles on hover.
Phones get one horizontal strip under the copy. Other styles: `ring`, `stage`, `canvas`.

**Your own images:** Site settings → **Hero images**. Add images (landscape, about 3:2) with an
optional badge label, file name and link. "Show in the hero": `own` = only your images (an empty
list falls back to the product covers), `mix` = your images first, then product covers, `products`
= covers only. Works for reel, ring and canvas; the stage places products by name in Hero board.

Under the hero sits the **bento** of new & featured products (Site settings → Home bento: pick up
to six products, the first gets the big tile; empty = the products marked "Show on homepage").
The ticker closes the page, right above the footer.

## Sidebar

`src/components/Sidebar.astro`: a light paper rail with a halftone fade at the bottom
(`public/brand/rail-halftone.svg`) and the print version of the S mark
(`public/brand/shapeshifters-mark-print-*.webp`). It stays light in dark mode.

## Buttons and ticker

Buttons (`.btn`, `.btn-ink`, `.btn-lime`, `.btn-lilac`) are chunky 3D buttons: the face sits on an
offset shadow filled with halftone dots. On a dark block add `on-dark` to the block and the shadow
turns lime.

The home page ticker (`src/components/Ticker.astro`) shows the product types that have items, the
collections and popular searches, with 3D objects in between. How to render new objects:
`tools/ticker-3d/README.md`.

## Demo style

Every live demo and playground (WebGL, shaders, Framer components, tools) uses the same look:
black UI, lime accent, lilac as second colour. Add one line to a new demo page:

    <link rel="stylesheet" href="/demos/shapeshifters-ui.css">

and build it on the `--ss-*` tokens in that file (`--ss-bg`, `--ss-panel`, `--ss-line`, `--ss-fg`,
`--ss-muted`, `--ss-lime`, `--ss-lilac`, `--ss-on-accent`, `--ss-font`, `--ss-display`, `--ss-mono`).
Change a colour there and every demo follows.

## Sign-up form

The form at the bottom of every page (`src/components/Footer.astro`) changes its text to match the
button that led to it. Give a link to `#join` the attribute `data-join` (`waitlist`, `soon` or `open`)
and, for one pack, `data-pack="Its name"`. The texts are in `src/scripts/site.js`. Without `data-join`
the form offers the free Starter Pack. A paid pack without a checkout link shows "Tell me when it
opens"; add the link in Pages CMS and it becomes the buy button.

The form sends which button people used in the Kit custom field `interest`. Create that field once in
Kit, or the answer is not kept. For All-access it also says `yearly` or `monthly`, whichever the switch
above the plans showed.

A button (`.btn`) opens this same form on the spot, in its own place. Text links go to the form at the
bottom of the page. What people see: sign up → `/thanks/` ("Almost in", check your email) → the button
in Kit's email → `/welcome/`, which starts the download and says so.

## Free Starter Pack (the zip)

The zip is too big for the website itself (Cloudflare Pages allows 25 MB per file), so it is attached to
the GitHub release **starter-pack** of this repository. To swap it: open the release, choose Edit, remove
the old zip, add the new one under the same name (`shapeshifters-free-starter-pack.zip`) and save. The
address stays the same. Did the size change? Update it in Site settings → Free Starter Pack download. Did
the contents change? Also update the texts in `free-starter-pack.md`, `Footer.astro`, `welcome.astro` and
the home page.

## Before/after sliders

A gallery image can have a **Before image (optional)**: the same photo without the effect. The
product page then shows that slide as a before/after slider (drag, or hover with a mouse). The
label on the right is the part of the alt text before " · " (e.g. `Halation · neon street`).
The FX sets use the shared photos in `public/images/fx-photos/`.

## Script pages

The top of the page shows every gallery picture that has an **Effect name**, so give each effect in the pack one
(`src/components/packs/ScriptHero.astro`). The bottom 11% of a picture is hidden, because the current ones have a name tag there.

Below that, every paid product of type Effects & scripts shows **Make it yours**
(`src/components/packs/ScriptGrid.astro`). Fill it in Pages CMS:

- **What you can adjust**: the settings, as a short list.
- **Settings screenshots**: real screenshots of the settings windows, with transparent corners. Two or four work best.

Acid Smudge FX also has a tryout with two photos (`src/components/packs/AcidSmudge.astro`). To change a photo, put
`l-<name>.jpg` and `l-<name>-<effect>.jpg` for all seven effects in `public/design/fx/` and change its name in that file.

## Design options on previews

Preview builds can show a small panel to compare design options (`src/components/PreviewSwitch.astro`); the live site never does.
`src/layouts/Base.astro` lists the options (`tryouts`, empty now). Links can carry a choice, e.g. `?cards=b`.
After a choice is made, remove the group and the CSS of the options that were dropped.

## Selling with Polar

Each product has one or more **licenses** (e.g. Personal and Commercial). For each license:

1. In Polar, create a product with that price and attach the download files as a benefit.
2. Create a checkout link for it.
3. Paste the link into the license's **Polar checkout link** field in Pages CMS.

Until a link is filled in, the buy button reads "Checkout coming soon" and does nothing. Free packs work the same way with a free Polar product, which also collects the buyer's email.

**Checkout overlay.** Buy buttons open Polar's checkout on top of your page instead of a new one. For this to work, add every domain the site runs on in Polar under **Settings → Embedding** (e.g. your `*.pages.dev` test address and `shapeshifters.supply`), or the overlay stays blank. Turn it off under Site settings → "Checkout as overlay" to send buyers to Polar's page instead.

**Sandbox vs live.** Polar's sandbox and production are separate accounts. Test with sandbox links and Stripe's test card `4242 4242 4242 4242`; at launch, recreate the products in production and swap in the live links.

**All-access.** Create four subscription products in Polar: yearly and monthly, for one person and for teams. Give each a checkout link with the success address `https://shapeshifters.supply/start/` and paste the links under Site settings → Pricing plans → Polar checkout link. Each button changes from the waitlist to the checkout as soon as its link is there, and "Coming soon" goes away. `/start/` is the "Let's create." page people see after paying; check that its text matches what Polar's email gives them.

## Forms

Both forms are connected in **Site settings → Forms**. While those fields are empty they fall back to Netlify Forms, which only works on Netlify.

- **Newsletter → Kit.** In Kit, create a form (Grow → Landing pages & forms), open it, and copy the number from its embed code (`app.kit.com/forms/1234567/subscriptions` → `1234567`) into **Kit form ID**. In the form's settings, set *After subscribing* to redirect to `https://shapeshifters.supply/thanks/`, and set *After confirming redirect to* in the confirmation email to the URL `https://shapeshifters.supply/welcome/` (not to a file).
- **Tool suggestions → Web3Forms.** Get a free access key at web3forms.com for the email address that should receive suggestions, and paste it into **Web3Forms access key**. Visitors land on `/thanks/` after sending.

Response headers (caching, security) live in `public/_headers`, which Cloudflare Pages reads.

## Before launch

Search the project for `[` placeholders and replace them:

- `[YOUR LICENSE TERMS]` in `src/data/site.json` and `src/pages/license.astro`
- `[PRICE]` in the pricing plans (`src/data/site.json`)
- `[WHY YOU USE IT]` for design.dev (`src/content/tools/design-dev.yml`)
- `[FILE TYPES]`, `[SIZE]`, `[VERSION]` in product specs

Also:

- Set `affiliate: true` only on tools where you've joined a real affiliate programme, and paste your affiliate link as the `url`.
- Fill in `discordUrl` and `affinityUrl` in Site settings (the Discord lines and the "Get Affinity" button stay hidden until they're set).
- The sample products, tutorials and counts are placeholders from the design. Replace them with the real packs.

## Fonts

Inter and Space Grotesk are self-hosted through Fontsource, so no requests go to Google (no cookie or GDPR questions about font loading).
