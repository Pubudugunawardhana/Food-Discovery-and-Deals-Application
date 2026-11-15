# Security Policy

If you find a security problem in Offer Giraffe, please tell us **privately** first. Do **not** open a public GitHub issue, pull request or discussion about it, and don't post it anywhere else. A public report shows the problem to everyone before it can be fixed.

## How to report

1. Go to this repository's **Security** tab.
2. Click **Report a vulnerability**.
3. Fill in the form. Only the maintainer can see it.

Direct link: <https://github.com/Pubudugunawardhana/Food-Discovery-and-Deals-Application/security/advisories/new>

Please include:

- What the problem is and what someone could do with it
- The page, API route or file where it happens
- Steps to reproduce it, or a small proof of concept
- Your GitHub username, if you'd like credit when it's fixed

## What happens next

| Step | Time |
|---|---|
| We reply to confirm we got your report | within 3 days |
| We tell you whether we can reproduce it and how serious it is | within 7 days |
| We fix it (sooner for serious problems) | usually within 30 days |

We'll keep you updated while we work on it. Please keep the problem private until a fix is live. After that, we'll publish an advisory and credit you if you want.

## Supported versions

Only the current version is supported. That is the live site at <https://offergiraffe.vercel.app> and the `Deployment` branch. Older commits don't get fixes.

## In scope

- The website and its API routes (`src/`)
- Sign-in, accounts and the admin panel, including access by role (`editor` / `admin`)
- Database access rules (Supabase row-level security in `supabase/`)
- The deal scraper and its GitHub Actions workflow (`scraper/`, `.github/workflows/`)
- Leaked secrets or keys anywhere in this repository

## Out of scope

- Websites of the banks, restaurants and supermarkets we list. Please report those problems to that company.
- Problems in Supabase, Vercel or GitHub themselves. Please report those to the provider.
- Spam, denial-of-service or load testing against the live site
- Reports from automated scanners with no working example

## Testing rules

- Use only your own test accounts. Don't access, change or delete other people's data.
- Don't disrupt the live site or its database.
- Stop and report as soon as you've confirmed the problem.

If you follow these rules and act in good faith, we won't take action against you for your research.
