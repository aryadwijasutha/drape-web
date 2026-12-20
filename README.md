# Drape Web 3.0

Host your own copy of Drape with a private GitHub repository, a Next.js app on Vercel and a Supabase project for login, wardrobe records and private garment photos. This build runs independently of ChatGPT. The first login opens a four-step guide.

**Start in private mode.** Only the confirmed Supabase account whose user ID matches `DRAPE_OWNER_ID` can open the wardrobe. Other visitors can reach the sign-in page if the deployment URL is public. To hide that page too, enable Vercel Deployment Protection for **All Deployments** on a plan that supports it. Standard Protection can leave the production domain reachable. A private GitHub repository controls access to your code.

## 1. Create your private account

1. Sign in at [Supabase](https://supabase.com/dashboard) and create a **new project**. Choose a region near you, such as Singapore if offered. Save the database password in a password manager. Drape never needs that password.
2. In **Authentication**, leave email/password login enabled. Under the sign-up settings, **disable Allow new users to sign up**. Keep anonymous sign-ins disabled.
3. In **Authentication → Users**, choose **Add user → Create new user**. Enter your own email and a strong, unique password. Enable **Auto Confirm User** only for your own verified address. Copy the new user's **UID**. This is the ID of your login, separate from the project ID.
4. Open **SQL Editor → New query**. Paste the entire contents of [supabase/setup.sql](supabase/setup.sql) and run it once. Verify the `drape_wardrobes` table exists with row-level security enabled and the `drape-photos` bucket is private. The script may be rerun on this Drape project. Avoid projects with unrelated storage policies.
5. From **Connect** or **Project Settings → API Keys**, copy the project URL and the **publishable** key beginning with `sb_publishable_`. Drape does not use a database connection string, legacy service role or secret key.
6. For **Forgot password?**, open **Authentication → Email Templates → Reset Password**. Replace the message body with [supabase/recovery-email.html](supabase/recovery-email.html). This sends a code the person types into Drape. The default link template will not provide the required code. Default Supabase email delivery is restricted to project team addresses. For other recipients set up [custom SMTP](https://supabase.com/docs/guides/auth/auth-smtp) before relying on password recovery or enabling sign-ups.

## 2. Put the source in a private GitHub repository

Extract the ZIP. The repository root should contain `package.json`, `app/`, `lib/`, `public/` and `supabase/`. Keep `package-lock.json` and the hidden `.gitignore` file. Do not upload the ZIP itself, an SQLite database, private photos, `node_modules` or `.env.local`.

**Windows without Git commands** — In [GitHub Desktop](https://desktop.github.com/), choose **File → New repository**. Create an empty repository named `drape-web`. Copy the extracted project contents into that folder, review Changes, commit to main and click **Publish repository**. Keep **Keep this code private** checked.

**Using Git instead** — Create an [empty private repository](https://github.com/new) without a README. Open a terminal in the extracted folder containing `package.json`. Replace YOUR-USERNAME in the remote URL.

```sh
git init -b main
git add .
git status
git commit -m "Set up Drape Web"
git remote add origin https://github.com/YOUR-USERNAME/drape-web.git
git push -u origin main
```

This app uses two server routes. GitHub Pages cannot run them. Connect the repository to Vercel for hosting.

## 3. Deploy on Vercel

1. In [Vercel → New Project](https://vercel.com/new), import the GitHub repository. Grant repository access only where needed.
2. Choose **Next.js**, Node.js **24.x**, and the root containing `package.json`. Leave the output directory at its default. The included `vercel.json` sets `npm ci` and `npm run build`.
3. In **Environment Variables**, add these values to **Production**. Use a separate Supabase project if you later enable untrusted preview deployments. Avoid exposing production data to preview builds.

| Variable | Value for your private test |
| --- | --- |
| `SUPABASE_URL` | Your project URL, such as `https://yourproject.supabase.co` |
| `SUPABASE_PUBLISHABLE_KEY` | The project's `sb_publishable_…` key |
| `DRAPE_OWNER_ID` | The UUID copied from Authentication → Users |
| `DRAPE_ALLOW_SIGNUP` | `false` |

4. Click **Deploy**. Copy your production URL. In **Supabase → Authentication → URL Configuration**, set **Site URL** to this exact HTTPS origin. Add your exact production URL as an allowed redirect URL if needed for confirmation email. Save the settings.
5. Open the production URL and sign in with the email and password you created. Use those same credentials on your phone. If you change an environment variable later, redeploy the app.

## 4. Your first login

- In the tutorial, choose **Try samples** to see ranked outfits or **Add an item** to upload a piece. You can skip any time. Finishing or skipping is saved on your account. To replay it, tap your initials → **Replay the tutorial**.
- A front-facing garment on a plain background gives the clearest cutout. Confirm its details and size. In **Mix & Match**, pick an occasion or lock a favorite item. In **Dressing Room**, edit your avatar measurements and try the outfit. A preview is an estimate of fit.
- To check sync, save an outfit on your laptop and open **Saved** on your phone. Drape reloads on return to the app. Tap your initials → **Refresh** to check immediately. Saved outfits, clothing photos, measurements, ratings, calendar and wishlist follow the account. In-progress comparisons, the packing checklist and your personal fitting photo stay in the tab.
- **iPhone** — Open the production URL in Safari, use Share → Add to Home Screen, enable Open as Web App when shown, and tap Add.
- **Android** — Open the production URL in Chrome, choose Install or Add to Home screen in the menu and confirm. You can also use the install control in the account menu.
- The home-screen app needs internet. You may have to sign in again when first opening it from the icon. **Sign out** ends the current device session.

This deployment starts with sample clothes and an empty personal wardrobe. The Windows app and the existing private Drape site use separate databases. No personal data is included in this source and neither database is imported automatically. Keep any existing data folder backed up.

## Troubleshooting

| Symptom | What to check |
| --- | --- |
| Connect your Supabase project | Check all four Vercel settings, especially URL, key prefix and UID. Redeploy after changes. |
| Access refused after entering your password | Verify the account email is confirmed and the UID matches `DRAPE_OWNER_ID`. Use your Drape password, separate from your Supabase dashboard password. |
| Wardrobe fails to load or photos will not save | Run the SQL in the correct project. Verify the Data API is enabled, the table is in `public` and the private bucket is named `drape-photos`. Keep row-level security enabled. |
| Recovery email missing or contains only a link | Install the code template above, check spam and delivery logs, and check SMTP restrictions. |
| Changes disappear on another device | Use the same deployment and email on both devices, wait for a successful save and tap Refresh. Save again if a simultaneous change caused a conflict. |
| Phone opens a provider login page | The deployment itself may be protected. Sign into the authorized Vercel account if required and then into Drape. |

## Development and testing

Install Node.js 24. In the repository root, run `npm ci`. Copy `.env.example` to `.env.local` and fill in your own values. On Windows PowerShell, use `Copy-Item .env.example .env.local`. Run `npm run dev` and visit [localhost:3000](http://localhost:3000). Using production Supabase credentials connects to your real wardrobe, including changes and deletions. Use a separate project for experiments.

Run `npm run check` for type checking, automated tests and a production build. The tests use simulated accounts and an isolated PostgreSQL database in memory. They do not connect to Supabase. After setup, verify a real login, one photo upload, a reload, a second device and sign-out. A device without a session should see only the login page. Keep uploaded photos below 30 MB before processing. Processed WebP photos have a 4 MB limit.

The app uses Next.js route handlers with the Supabase publishable key and HTTP-only session cookies. The server checks the signed-in account for each API call. PostgreSQL stores one revisioned JSON document per wardrobe. Storage policies limit photo paths to the user's own folder. Photos and database writes are separate operations. Back up both before changing providers or deleting an account.

## Later, when you are ready for other users

Keep `DRAPE_ALLOW_SIGNUP=false` while testing. For an intentional public launch, first configure SMTP, email confirmation, appropriate rate limits, backups, account deletion and a privacy policy. Test with two separate accounts in a staging project. Then enable sign-ups in Supabase and set `DRAPE_ALLOW_SIGNUP=true` in Vercel. Redeploy. This removes the app's single-owner restriction for confirmed email accounts. The row and photo permissions remain per user.

## References

[GitHub import for Vercel](https://vercel.com/docs/git/vercel-for-github) · [Next.js hosting](https://vercel.com/docs/frameworks/full-stack/nextjs) · [Deployment protection](https://vercel.com/docs/deployment-protection) · [Authentication settings](https://supabase.com/docs/guides/auth/general-configuration) · [Email templates](https://supabase.com/docs/guides/auth/auth-email-templates) · [Database policies](https://supabase.com/docs/guides/database/postgres/row-level-security) · [Storage policies](https://supabase.com/docs/guides/storage/security/access-control)
