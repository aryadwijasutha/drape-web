# Drape beta operations

## What the software enforces

- Email confirmation in Supabase establishes identity. A dedicated owner record controls the administrator role. A verified-email database trigger assigns pending or approved according to the current registration policy. This applies even if the provider verifies an address outside the normal UI. A login can enroll a previously inactive account. Existing states are never promoted by changing the mode.
- The server checks the authenticated Supabase user and current membership on every protected request. Decisions use a version check so an older admin tab cannot silently overwrite a newer decision. Owner-only functions record changes in the same transaction. Owner enrollment requires SQL Editor privileges.
- Public database functions are narrow invoker wrappers around private functions with fixed search paths. Row-level policies require both active status and the caller’s UID for wardrobe records and file paths. A suspended member cannot regain access merely by retaining an old session. Existing screen contents or downloaded copies cannot be remotely erased.
- PostgreSQL holds one revisioned document per owner. A stale account or revision is rejected. The UI should refresh before reapplying changes. Bulk item capture saves incrementally. Calendar batches and trip saves commit as one document. Each document is limited by the app to 3 MB of JSON. This approach is suitable for a pilot. Measure payloads, writes and conflicts before larger usage.
- Garment uploads use a private WebP bucket with a 4 MB object limit. File storage and record commits are separate. Check for unreferenced files after interrupted saves. Public HTTPS photo imports use a validated server fetch with address, redirect, byte and time limits. Database counters allow 20 import attempts per account in a one-minute window across server instances.
- A fitting photo stays local to the tab. Saving an avatar from a photo stores a cropped face texture and geometry. Manual avatars remain available. The browser loads the optional portrait worker from public/portrait. Model and library attribution is in that folder. Review consent, deletion, rights and hosting regions before broader use.
- Registration, login and email delivery depend on provider rate limits. Before widening the audience, set abuse controls at the host and provider, monitor storage and egress, and test the email path under a representative registration burst. Hosting functions may share an outbound IP. Captcha integration, approval emails, automatic account erasure and per-member storage billing are outside this build.

## Sample demo release checks

- [ ] With DRAPE_DEMO_ACCESS unset, confirm that signed-out visitors see **Try dressing room** and **Try planner** at /. Verify /demo and /demo?view=planner. Sign in, then use **Drape home** in the account menu to check those links again.
- [ ] In the women’s section, select the silk blouse, wide-leg jeans, slingback heels and crescent bag. Try untucked, front tuck and tucked. Turn to the side, back and near front in both views. Check the waistband, fabric tone, handbag and heel.
- [ ] Save a look, add it to the calendar, remove it and undo. Pack a trip. Reset, then reload. Verify that sample edits have cleared and that the personal wardrobe and calendar remain unchanged.
- [ ] To restrict the demo, set DRAPE_DEMO_ACCESS to owner and redeploy. Check that a guest and an ordinary member receive a 404 on both demo routes and the owner still has access. Restore the desired setting after testing.

## Account release checks

- [ ] On an approved test account, open the account menu and choose **Profile & settings**. Save a name, photo and starting section. Check those choices on another device. Verify removal of the photo, conflict handling, and isolation from a second member.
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

For a removal request, verify the requester, suspend access, then remove their Storage objects through Storage management and delete the correct Auth user. Foreign keys cascade to wardrobe, membership and import records. Historical decision references become null. Confirm removal and document how backup retention applies. Handle the owner separately. The owner record prevents accidental owner deletion.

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

