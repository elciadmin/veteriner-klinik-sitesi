# Scheduled publishing rollout

The preview credential is temporary and DB-enforced read/insert only within `health-v3`. Do not commit URLs or credentials. Netlify must rebuild the preview after its encrypted deploy-context variable changes.

1. Run the authenticated three-channel synthetic probe from the publisher dashboard. Verify the future job is absent before its due timestamp, exactly one booking wins, each mock channel runs once, and zero external publications occur. Check simultaneous cancellation and retry tests.
2. Verify the hosting scheduler itself runs at the due minute with dummy adapters and no live external requests. Never treat a manually invoked probe as proof of the platform timer.
3. Production uses an independent restricted database role and flags. Verify the new queue is empty before enabling any live dispatch. Never migrate or replay old test jobs. The actual three social platforms may finish at different times.
4. Roll back by disabling `ELCI_SCHEDULED_PUBLISH_ENABLED` and redeploying; do not submit or retry ambiguous jobs. Do not alter instant publishing, clinic finance, or patient systems.
