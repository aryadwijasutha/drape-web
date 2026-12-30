# Drape Web 4.4 · Checkpoint 90

This archive updates the standalone Next.js and Supabase app. Your existing Vercel deployment stays in place until you deploy this source. The archive contains no customer data, credentials, or hosted-site login.

## Upgrading this repository

The source on `main` at `ca31372` is Web 4.2. If your Supabase project still uses that schema, complete the [4.2 upgrade](README.md#updating-from-web-40-through-42) before promoting this branch. Back up the database and Storage, enable authenticator enrollment and verification, run `supabase/setup.sql` followed by `supabase/verify.sql` and check the results. Skip `owner.sql` on an existing installation. Enroll the owner in the updated admin dashboard after rollout.

The beta’s signed-in home page, automatic confirmation and optional Resend owner alerts are supported. Keep the existing `RESEND_API_KEY` and `DRAPE_OWNER_EMAIL` values on the server. A code is shown only when Supabase requires confirmation. An automatically confirmed signup does not prove inbox access. Keep review enabled and check the applicant’s identity. Confirm email delivery before enabling open registration.

## Upload checklist

1. Record the current deployment and keep a source backup. Use the existing Vercel project and Supabase project for the production update. Keep production secrets out of previews.
2. Check your current version. If Web 4.3 is already configured and working, keep its database, private bucket, email templates, authenticator and environment variables. There is no new SQL migration. For 4.0–4.2 use the upgrade instructions in [README.md](README.md) first. For other versions or a new project, follow the corresponding setup there.
3. Extract the ZIP into an empty directory. Upload the **contents** to the project root containing `package.json` and `vercel.json` using your normal deployment workflow. Keep the hidden files, lockfile, tests, scripts, public assets and Supabase folder. Exclude local secrets, `node_modules` and `.next`. When updating a Git repository, replace its old application files instead of layering them over this version. Preserve the Git history and unrelated project configuration.
4. Use Node.js 24.x, the Next.js preset, `npm ci` for installation and `npm run check` for the build. Leave the output directory on the Next.js default. The included Vercel configuration defines the commands.
5. Production should retain `SUPABASE_URL` and `SUPABASE_PUBLISHABLE_KEY`. Keep any configured `DRAPE_SUPPORT_EMAIL`, `DRAPE_GUARD_KEY` and `DRAPE_DEMO_ACCESS`. No service-role key is needed. To limit the sample demo to the verified owner, set `DRAPE_DEMO_ACCESS=owner`. The existing default when unset is a public sample demo. Personal wardrobes always require approved accounts.
6. Deploy a preview with a staging Supabase project first. On the production update, keep the same domain and confirm the expected registration mode. Uploading this archive does not change membership approvals or invite anyone.

## What to check

- Open **Dressing Room** on desktop and mobile. There should be one **Add item** button in the header. Try its photo, link and bulk options. Use the grid controls to resize thumbnails.
- Open **Settings → Profile** using your initials. Choose an avatar and independently choose **Men**, **Women** or **Both**. Save and refresh. A garment tag applies only to that item. Open **Edit appearance** for face and hair controls.
- Open **Settings → Account & sync → Profile photo & security**. Check your existing account picture and password controls.
- Open **Admin dashboard**, verify your authenticator, and select **Changelog**. Confirm #90 appears. Changelog review progress is specific to this Supabase owner. Earlier checkpoint version numbers refer to development builds.
- Check one existing garment, one new garment with front and back photos, a saved look, a planned day and a second account. Use a disposable piece to test Trash and Restore. Check a signed-out visitor cannot read personal photos or the admin log.
- Try the sample wardrobe and planner according to the demo setting. The demo resets on refresh and never writes to a personal account.

## Limits and recovery

The client checks combined front and back size. If a pair is too large, save the front first, then attach the back with **Edit item**. Photo recognition and fit are estimates. Device speed and email delivery depend on your deployment and device.

If a preview fails, leave the current production deployment in place. If you need to revert a live update, use the saved Vercel deployment and keep the database and Storage intact. Avoid wardrobe edits from older builds during recovery. Older versions do not understand Trash, back photos or newer fit options. Prefer a forward fix when people have already saved new data.

The longer local checks run with `npm test`. The default build runs TypeScript, focused release tests and the optimized Next.js build. See [OPERATIONS.md](OPERATIONS.md) for owner recovery, email delivery and privacy checks.
