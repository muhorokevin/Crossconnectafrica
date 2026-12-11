# Switching on the disposable camera

Allow about 30 minutes, plus however long Paystack takes to approve your business.
Steps 1 and 3 are enough to run the camera. Step 2 adds paid film.

## 1. Supabase (stores the photos)

1. Sign up at https://supabase.com and create a project. Pick the closest region.
2. Open **SQL Editor**, paste in everything from `supabase/camera.sql`, and press **Run**.
3. In **Project Settings**, copy the **Project URL** and, under **API Keys**, the **secret** key.

## 2. Paystack (takes M-Pesa and card payments)

1. Sign up at https://paystack.com, choose Kenya, and complete your business details.
2. Once approved, switch to **Live**. In **Settings > API Keys & Webhooks**, copy the **live secret key** (starts `sk_live_`).
3. On the same page set the live **Webhook URL** to:
   `https://www.crossconnectafrica.co.ke/api/camera?action=paystack-webhook`

## 3. Vercel (your website)

In your site's project, open **Settings > Environment Variables** and add these for Production:

| Name | Value |
| --- | --- |
| `SUPABASE_URL` | the Project URL from step 1 |
| `SUPABASE_SECRET_KEY` | the secret key from step 1 |
| `CAMERA_HOST_PASSWORD` | a password you make up, at least 10 characters |
| `PAYSTACK_SECRET_KEY` | the live secret key from step 2 (leave out until approved) |

Keep these private: never put them in chat, in GitHub, or in a name starting with `VITE_`.
Then push the code to GitHub. If it was already pushed, press **Redeploy** in Vercel.

## 4. Try it before a real event

1. Go to `crossconnectafrica.co.ke/camera/host`, sign in, and create a test event.
2. Scan the QR card with an iPhone and an Android phone, and take photos on both.
3. Buy one KES 50 pack with real M-Pesa. Check the film arrives, then refund yourself in Paystack.

## After each event

Free Supabase storage (1 GB) holds roughly 900 photos, because each one is kept as Film and HD. Clear old events before a big one. Press **Download all**, put the zip in MEGA, then delete the event.

## Changing prices

Edit `PACKS` at the top of `api/_camera/paystack.ts`.
