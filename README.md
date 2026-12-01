# Moven website

Static site (`public/`) served by the existing Cloudflare Worker, with `POST /api/contact` sending enquiry email through Cloudflare Email Sending.

## Deploying

The site is already a Cloudflare Worker. Merging to `main` updates that Worker when Workers Builds deploys this repo. Do not create a second Worker, and do not move the custom domains.

`wrangler.jsonc` adds the `send_email` binding `CONTACT_EMAIL`, restricted to `hello@wearemoven.com`. The next deploy applies that binding. Email Sending for `wearemoven.com` is already onboarded. Mail is sent from `website@wearemoven.com` with the visitor as reply-to.

The Worker name in `wrangler.jsonc` is `wearemoven`. There was no wrangler config in the repo, so confirm that name matches the existing Worker in the Cloudflare dashboard before merging. If the live Worker uses a different name, change `name` first. A mismatch makes Workers Builds create a new Worker instead of updating the current one.

No routes are declared here. Leave the domains attached to the existing Worker in the dashboard.
