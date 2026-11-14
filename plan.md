# Always Been Closing website plan

## Implementation approach

Retain the existing Vite + React + Express managed project and rebuild the presentation layer around the supplied Always Been Closing brand guidelines. Keep the existing routes and managed server, but rename the product surface to AI Tools in navigation and metadata. The public marketing page remains a lightweight, scroll-led boutique B2B site. The AI Tools surface remains isolated to `/products`, with account/login, intake forms, simulated batch processing, checkout intent, and downloadable sample output contained inside the product workbench.

Use the guideline's navy/white system only: light base `#FFFFFF`, surface `#F3F5F9`, primary `#0B2A6B`, ink `#0A1630`, muted `#4A5670`; dark base `#070E1F`, surface `#101C36`, primary `#8EA8FF`, text `#F2F5FA`, muted `#A9B4CC`. Remove prior yellow, red, green, blue, and accent literals. Load Archivo Variable for display, Geist for body/UI, Geist Mono for labels, and reserve Newsreader Italic for the ABC monogram inside the supplied stamp artwork.

Use the extracted official navy stamp asset from the attached brand guideline as the header mark. Do not redraw or recombine the locked mark. Add a compact header with Services, Proof, Contact, AI Tools, and one Book a call CTA. Place a hardware-accelerated infinite ticker directly after the hero using the exact phrases and a navy/white palette. Keep the caustic image as an optional low-opacity, navy/white-compatible atmospheric layer behind the hero signal rail; it must never reduce text contrast or cause layout shift.

## Project structure

- `client/src/App.tsx`: route shell for public marketing, product surface, and branded 404.
- `client/src/pages/Home.tsx`: public hero, ticker, services, proof, contact, and shared site chrome.
- `client/src/index.css`: brand tokens, Archivo/Geist typography, responsive layout, ticker animation, tactile states, and reduced-motion rules.
- `client/src/pages/NotFound.tsx` and `client/src/not-found.css`: branded fallback route.
- `public/brand/abc-stamp-navy-transparent.png`: cropped official stamp artwork extracted from the supplied guideline PDF.
- `public/manus-routes.json`: synchronized route manifest.
- `server/_core/index.ts`: health, route manifest, and durable image serving before the SPA fallback.

## Design direction

**Movement:** Swiss editorial sales desk with restrained digital utility (0.08); **Movement:** archival B2B field manual (0.06); **Movement:** monochrome data-room interface (0.05). Choose the first.

**Core principles:** navy and white restraint; asymmetric editorial hierarchy; hard rules and sharp borders; motion only where it clarifies momentum.

**Color philosophy:** navy is the operating surface and white is the signal. The system uses contrast, spacing, and linework for depth rather than decorative color.

**Layout paradigm:** a narrow, asymmetric editorial rail: oversized statement on the left, proof and operational signal on the right, with sections separated by rules and a full-bleed ticker break.

**Signature elements:** official ABC stamp; high-speed dot-separated ticker; fine scan-line/caustic signal field behind the hero rail.

**Interaction philosophy:** every interactive element should feel like a physical control: immediate press response, clear active state, no gratuitous flourish.

**Animation:** GPU-friendly transform/opacity only for reveals and ticker movement; slow background drift; no layout-shifting effects; all motion disabled or minimized under `prefers-reduced-motion`.

**Typography system:** Archivo 850/700 for display and headings, Geist 400/500/600 for body and UI, Geist Mono 600 uppercase for labels and ticker metadata, Newsreader Italic only inside ABC stamp artwork.

**Brand essence:** Always Been Closing is the operator-led sales execution partner for founder-led B2B teams with demand but no deals. Direct, composed, accountable.

**Brand voice:** short, concrete, second-person. Example lines: “You have the leads. We close them.” and “The scoreboard is simple: closed, paid revenue.”

**Wordmark and logo:** a locked circular ABC stamp from the supplied PDF, paired with the agency name as a plain text link; never reconstruct the ring from separate DOM letters.

**Signature brand color:** `#0B2A6B` navy.
