# Grüns reference and ESA implementation — 6 November 2026

Observed on https://gruns.co/ in the browser:
1. Delayed promotional popup: “Try Your Luck”, nine face-down cards.
2. Selected cards 1, 5 and 9. Each revealed 55% off in this session.
3. Three matches led to “You’ve Got 55% Off + Free Shipping”.
4. Selected the “easy nutrition solution” problem choice.
5. Email capture appeared. Stopped without submitting personal information.

ESA adaptation: guaranteed 60% offer, nine cards / three selections, four customer problems, relevant package recommendation, live server quote, links carrying NEXTMOVE60. No random prize claim, countdown or email gate. Choice stays in browser session; this is not an email lead-capture system. Popup appears after 6 seconds once per session, can be reopened, and does not interrupt purchase forms or open video dialogs.

Owner confirmed 60% on all current once-off packages. Code uses existing server-side discount engine; monthly management excluded; no stacking; no expiry was requested. Code created in production D1 and GET quotes verified against all ten currently purchasable Stitch tiers. No payment was made.

Pay Later: https://support.stitch.me/hc/en-us/articles/47563073457937-What-is-Stitch-Pay-Later confirms repayment options shown before confirmation. We do not imply instalments depend on future sales or service builds are instant.

Proof: leaderboard-proof.json uses the same shopifyBoard query as dashboard. Monetary source stores millionths of ZAR, divided by 1,000,000. Lifetime received less refunds, not monthly sales or profits. Founder/operator rows separated from students. Snapshot dates retained. User authorizes named results publication; no private contact or store credentials copied.

Payment-method restriction source is retained in commit 256ecf515edd1b520f0cb36403d13f8c497c7c45, with members backend commit 7623b6f. Reapply the three proof-offer UI files from that commit after backend deployment succeeds, retaining the 6000ms delay. Cloudflare API 503 prevented deploying the restriction.
