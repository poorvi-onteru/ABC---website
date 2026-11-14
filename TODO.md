# Always Been Closing delivery outcomes

## Brand system and chrome
- [ ] The website uses the Always Been Closing navy/white palette: light base `#FFFFFF`, surface `#F3F5F9`, primary `#0B2A6B`, ink `#0A1630`, muted `#4A5670`; dark base `#070E1F`, surface `#101C36`, primary `#8EA8FF`, text `#F2F5FA`, muted `#A9B4CC`; no yellow, red, green, or other accent colors remain in the authored brand UI.
- [ ] Typography loads Archivo Variable 100–900 for headlines/display, Geist for body/UI, and Geist Mono for labels; Newsreader Italic is reserved for the ABC monogram inside the official logo stamp.
- [ ] The header uses the official Always Been Closing circular stamp logo from the supplied guideline, links the agency name to home, includes Services, Proof, Contact, and AI Tools, and has one primary “Book a call” CTA.
- [ ] The layout remains mobile-first, fast-loading, asymmetric, boutique B2B, and avoids layout shift; interaction states use navy/white depth, sharp rules, and restrained tactile motion.

## Hero and ticker
- [ ] Home presents “You have the leads. We close them.”, the existing direct subheadline, and one primary “Book a call” CTA.
- [ ] A seamless infinite ticker sits directly below the hero and continuously scrolls these exact phrases separated by dots: `OUTSOURCED CLOSING`, `FRACTIONAL SALES LEADERSHIP`, `INBOUND PIPELINE`, `FORECASTING`, `COLD OUTREACH`, `CLOSED, PAID REVENUE`.
- [ ] The caustic/noise treatment remains subtle, uses no non-brand accent color, responds smoothly, preserves text readability, and does not cause layout shift.

## Services, proof, and contact
- [ ] Services show Outsourced Closing and Fractional Sales Leadership side by side on desktop and stacked on mobile.
- [ ] Outsourced Closing explains that a dedicated closer works the inbound pipeline and produces closed, paid revenue rather than warm leads.
- [ ] Fractional Sales Leadership explains senior sales oversight, forecasting, and coaching.
- [ ] Proof includes Padmavati Marketing, Mellow Designs, and Monday Morning Media context plus one or two short case mentions.
- [ ] Contact provides one primary CTA format plus clickable email and phone targets.

## AI Tools surface
- [ ] `/products` is labeled AI Tools and keeps account creation/login, flat-fee batch logic, ICP intake, outreach file upload/paste, processing disclosure, success/error/loading states, downloadable output, and checkout intent isolated to the product surface.
- [ ] AI Prospecting includes industry, company size, and geography fields and states that a paid batch returns 100 researched prospects.
- [ ] AI Outreach accepts a CSV or pasted prospect list and states that it drafts personalized outreach emails.

## Engineering and delivery
- [ ] `public/manus-routes.json` reflects all current page routes and returns valid JSON from the running server.
- [ ] Metadata, favicon/logo wiring, responsive overflow, reduced-motion behavior, typecheck, and production build pass.
- [ ] The final source is committed and pushed as a managed checkpoint after preview reload verification.
