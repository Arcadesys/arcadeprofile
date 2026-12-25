# Publishing campaign links

Generate a first-party link for every new promotional placement. No new service,
account, analytics identifier, or URL shortener is required.

```sh
node scripts/promo-link.mjs estelles-children threads fri_20261225
node scripts/promo-link.mjs estelles-children instagram solstice_2026
node scripts/promo-link.mjs estelles-preview resend holiday_2026
node scripts/promo-link.mjs estelles-children partner reviewer_pitch
node --test scripts/promo-link.test.mjs
```

Destination keys are `estelles-children` (book detail), `estelles-preview`
(preview and signup), `this-is-what-i-do-for-fun` (book detail), and
`it-takes-a-zoo` (public first draft). Add future titles only once an eligible
public destination exists. Sources are threads, instagram, linkedin, resend,
and partner. Content identifies a *public creative*, e.g. a post slug or date;
never use a person, recipient, email address, or private token as a label.
The syntax check cannot detect every possible personal identifier.

## Estelle's Children starting links

| Placement | URL |
| --- | --- |
| Threads Friday | https://www.thearcades.me/books/estelles-children?utm_source=threads&utm_medium=organic_social&utm_campaign=estelles_children&utm_content=fri_20261225 |
| Instagram holiday | https://www.thearcades.me/books/estelles-children?utm_source=instagram&utm_medium=social&utm_campaign=estelles-children&utm_content=solstice_2026 |
| Resend holiday preview | https://www.thearcades.me/novels/estelles-children?utm_source=resend&utm_medium=email&utm_campaign=estelles-children&utm_content=holiday_2026 |
| Partner outreach | https://www.thearcades.me/books/estelles-children?utm_source=partner&utm_medium=referral&utm_campaign=estelles-children&utm_content=reviewer_pitch |

These are generated links for use in drafts, not evidence of published posts or
sent emails. Do not edit an already sent broadcast. Do not add promotional UTMs
to internal navigation, verification, unsubscribe, or private gift URLs.

Use existing PostHog project 608995, Internet Presence Observatory dashboard
2557364, campaign insight 2LRldEtS and the [reader scorecard](./funnel-scorecard.md).
Preserve legacy Threads labels; group organic_social/social and
estelles_children/estelles-children as reporting aliases without double-counting.
Restrict comparison to eligible production events and exclude whole QA sessions.
Outbound Amazon clicks are purchase intent, not sales; verified KDP totals are
separate aggregate outcomes. No identity joining or additional telemetry.
