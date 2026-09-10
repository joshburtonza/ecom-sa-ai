# Payment-to-membership release

Checkout stores buyer name and optional WhatsApp number alongside the existing email/order.
Contact details stay in private databases and the admin-only buyer list, not Yoco metadata or public status responses.

Verified live payment webhooks deliver a signed order to the independent dashboard.
The shared runtime secret `ESA_MEMBER_SYNC_KEY` must be configured on both Workers.
The receiver verifies a timestamped HMAC scoped to its endpoint. It validates product,
price and payment identifiers and rejects conflicting order replays.

Community orders provision a member by checkout email. Existing member IDs, admin roles
and suspended statuses are preserved. Mastermind orders are recorded and emailed but
do not grant community membership. A welcome email tells community buyers to sign in
using the same checkout email, receive a login code and use no invitation code.

The dashboard cron runs every five minutes. It pulls up to 20 unacknowledged orders
from the authenticated sales endpoint and retries pending welcome emails. Yoco webhook
delivery also retries on immediate bridge failure. Email submission and delivery are
not the same: the admin sent status means Cloudflare accepted the message. A crash
after provider acceptance but before the DB acknowledgement can send a duplicate email.

Historical orders with no newly collected buyer name are deliberately excluded from
automatic grants/mail. Reconcile earlier live orders with the owner before backfill.
No refunds, account suspension, Yoco keys or billing plans are changed by this release.

Deployment order: review additive migrations; configure the shared secret; apply
dashboard migration 0005; deploy dashboard with cron; publish the saved sales release
(which applies migration 0002) with ESA_TERMS_VERSION=2026-09-10. Preserve every other
environment variable. Do not log/read OTPs or private runtime secret values.

Local verification uses isolated D1 and mock Yoco/email responses only. A real paid
transaction and real welcome-email delivery remain separate owner-led acceptance tests.
