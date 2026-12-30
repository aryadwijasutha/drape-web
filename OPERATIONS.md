# Drape beta operations

## What the software enforces

- Drape uses Supabase Auth. When automatic confirmation is enabled, a pending address alone provides no proof of inbox access. A dedicated owner record controls the administrator role. A verified-email database trigger assigns pending or approved according to the current registration policy. This applies even if the provider verifies an address outside the normal UI. A login can enroll a previously inactive account. Existing states are never promoted by changing the mode.
- The server checks the authenticated Supabase user and current membership on every protected request. Decisions use a version check so an older admin tab cannot silently overwrite a newer decision. Owner-only functions record changes in the same transaction. Owner enrollment requires SQL Editor privileges.
- Public database functions are narrow invoker wrappers around private functions with fixed search paths. Row-level policies require both active status and the caller’s UID for wardrobe records and file paths. A suspended member cannot regain access merely by retaining an old session. Existing screen contents or downloaded copies cannot be remotely erased.
- PostgreSQL holds one revisioned document per owner. A stale account or revision is rejected. The UI should refresh before reapplying changes. Bulk item capture saves incrementally. Calendar batches and trip saves commit as one document. Each document is limited by the app to 3 MB of JSON. This approach is suitable for a pilot. Measure payloads, writes and conflicts before larger usage.
- Front photos use the private WebP bucket with a 4 MB object limit. A back photo can be up to 1.5 MB. Save the two sides separately if they exceed the combined upload limit. Trash retains images until permanent deletion. Retry any pending cleanup in Wardrobe management. File storage and record commits are separate. Check for unreferenced files after interrupted saves. Public HTTPS photo imports use a validated server fetch with address, redirect, byte and time limits. Database counters allow 20 import attempts per account in a one-minute window across server instances.
- A fitting photo stays local to the tab. Saving an avatar from a photo stores a cropped face texture and geometry. Manual avatars remain available. The browser loads the optional portrait worker from public/portrait. Model and library attribution is in that folder. Review consent, deletion, rights and hosting regions before broader use.
- Registration, login and email delivery depend on provider rate limits. Before widening the audience, set abuse controls at the host and provider, monitor storage and egress, and test the email path under a representative registration burst. Hosting functions may share an outbound IP. Captcha integration, approval emails, automatic account erasure and per-member storage billing are outside this build.

## Owner access and recovery

- Before the upgrade, enable TOTP enrollment and verification. Secure the hosting, repository, mail and Supabase administrator accounts independently. Keep a tested recovery method for the project administrator. Complete initial owner enrollment yourself in a trusted session before sharing access.
- The first visit to /admin asks the owner to pair an authenticator. A previously verified authenticator can be used immediately. A fresh password session needs a current code before member lists, decisions and reports can load. Both the admin API and database functions check authorization. Ordinary member sign-in is unchanged.
- In staging, try a wrong code and a valid one, sign out, then repeat in another browser. Verify that another member cannot load any admin tab. Rehearse losing the authenticator with a disposable staging owner. Use a protected backup if available. Otherwise the verified Supabase project administrator must validate the owner independently, revoke sessions, recover the account through the provider’s factor management and supervise re-enrollment. Keep the deployment restricted during recovery and check the decision log afterward. Never ask a tester to send a QR code or key.
- Coordinate the SQL update and deployment. A 4.2 admin screen cannot perform the new verification. If the update is interrupted, keep access restricted and finish deploying the compatible app. Keep the existing owner and access rules in place.

## Diagnosing registration

Record the time, deployment version, action and short reference shown on the screen. Match it to a **drape.auth** entry in the server log and compare the category with Supabase Auth and mail delivery logs. Drape logs the reference, action, response status and a restricted reason code for these events. Avoid request bodies, tokens and personal data. A generic error shown in an older version cannot establish the original cause.

| Diagnostic | Action |
| --- | --- |
| email_address_not_authorized | Check the verified SMTP sender and test a mailbox outside the project team. |
| signup_disabled or email_provider_disabled | Check both provider signup settings and the Drape registration policy. |
| invalid_signup_session | Check the provider session and email configuration. Ask the member to sign in again. |
| guard_limit or rate limit | Wait for the applicable limit to expire. Avoid repeatedly requesting codes. Check provider limits for shared networks. |
| guard_unavailable | Verify that the protected server environment uses the key for this project, verify setup.sql and check connectivity. |
| otp_expired | Request a fresh email and enter the newest numeric code. |

### Beta signup and owner alerts

The Supabase confirmation setting determines whether the form asks for an email code. With automatic confirmation, keep registration set to **Approval required** and independently check that the applicant owns the address. Enable confirmation and test code delivery before opening registration.

Set both `RESEND_API_KEY` and `DRAPE_OWNER_EMAIL` on the server to notify the owner when a registration through Drape reaches Pending. Use a verified sender with `DRAPE_NOTIFY_FROM` if needed. Never put these values in the source or use production recipients in a preview. Alerts contain the applicant’s email. Approval still happens in Admin. If delivery fails, the request remains in Pending. Check for `drape.owner_notice_unavailable` and inspect the provider's delivery logs.

### Optional extra limits

Run **supabase/guard-key.sql** as project owner after setup.sql. Copy the single value directly into the matching server environment as DRAPE_GUARD_KEY. Redeploy and open **Admin → Usage** to verify the failure totals are available. Do not expose the key to the browser or logs. The server uses it to derive temporary per-address identifiers. Only its digest is stored in the configuration table. Rerunning the script replaces the key immediately. Coordinate rotation with deployment and retest all account flows. A stale or malformed key blocks login, registration, recovery and email code requests until corrected. An empty key disables these extra checks and failure totals. Provider limits still apply.

- Each address has independent 15-minute windows for sending email (4 shared across signup, resend and recovery), signing in (12) and verifying email codes (10). These are Drape route limits. Keep host and provider protections enabled. Provider limits also govern authenticator attempts.
- Counters cover reported Drape authentication failures, including rejected authenticator codes. Throttled requests are counted separately. Malformed input rejected before authentication, traffic outside Drape and errors during outages may be absent. A dash means totals are unavailable. Gaps during key rotation or outages can cause undercounts.
- Staging test with synthetic data only. Verify the fifth mail request within one window is limited, a different address still works and the window resets. Use simulated delivery to avoid sending repeated mail.

## Reading Admin → Usage

- Count successful password sessions once each for approved members. Signing in twice can show two logins and one distinct person. Automatic refreshes, guest demos and the owner are excluded from member totals. An approved test account counts like a member, so keep test accounts in staging.
- Active means a deliberate look edit, clothing addition, save, plan or wear log. Weekly and monthly totals deduplicate members across 7 and 30 Jakarta calendar dates, including today. The active member total excludes people who only signed in. Weekly outfit users must save, plan or log wear with at least one personal garment. Sample-only saves do count toward feature use.
- The report starts with this upgrade. It cannot reconstruct earlier sessions. An approved member can report their own actions, and interrupted connections can miss events. Use these numbers for adoption trends. Keep audit and billing records separate.
- The private schema stores daily flags, account IDs, counts and session digests. The owner dashboard receives totals only. Older usage and login records outside the last 30 dates are removed on the next activity, guard operation or report. Temporary address counters are cleaned at the same time after their 15-minute window. In an idle installation the project administrator can run `select drape_private.prune_usage();` for immediate cleanup of expired rows. Admin decisions, host logs and backups have separate retention.
- Test with three approved staging accounts. A saves two looks containing personal clothing and plans one. B signs in twice without editing. C edits a sample outfit in the signed-in wardrobe. A guest uses the demo. Expect two active members, one weekly outfit user and two logins for B. Compare daily and weekly totals after crossing midnight in Jakarta.

## Image handling in 4.3

Drape decodes garment uploads and remote imports on the server. Each must be a still image of at most 20 million pixels with no dimension above 8,192 pixels. Private garment files use WebP. The app allows 60 upload reservations per minute per active account, separate from the 20 remote imports. A soft limit of 1,000 stored objects per account includes interrupted uploads. A simultaneous batch could cross the soft limit. Inspect unused files and verify a backup before removal. The limit does not delete existing files. Test damaged, oversized and animated files alongside a real small upload. These route checks complement bucket policies. Direct storage operations require their own policy and quota review.

## Sample demo release checks

- [ ] With DRAPE_DEMO_ACCESS unset, confirm that signed-out visitors see **Try dressing room** and **Try planner** at /. Verify /demo and /demo?view=planner. Sign in, then use **Menu → Start page & demo** to check those links again.
- [ ] In the women’s section, select the silk blouse, wide-leg jeans, slingback heels and crescent bag. Try untucked, front tuck and tucked. Turn to the side, back and near front in both views. Check the waistband, fabric tone, handbag and heel.
- [ ] Save a look, add it to the calendar, remove it and undo. Pack a trip. Reset, then reload. Verify that sample edits have cleared and that the personal wardrobe and calendar remain unchanged.
- [ ] To restrict the demo, set DRAPE_DEMO_ACCESS to owner and redeploy. Check that a guest and an ordinary member receive a 404 on both demo routes and the owner still has access. Restore the desired setting after testing.

## Account release checks

- [ ] On an approved test account, open **Settings → Profile**. Save a name, avatar and clothing preference. Open **Account & sync → Profile photo & security** to set a photo. Check those choices on another device. Verify removal of the photo, conflict handling, and isolation from a second member.
- [ ] Use **Change password** to test the configured recovery email template and sign in again. Check sign-out here and other-device sign-out separately. Other devices can retain access until their existing access tokens expire.

## Before sending the link

- [ ] Record the repository commit, Vercel deployment and database project. Lock down provider accounts with multifactor authentication. Use dedicated staging data and a verified external mail sender.
- [ ] Check that a visitor sees the landing page, can request a code and cannot see any admin records. Verify a real new address and a real password reset. Never ask for another person's code or password.
- [ ] Sign in on two browser profiles. Verify that a pending account sees only the status screen and cannot use the wardrobe. Check approval, rejection, suspension and restoration on fabricated test accounts.
- [ ] Save a distinct garment, image, look and calendar day in each approved account. Reload both and check that neither sees the other’s data. Test a stale edit from a second device, then refresh before retrying.
- [ ] Open More to find saved outfits, calendar, packing and shopping. Confirm repeated wear stays possible. Test an individual calendar removal, bulk removal, undo and a trip with two outfits per day.
- [ ] Test on a phone. Open the initial in the header to install or see home-screen instructions. Verify sign-in from that shortcut and sign-out on a shared device.
- [ ] In staging only, check that closed stops new Drape requests, review creates a pending request and open admits a new verified user. Test that old denials and suspensions stay blocked. Set production back to Approval required before the pilot.
- [ ] Confirm the privacy page, operator contact, participant permissions, retention schedule, location of backups, deletion process and applicable obligations. Test a restore using synthetic data. Avoid logging images, measurements, passwords, tokens or full import URLs.

## When something fails

| Symptom | What to check |
| --- | --- |
| Sign-in unavailable | Server environment values, project URL, Data API grants, database setup and fresh deployment. |
| Registration paused | Confirm the owner was set in SQL, mode allows intake and the Auth provider allows sign-ups. |
| An outside email gets no code | Confirm custom SMTP, domain verification, numeric code templates, spam folder and Auth delivery limits. Wait before resending. An existing member should try signing in or recovery. |
| Nothing appears in Pending | Verify the tester actually confirmed their email, refresh the list and clear search. Check the confirmation trigger and that both devices use the same project. |
| No Admin link | Confirm the account matches the owner UID. Do not solve this by making the first signup an administrator or exposing a secret key. |
| A save conflicts | Refresh the affected tab and reapply the intended edit. Check both devices before deleting anything. |
| Vercel asks testers to sign in first | Confirm the link uses the production domain and review its audience protection. Keep previews limited to the development team. |

## Recovery and deletion

Keep a restorable database backup plus a separate encrypted copy of Storage files and their owner paths. Rehearse recovery in an isolated project. Confirm records, images and access roles before changing the production URL.

For a removal request, verify the requester, suspend access, then remove their Storage objects through Storage management and delete the correct Auth user. Foreign keys cascade to wardrobe, membership, import, photo reservation and account-linked activity records. Historical decision references become null. Confirm removal and document how backup retention applies. Handle the owner separately. The owner record prevents accidental owner deletion.

If a release fails, stop intake and pause writes. Use a known compatible prior deployment and schema. A Vercel rollback does not revert SQL. Prevent use of older account routes against potentially incompatible rules. Reconcile successful changes before any restoration. For suspected exposure, restrict access immediately, preserve minimal evidence, identify affected users, seek qualified privacy advice and verify the repair before reopening.

## Styling and photo tools
### Finish an outfit

Open **Dressing Room**, tap **Clear** if a look is already on the avatar, then choose one or more pieces. Try the olive camp shirt on its own. Choose an occasion or leave **All occasions** selected.

- **Complete look** keeps what's on the avatar and fills in a ranked outfit from the selected wardrobe, using your preferences. Your original pieces get a blue border. Start with several pieces, including accessories, if you want to keep them together.
- **Try another** keeps those same pieces and varies the suggestions. Adding or removing something by hand starts a new selection. You can also change the occasion.
- **Shuffle** starts over and picks a different high-scoring outfit. Some individual pieces may repeat. **Undo** brings back the previous combination and its original selections.
- When a strong match isn't available, the current look stays in place. Try another occasion or include samples. Paused items are excluded from suggestions. **Save look** stores the outfit as usual.

### Add an item from a photo

In **Add item** choose **Single item** for a garment by itself or **Worn photo** for a piece on a person. Choose a file or select **Paste image link** and paste a direct public HTTPS image address. On a product page, use **Copy image address** on the photo. The link may contain a query string or have no file extension.

- Link imports accept JPEG, PNG, WebP and AVIF up to 4 MB. Drape's authenticated server fetches the image and sends it to your browser. Use only links you're comfortable sharing with the server. Sites requiring a login or blocking downloads, private addresses and IPv6-only hosts won't work. Upload a local file instead, up to 30 MB. Browser image decoding support is required.
- In **Worn photo**, draw green **Keep** marks on the fabric and red **Remove** marks on skin, hair, background, and other garments. Draw across several areas of a patterned item. A clear front view with the arms away from the torso works best.
- For similar colors, trace the edge with **Outline**, then tap **Finish outline**. Refine the result using **Brush → Erase** or **Restore**. Zoom in and use **Move** to pan. Turn Move off to draw. Hold the original button to compare. Select and Outline can replace previous edits. **Undo** restores the previous mask.
- Check the entire image with **Review cutout**. Choose **Use cutout**, verify the garment type, color and size, then save. The **SVG** tab previews the vector tracing. Only the approved cutout is saved for a worn photo. The editor cannot fill in cloth hidden by hands, bags or other clothing.

### Rotate the avatar

Drag horizontally on the avatar, use the curved arrows for 45° steps, or tap **360°** to jump to the side. Tap **Back** for the rear and **Front** to reset. Try the same outfit in both **Illustrated** and **Item photos**.

Side and back views estimate the shape using the avatar's proportions, automatic fit, garment color and styling. Hidden details such as a back print cannot be inferred. **Adjust** and **My photo** use the front view. The rotation control is for the avatar. The preview is a styling aid. Check actual measurements for fit.

