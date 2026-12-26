# Skill Issue on Workers

Run from cloud/ with Node 22 or later. Build with `node build.cjs`, run `node --test worker.test.mjs`. For the isolated database test install @electric-sql/pglite@0.6.4 locally and run `node wallet.test.mjs`. Never publish the project root. Only dist/ is public.

Connect KISSHOR9/skill-issue to Workers Builds, branch cloud-wallet, root cloud, build command node build.cjs, deploy command npx wrangler deploy. Wrangler builds dist again from ../public/index.html. The old Vercel app remains independent. Check /api/config. Default deployments serve the game with paid features and ads off.

Use an empty dedicated Supabase project. Apply wallet.sql once. Use a publishable key and a new sb_secret key, not legacy JWT keys. Configure email OTP by adding {{ .Token }} to the Magic Link template. Configure production SMTP and authentication rate limits before public use. Restrict OTP abuse with Worker rate limiting. Set SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY and SUPABASE_SECRET_KEY as Worker secrets. Sign in again when the session expires. Earned progress stays browser-local per origin. Purchased balance is separate. Purchases use local credits first when sufficient, otherwise prompt for the full wallet cost. Replaying a wallet unlock restores it for that account without a second debit.

In Razorpay approve the new domain and enable auto capture. Configure payment.captured at https://YOUR-DOMAIN/api/webhook. Set matching RAZORPAY_WEBHOOK_SECRET plus RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET in Worker secrets. Do not expose these through build variables. Only set PAYMENTS=live after account, authentication and webhook setup. Before launch verify delayed capture, refunds handling (manual reconciliation required), session expiry and recovery. No live transactions run by tests.

Register the actual domain with AdSense. Confirm H5 approval, privacy notices and consent requirements before setting H5_APPROVED=yes. Only rewarded ads and natural breaks are wired. Banner needs separate review and a display unit. No automated ad refresh. Do not switch domains until old saves are exported or a transfer path is available.
