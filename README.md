# EMT Review UAE

Exam preparation platform for the UAE EMT exams (DOH, DCAS, MOH): student accounts, paid subscriptions, a super admin dashboard and an instructor workspace. Works in any phone browser and can be added to the home screen on Android and iPhone.

Built with Next.js 16, Supabase (database and sign-in) and Stripe (subscriptions).

## Roles

| Role | Can do |
| --- | --- |
| Student | Sign up, subscribe, practise, take mock exams, track progress |
| Instructor | Everything a student can, plus write questions and suggest edits (admins review them) and see which questions students miss most |
| Super admin | Everything, plus change roles, grant or revoke manual access, review and publish questions |

Access rules are enforced in the database with row-level security, not just in the pages: students without an active subscription cannot read any question.

## Setup

1. **Supabase**: create a project. In the SQL editor run `supabase/migrations/0001_init.sql`, then `0002_seed_questions.sql` (141 starter questions), then `0003_harden_functions.sql`.
   Under Authentication > URL configuration set the Site URL to your site and add `https://YOUR-SITE/auth/confirm` as a redirect URL.
2. **Stripe**: create a product with three recurring prices (monthly, 3 months, 12 months, in AED). Add a webhook endpoint `https://YOUR-SITE/api/stripe/webhook` for `checkout.session.completed` and `customer.subscription.created/updated/deleted`. Turn on the customer portal.
3. **Environment**: copy `.env.example` to `.env.local` (or set the same variables in Vercel) and fill them in.
4. **First admin**: sign up on the site, then run in the Supabase SQL editor:
   `update profiles set role = 'admin' where email = 'you@example.com';`

## Develop

```bash
npm install
npm run dev
```

## Before launch

- Set real plan prices in `src/lib/constants.ts` to match your Stripe prices.
- Have a UAE lawyer review the draft terms, privacy and refund pages (`src/app/terms`, `privacy`, `refunds`) and fill in the emirate.
