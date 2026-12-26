# Skill Issue on Workers

Run node build.cjs and node --test worker.test.mjs d1.test.mjs from cloud/ using Node 24. The D1 tests use an in-memory SQLite adapter and simulated Razorpay responses.

Workers Builds deploys from main at repository root. Wrangler provisions DB automatically. Tables are created on first API use. Do not change the binding or database name. Supabase files are historical only. Do not apply wallet.sql.

Wallet uses a randomly generated 192-bit private key. Store the key privately before activating. There is no recovery. Sign-in invalidates the old session. Purchased credits and unlocks persist in D1. Free progress is browser-local. Before real payments, add rate limits for login and order creation, review recovery, refunds and device sharing, and test the payment flow in an isolated environment.

In Razorpay approve the new domain and enable auto capture. Configure payment.captured at https://YOUR-DOMAIN/api/webhook. Set matching RAZORPAY_WEBHOOK_SECRET plus RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET in Worker secrets. Do not expose these through build variables. Only set PAYMENTS=live after account, authentication and webhook setup. Before launch verify delayed capture, refunds handling (manual reconciliation required), session expiry and recovery. No live transactions run by tests.

Register the actual domain with AdSense. Confirm H5 approval, privacy notices and consent requirements before setting H5_APPROVED=yes. Only rewarded ads and natural breaks are wired. Banner needs separate review and a display unit. No automated ad refresh. Do not switch domains until old saves are exported or a transfer path is available.
