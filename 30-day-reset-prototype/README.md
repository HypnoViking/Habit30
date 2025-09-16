# 30‑Day Reset — Web Prototype

A lightweight, mobile-friendly **PWA** you can open locally to test habit-building flows similar to Rise: Life Reset — but with **flexible tasks** and **Study** as a first-class habit.

## Quick Start
1. Unzip this folder.
2. Double-click `index.html` (or serve via any static server).
3. Tap **Settings** to adjust program length (default 30 days) and habits.
4. Use **Today** to log progress; **Progress** shows streaks and export/import.
5. The **Support / Donate** button is a placeholder — replace it with your Stripe/PayPal link.

> Tip: If your browser supports **Install app**, you can add it to your home screen.

## Planned Upgrades (suggested)
- Add backend (Supabase) for login + cloud sync.
- Replace donation link with **Stripe Checkout** (pay-what-you-want).
- Soft paywall: after 14 days, show a *“Support development?”* banner (non-blocking).
- iOS/Android packaging via **Capacitor**.

## Default Habits
- Sleep, Water, Exercise, Mind, Screen Time (lower is better), **Study**.

## Data
- Stored in `localStorage`. Use **Export** in *Progress* to back up as JSON.
