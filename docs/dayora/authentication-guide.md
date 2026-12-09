# Authentication Guide

## Creating an Account (`/signup`)
1. Open `/` and click **Get Started**, or go directly to `/signup`.
2. Enter **Full name**, **Email address**, **Password** (minimum 6 characters), and **Confirm password**.
3. Click **Create Account**.

## Signing In (`/signin`)
1. Open `/` and click **Sign In**, or go directly to `/signin`.
2. Enter your **Email address** and **Password**, optionally toggle **Remember me**, and click **Sign In**.
3. After Supabase verifies your credentials, the sign-in page fades cleanly into `/app`.
- Note: **Continue with Google** is currently not enabled in DAYORA; use email and password sign-in.

## Password Reset (`/reset-password`)
1. On `/signin`, click **Forgot password?**.
2. Enter your account email and submit to receive a Supabase password-reset link.
3. Open the link from your email (`/reset-password`), enter a new password, and save.

## Protected Routes & Session Persistence
- `/app` is protected by `bootAuthGuard()`. If you open `/app` without an active Supabase session, DAYORA redirects you to `/` (the public landing page).
- Your Supabase session persists across refreshes according to your browser storage.
- Clicking **Sign out** in the bottom-left profile menu ends your Supabase session and takes you to `/signin`.

## Common Authentication Errors
- **"Incorrect email or password"**: Double-check spelling or use **Forgot password?**.
- **"Password must be at least 6 characters long"**: Choose a password with 6+ characters.
- **"An account with this email already exists"**: Use `/signin` instead of `/signup`.
- **"Unable to reach the authentication server"**: Check your internet connection and retry.
