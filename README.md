# DALXE CREATIVE

React + Vite business-management starter connected to your Supabase project.

## Supabase configuration included

The `.env` file in this ZIP contains the Supabase project URL and the publishable key you supplied:

- Project URL: `https://envsimgugxwbcmuynfdv.supabase.co`
- Publishable key: `sb_publishable_ueJDaHe-DOllCDGmhMq8KQ_x2sFCni3`

This is a publishable client key, not a `service_role` secret. Never put a service-role key in frontend code or a public GitHub repository.

## Run locally

1. Install Node.js.
2. In this folder, run `npm install`.
3. Run `npm run dev`.
4. Open the local URL printed by Vite.

## Current status

- Supabase client is configured using `.env`.
- Email/password sign-in is connected to Supabase Auth.
- Dashboard attempts to read `profiles`, `companies`, `customers`, `products`, and `sales`.
- Navigation pages are starter placeholders, not completed CRUD modules.
- This is a starter build, not a finished production multi-company system. Before production, review and strengthen Supabase Row Level Security policies, role provisioning, company isolation, and employee permissions.

## Deployment

For Cloudflare Pages, use build command `npm run build` and output directory `dist`. Add the two `VITE_SUPABASE_...` environment variables in Cloudflare Pages settings as well.
