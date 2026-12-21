# Drape Web 4.2 • Approval beta

A standalone Next.js application for Vercel with Supabase Auth, PostgreSQL and private Storage. Drape uses its own email accounts. No ChatGPT sign-in, subscription, model API or service-role key is needed.

**Recommended rollout**  Start with Approval required. Verify one outside account and two separate wardrobes before sharing the sign-up link with a small group. The owner can change registration from the dashboard without editing the code.

## Updating an existing host

**Upgrading from 4.0 or 4.1**  Keep the existing Supabase project, database, storage, email templates and keys. No SQL changes are required. The sample demo now opens by default on standalone builds. To keep it restricted, set `DRAPE_DEMO_ACCESS=owner` before deploying.

1. Save your current changes in Git. If package.json shows a version starting with 3, follow **Upgrading** below first.
2. Extract this ZIP to a new folder. Copy the contents into your existing repository at the level containing package.json and vercel.json. Include app/account, app/demo, lib and tests. Keep your .git directory and local secrets. Never commit .env.local.
3. With Node.js 24, run `npm ci` and `npm run dev`. Open [the landing page](http://localhost:3000/) and try both sample buttons. Stop the development server with Ctrl+C. Run `npm run check` to run all checks and create a production build.
4. Push to the branch connected to Vercel or deploy to your existing linked project. After deployment, test the landing page while signed out. Sign in with an approved account, open your profile and verify that your existing clothes, calendar and saved outfits still load.

### Sample access

The home page at / now stays open for returning users. Select **My wardrobe** to return to your account. From the account menu choose **Drape home** to revisit the demo. A home-screen installation uses /wardrobe as its launch address.

- Leave `DRAPE_DEMO_ACCESS` unset or set it to `public` to show **Try dressing room** and **Try planner** to everyone who can reach your standalone site. If the buttons are missing, check .env.local and the Vercel environment for a previous owner override. Restart locally or redeploy after a change.
- Set it to `owner` for private demo testing. Signed-out visitors and ordinary members will see the regular landing page. Their direct demo requests will return 404. Unknown nonempty values also restrict the demo to the owner.
- The sample pages use temporary sample data and accept no personal uploads. Refresh, reset or leave to clear the demo. Registration, membership, admin access and host-level deployment protection remain separate.

### Account management

Open your wardrobe and select your initials or photo → **Profile & settings**. You can also visit /account directly when signed in.

- Set a display name, add a photo or remove it. The browser crops a small square JPEG. Only this copy syncs in the private wardrobe document. Dressing room avatars are managed separately.
- Choose **Last used** for a device-specific starting section, or choose **Men** or **Women** for all devices. Select **Save changes**. A second tab with unsaved changes will show a conflict if it receives a different profile.
- View your verified login email and role. Both are read-only. **Change password** sends a code to the verified email using the existing Supabase recovery template. Enter the code and confirm your new password.
- **Sign out other devices** keeps this session active. Other devices may remain connected until their current access expires. **Sign out here** ends this session.

## What people see

| Address | Purpose |
| --- | --- |
| / | Landing page with sample outfits, walkthrough and FAQ. Includes a direct wardrobe link for returning sessions. |
| /demo | Sample dressing room. Available to guests by default. |
| /demo?view=planner | Sample calendar with three outfits. The same access rules apply. |
| /register | Email, password and verification code. The member waits for approval in review mode. |
| /login | Sign-in, verification for returning users and password recovery by code. |
| /wardrobe | Overview and first-use guide, or an account status screen. |
| /account | Approved members and the owner can manage their profile, password and sessions. |
| /admin | Owner dashboard for approvals, search, registration policy and recent changes. |
| /privacy | Beta data and support information. Confirm the wording and add your support address before invitations. |

## One-time setup

### 1. Prepare the project

- Unzip this package. Use the folder containing package.json as the repository root. Push its **contents** to a private GitHub repository. Keep the lockfile, Vercel configuration, hidden files, public assets and supabase folder. Keep credentials and local environment files out of Git.
- Deploy the Next.js app to Vercel. GitHub Pages cannot run the API routes. Use Node.js 24.x. Vercel installs with npm ci and runs npm run check to block releases with failing tests. Use a separate Supabase project and protected preview for staging.
- Use a dedicated Supabase project. If moving from Web 3.0 or 3.1, read **Upgrading** below before changing your live project.

### 2. Create the owner and install the database

1. In Supabase Auth, enable email and password, enable Confirm email and keep new sign-ups off until setup is complete. Keep anonymous sign-ins and any unused providers off.
2. In Authentication → Users create the owner's email account with a strong password, and confirm it. Copy the user UID from the dashboard.
3. In the SQL Editor run **supabase/setup.sql** as the project owner. It creates the access rules, a private photo bucket and the wardrobe table. With no owner configured the app stays closed. Keep the drape_private schema out of Data API exposed schemas.
4. Open **supabase/owner.sql**, substitute the owner's UID inside the single quotes in the SQL Editor, then run it. This is the only manual owner assignment. There is no first-signup shortcut. The initial mode becomes review.
5. Run each query in **supabase/verify.sql**. Expect true for each check, registration set to review and a second result with no extra policies in a dedicated project. If a policy appears, review it before sharing. Check the Data API exposes public and that the private bucket remains private.

### 3. Set up email

- Set the Supabase Auth Site URL to the final HTTPS production origin. Allow only trusted redirect destinations. Configure custom SMTP with a verified sender domain before sending to testers outside the project team. The built-in sender is restricted. Configure email volumes and rate limits for your pilot.
- In Auth email templates paste **supabase/confirmation-email.html** into Confirm signup and **supabase/recovery-email.html** into Reset password. Both use the one-time code variable. This app expects a numeric code on its own page. A link-only template will confuse testers.
- Leave Confirm email enabled. If it is disabled, Supabase may treat an address as verified without proof. The Drape UI warns on unexpected immediate signup sessions. That warning cannot secure a misconfigured Auth provider.
- Keep SMTP secrets in Supabase. Drape sends verification and password recovery through Supabase. Approval and decline messages appear in Drape. No separate decision emails are sent.

### 4. Deploy on Vercel

Import the GitHub repository or select the existing project, confirm the production branch, and set the following environment variables on the deployment. Use separate values for preview and production. Redeploy after changing them.

| Name | Value |
| --- | --- |
| SUPABASE_URL | HTTPS project URL ending in .supabase.co |
| SUPABASE_PUBLISHABLE_KEY | Public project key beginning with sb_publishable_ |
| DRAPE_SUPPORT_EMAIL | Monitored, public support email for the privacy page |
| DRAPE_DEMO_ACCESS | Optional. Unset or public for guest samples, owner to restrict them. |

The two Supabase values are required. No admin key is used. Owner identity and registration mode live in PostgreSQL. Environment flags from Web 3 have no effect in Web 4. Configure Vercel audience protection so the intended testers can actually reach your production domain. Keep staging and old deployments private.

### 5. Invite your first tester

1. Open /login in the deployed app. Sign in with the verified owner account. Finish or skip the tutorial. Open **More → Admin** or your initials → **Admin**. Check that registration says **Approval required**.
2. Turn on **Allow new users to sign up** in Supabase Auth once email confirmation and delivery are ready. Keep it enabled while using review or open mode.
3. From the production domain select **Copy sign-up link**. It copies this deployment’s /register URL, with no secret or access token. Anyone with that URL can submit a request while registration is accepting new users. Review mode gives you the final decision.
4. Have a tester use a different browser profile and an outside email. They enter their email and password, enter the code from their inbox, then see a waiting page. No clothes can be loaded at this stage.
5. Open **Admin → Pending → Refresh**. Check the exact address, select **Approve** or **Decline** and confirm. The visible waiting page checks again every 45 seconds. The tester can also press **Check status** or sign in later. Approved members see their own onboarding and wardrobe.
6. Repeat with a second test user and run the acceptance list in OPERATIONS.md before admitting the rest of the group.

## How registration works

| Mode | New verified accounts | Existing accounts |
| --- | --- | --- |
| Approval required | Join the pending queue | Keep their current status |
| Open | Get access automatically | Pending, declined and suspended accounts stay that way |
| Closed | Drape stops taking new requests | Approved members keep working. Owner can still review requests. |

**Closed** affects intake in Drape. For a full stop to provider account creation, disable new sign-ups in Supabase too. If a confirmation arrives while closed, that account cannot open a wardrobe. A later sign-in after reopening can submit the request. Re-enable provider sign-ups when reopening. No redeploy is required to change the Drape mode.

Search members by email. Declined accounts can later be approved. Suspend an approved account to block new wardrobe reads, writes, photo access and imports. Restore returns its existing wardrobe. The decision history displays the last eight changes. The owner cannot use this screen to read a member's wardrobe or make another admin.

## Upgrading

- **Web 4.0 or 4.1**  Follow the update steps at the top. Skip one-time setup and keep your current database.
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

Fill in the test project values in .env.local. Next run npm run dev and open [localhost](http://localhost:3000). Without a configured account service the landing page remains visible but registration is unavailable. Use npm run check for TypeScript, 18 test files and a production build. Tests use simulated service responses and isolated PostgreSQL. See [OPERATIONS.md](OPERATIONS.md) for technical details, launch checks and recovery.

## Reference documentation

[GitHub and Vercel](https://vercel.com/docs/git/vercel-for-github) · [Hosting Next.js](https://vercel.com/docs/frameworks/full-stack/nextjs) · [Deployment protection](https://vercel.com/docs/deployment-protection) · [Auth settings](https://supabase.com/docs/guides/auth/general-configuration) · [SMTP](https://supabase.com/docs/guides/auth/auth-smtp) · [Email codes](https://supabase.com/docs/guides/auth/auth-email-templates) · [Auth rate limits](https://supabase.com/docs/guides/auth/rate-limits) · [Database policies](https://supabase.com/docs/guides/database/postgres/row-level-security) · [Storage policies](https://supabase.com/docs/guides/storage/security/access-control) · [Backups](https://supabase.com/docs/guides/platform/backups)
