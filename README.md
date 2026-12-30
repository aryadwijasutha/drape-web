# Drape Web 4.4 · Checkpoint 90

A standalone Next.js application for Vercel with Supabase Auth, PostgreSQL and private Storage. Drape uses its own email accounts. No ChatGPT sign-in, subscription, model API or service-role key is needed.

**Recommended rollout**  Start with Approval required. Verify one outside account and two separate wardrobes before sharing the sign-up link with a small group. The owner can change registration from the dashboard without editing the code.

## Updating an existing Vercel project

Use the [checkpoint 90 release guide](RELEASE-90.md) for the upload and rollback checklist. This is a complete source package. Keep the same Vercel project, Supabase database, private bucket, owner and environment variables.

**Already on Web 4.3 with its verified database setup?** No SQL changes are needed. Skip the database upgrade below. Upload the extracted source from the directory containing `package.json`. Test in a preview with separate staging credentials before promoting.

### Updating from Web 4.0 through 4.2

**Web 4.0 through 4.2 require a database update.** Web 4.3 adds an authenticator check for the owner, an aggregate Usage dashboard, support references for sign-in errors and server-side image checks. This ZIP contains the complete project. It includes no live credentials, mail configuration or customer records.

1. Save your current code and deployment ID. Back up both PostgreSQL and the private files in Storage. Rehearse these steps on a separate staging project with test accounts. Keep production credentials out of previews.
2. Extract this ZIP into a clean folder. Use Node.js 24. Run `npm ci`, then `npm run check`. For a quick sample test run `npm run dev` and open [the landing page](http://localhost:3000/). For signed-in testing, set .env.local using .env.example and a staging project.
3. Enable authenticator app enrollment and verification (TOTP) in Supabase Auth. Have the verified owner, authenticator and a recovery plan ready. Test delivery to an outside address using a verified SMTP sender and both numeric email templates. See **Set up email** below.
4. In the target Supabase SQL Editor, run **supabase/setup.sql** and then **supabase/verify.sql**. In an existing 4.x project skip owner.sql. Expect all boolean checks to be true, the existing registration mode and no unexpected policies. Investigate any discrepancy before proceeding. The updated database requires a verified second factor for admin access, so coordinate this step with the application release.
5. Optionally run **supabase/guard-key.sql** once in that project and place the returned secret in the server environment as `DRAPE_GUARD_KEY`. Leaving it blank disables the extra limits and failure totals. A mismatched value blocks account requests. See [OPERATIONS.md](OPERATIONS.md) for rotation and recovery.
6. Copy the extracted source into the Git repository root containing package.json and vercel.json. Preserve .git and your local secrets. Keep .env.local out of Git. Use the deployment settings below. For private sample testing set `DRAPE_DEMO_ACCESS=owner`. Redeploy after environment changes.
7. Sign in as the owner, open **Admin**, set up the authenticator and verify it. Sign out and test again. Check **Access**, **Usage** and **Changelog**. Test an approved account’s existing photos, saved looks, new upload, planner and password recovery. Follow the checks in [OPERATIONS.md](OPERATIONS.md) before repeating the upgrade in production. Keep invitations paused until these checks pass.

### Sample access

A signed-in visit to / opens your wardrobe. Choose **Menu → Start page & demo** to revisit the landing page at /?home=1. Select **My wardrobe** to return. A home-screen installation uses /wardrobe as its launch address.

- Leave `DRAPE_DEMO_ACCESS` unset or set it to `public` to show **Try dressing room** and **Try planner** to everyone who can reach your standalone site. If the buttons are missing, check .env.local and the Vercel environment for a previous owner override. Restart locally or redeploy after a change.
- Set it to `owner` for private demo testing. Signed-out visitors and ordinary members will see the regular landing page. Their direct demo requests will return 404. Unknown nonempty values also restrict the demo to the owner.
- The sample pages use temporary sample data and accept no personal uploads. Refresh, reset or leave to clear the demo. Registration, membership, admin access and host-level deployment protection remain separate.

### Account management

Tap your initials or photo, or open **Menu → Settings**. Choose **Profile** to set a name, select an avatar and choose which collections to show. These options are independent. Existing Men or Women preferences carry forward until you change them here.

- Use **Body & sizes** for measurements. Open **Edit appearance** to customize the avatar. Use **Wardrobe** to enable laundry if you want it.
- Choose **Account & sync → Profile photo & security** or visit /account. Profile photos are cropped to a small JPEG. Try-on photos remain local to the tab. The photo avatar is a separate feature.
- View your login email and role. Both are read-only. **Change password** sends a code to the account email using the existing Supabase recovery template. Enter the code and confirm your new password.
- **Sign out other devices** keeps this session active. Other devices may remain connected until their current access expires. **Sign out here** ends this session.

## What people see

| Address | Purpose |
| --- | --- |
| / | Landing page with sample outfits, walkthrough and FAQ. Returning members go straight to their wardrobe. Use /?home=1 to view this page while signed in. |
| /demo | Sample dressing room. Available to guests by default. |
| /demo?view=planner | Sample calendar with three outfits. The same access rules apply. |
| /register | Email and password, with a code when Supabase requests confirmation. The member waits for approval in review mode. |
| /login | Sign-in, verification for returning users and password recovery by code. |
| /wardrobe | Overview and first-use guide, or an account status screen. |
| /account | Approved members and the owner can manage their profile, password and sessions. |
| /admin | Owner access management with a second factor for approvals, policy and history. |
| /admin/usage | Owner-only sign-ins, active members, outfit and feature use by Jakarta date. |
| /admin/changelog | Owner-only release history, review progress and beta results after authenticator verification. |
| /help | Searchable wardrobe and fitting guides. |
| /privacy | Beta data and support information. Confirm the wording and add your support address before invitations. |

## One-time setup

### 1. Prepare the project

- Unzip this package. Use the folder containing package.json as the repository root. Push its **contents** to a private GitHub repository. Keep the lockfile, Vercel configuration, hidden files, public assets and supabase folder. Keep credentials and local environment files out of Git.
- Deploy the Next.js app to Vercel. GitHub Pages cannot run the API routes. Use Node.js 24.x. Vercel installs with npm ci and runs npm run check to block releases with failing tests. Use a separate Supabase project and protected preview for staging.
- Use a dedicated Supabase project. If moving from Web 3.0 or 3.1, read **Upgrading** below before changing your live project.

### 2. Create the owner and install the database

1. In Supabase Auth, enable email and password, enable Confirm email and keep new sign-ups off until setup is complete. Keep anonymous sign-ins and any unused providers off. Enable TOTP enrollment and verification for the owner.
2. In Authentication → Users create the owner's email account with a strong password, and confirm it. Copy the user UID from the dashboard.
3. In the SQL Editor run **supabase/setup.sql** as the project owner. It creates the access rules, a private photo bucket and the wardrobe table. With no owner configured the app stays closed. Keep the drape_private schema out of Data API exposed schemas.
4. Open **supabase/owner.sql**, substitute the owner's UID inside the single quotes in the SQL Editor, then run it. This is the only manual owner assignment. There is no first-signup shortcut. The initial mode becomes review.
5. Run each query in **supabase/verify.sql**. Expect true for each check, registration set to review and a second result with no extra policies in a dedicated project. If a policy appears, review it before sharing. Check the Data API exposes public and that the private bucket remains private.
6. Optionally run **supabase/guard-key.sql** once and store the returned key securely for step 4.

### 3. Set up email

- Set the Supabase Auth Site URL to the final HTTPS production origin. Allow only trusted redirect destinations. Configure custom SMTP with a verified sender domain before sending to testers outside the project team. The built-in sender is restricted. Configure email volumes and rate limits for your pilot.
- In Auth email templates paste **supabase/confirmation-email.html** into Confirm signup and **supabase/recovery-email.html** into Reset password. Both use the one-time code variable. This app expects a numeric code on its own page. A link-only template will confuse testers.
- Enable **Confirm email** for public registration. The existing private beta can also receive an immediate session from Supabase. This skips the code screen and keeps review-mode users pending. Automatic confirmation does not prove the applicant owns the email address. Check their identity independently before approval. Drape never changes your Supabase confirmation setting.
- Keep SMTP secrets in Supabase. Drape sends verification and password recovery through Supabase. Approval and decline messages appear in Drape. No separate decision emails are sent.

### 4. Deploy on Vercel

Import the GitHub repository or select the existing project, confirm the production branch, and set the following environment variables on the deployment. Use separate values for preview and production. Redeploy after changing them.

| Name | Value |
| --- | --- |
| SUPABASE_URL | HTTPS project URL ending in .supabase.co |
| SUPABASE_PUBLISHABLE_KEY | Public project key beginning with sb_publishable_ |
| DRAPE_SUPPORT_EMAIL | Monitored, public support email for the privacy page |
| DRAPE_GUARD_KEY | Optional server secret for extra sign-in and email limits and aggregate authentication failures. Use a separate key per project. |
| RESEND_API_KEY | Optional server key for owner notifications. Leave empty to disable. |
| DRAPE_OWNER_EMAIL | Fixed recipient for pending signup alerts. This does not grant the owner role. |
| DRAPE_NOTIFY_FROM | Optional verified sender. If unset the existing beta uses Drape <onboarding@resend.dev>. |
| DRAPE_DEMO_ACCESS | Optional. Unset or public for guest samples, owner to restrict them. |

The two Supabase values are required. No admin key is used. Owner identity and registration mode live in PostgreSQL. Environment flags from Web 3 have no effect in Web 4. Configure Vercel audience protection so the intended testers can actually reach your production domain. Keep staging and old deployments private.

### 5. Invite your first tester

1. Open /login in the deployed app. Sign in with the verified owner account. Finish or skip the tutorial. Select your initials, then **Admin dashboard**. Choose **Set up authenticator**. Scan the QR code in your authenticator app and enter its six-digit code. Keep a secure backup. With an existing authenticator enter its current code. Check that registration says **Approval required**.
2. Turn on **Allow new users to sign up** in Supabase Auth once email confirmation and delivery are ready. Keep it enabled while using review or open mode.
3. From the production domain select **Copy sign-up link**. It copies this deployment’s /register URL, with no secret or access token. Anyone with that URL can submit a request while registration is accepting new users. Review mode gives you the final decision.
4. Have a tester use a different browser profile and an outside email. They enter their email and password, enter a code if asked, then see a waiting page. No clothes can be loaded at this stage.
5. Open **Admin → Pending → Refresh**. Check the exact address, select **Approve** or **Decline** and confirm. The visible waiting page checks again every 45 seconds. The tester can also press **Check status** or sign in later. Approved members see their own onboarding and wardrobe.
6. Repeat with a second test user and run the acceptance list in OPERATIONS.md before admitting the rest of the group.

## How registration works

| Mode | New accounts confirmed by Supabase | Existing accounts |
| --- | --- | --- |
| Approval required | Join the pending queue | Keep their current status |
| Open | Get access automatically | Pending, declined and suspended accounts stay that way |
| Closed | Drape stops taking new requests | Approved members keep working. Owner can still review requests. |

**Closed** affects intake in Drape. For a full stop to provider account creation, disable new sign-ups in Supabase too. If a confirmation arrives while closed, that account cannot open a wardrobe. A later sign-in after reopening can submit the request. Re-enable provider sign-ups when reopening. No redeploy is required to change the Drape mode.

Search members by email. Declined accounts can later be approved. Suspend an approved account to block new wardrobe reads, writes, photo access and imports. Restore returns its existing wardrobe. The decision history displays the last eight changes. The owner cannot use this screen to read a member's wardrobe or make another admin.

## Upgrading

- **Web 4.3**  Use the application update only. Preserve all Supabase settings and the existing owner.
- **Web 4.0 through 4.2**  Follow the update steps at the top. Skip one-time setup and keep your current database.
- **Web 3.0 or 3.1 with Supabase**  Back up the database and the actual photo files separately. Test first on a copy. Verify the configured owner’s UID in the same project. Pause new registrations and writes during cutover. Run setup.sql, owner.sql and verify.sql, then deploy Web 4 against that project. Old personal records and photo IDs stay in place. Previously confirmed non-owner accounts start pending and must be reviewed. Confirm access before enabling new sign-ups. Remove DRAPE_OWNER_ID and DRAPE_ALLOW_SIGNUP from the new deployment configuration after verification.
- **ChatGPT-hosted Drape**  This package includes the newer calendar, trip, styling, bulk upload and photo avatar code. It does not copy identities, wardrobe records or photos from the hosted site. Start with a new wardrobe for testing. Keep the old site until any export, owner mapping, image transfer and restoration have been independently checked.
- **Future Web 4 releases**  Keep the same project and owner. Run migrations only when the release calls for them. Reapplying setup.sql preserves accounts and mode. Repeating owner.sql with the same UID is a no-op.

## Local development

Use Node.js 24. To test with samples only, run `npm ci` and `npm run dev` in the extracted folder. Open [the local demo](http://localhost:3000/demo). No Supabase credentials are required for local development with samples. Leave DRAPE_DEMO_ACCESS unset for this test.

To test actual sign-in, use a separate Supabase test project. From a fresh folder, run these commands in PowerShell.

```powershell
npm ci
Copy-Item .env.example .env.local
```

Fill in the test project values in .env.local. Next run npm run dev and open [localhost](http://localhost:3000). Without a configured account service the landing page remains visible but registration is unavailable. Use npm run check for TypeScript, automated tests and a production build. Tests use simulated service responses and isolated PostgreSQL. See [OPERATIONS.md](OPERATIONS.md) for technical details, launch checks and recovery.

## Verification

- `npm test` runs TypeScript and the full suite, including the longer rendering cases.
- `npm run check` runs TypeScript, the deployment test set and the production Next.js build. Vercel uses this command.
- Database policy tests use an isolated PostgreSQL simulation. Authentication tests use simulated accounts. Email delivery, project-specific settings and real device performance need staging checks.

## Reference documentation

[GitHub and Vercel](https://vercel.com/docs/git/vercel-for-github) · [Hosting Next.js](https://vercel.com/docs/frameworks/full-stack/nextjs) · [Deployment protection](https://vercel.com/docs/deployment-protection) · [Authenticator apps](https://supabase.com/docs/guides/auth/auth-mfa/totp) · [Auth settings](https://supabase.com/docs/guides/auth/general-configuration) · [SMTP](https://supabase.com/docs/guides/auth/auth-smtp) · [Email codes](https://supabase.com/docs/guides/auth/auth-email-templates) · [Auth rate limits](https://supabase.com/docs/guides/auth/rate-limits) · [Database policies](https://supabase.com/docs/guides/database/postgres/row-level-security) · [Storage policies](https://supabase.com/docs/guides/storage/security/access-control) · [Backups](https://supabase.com/docs/guides/platform/backups)
