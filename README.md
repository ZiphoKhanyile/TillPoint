# TillPoint — Phase 2: Foundation

## What's in this zip
```
tillpoint/
├── lib/
│   └── supabase.js       Supabase client + auth guards + RPC helpers + ZAR formatting
├── components/
│   ├── components.css    Shared design tokens & component styles
│   ├── navbar.js          Topbar + mountAppShell() page-shell assembler
│   ├── sidebar.js         Role-aware navigation (different links for manager vs cashier)
│   ├── modal.js            openModal() and confirmModal()
│   ├── toast.js              showToast(message, type)
│   └── table.js                renderTable() generic data-table renderer + statusBadge()
└── login.html             Working login page, wired to Supabase Auth
```

## Setup

1. **Add your Supabase credentials.** Open `lib/supabase.js` and replace:
   ```js
   const SUPABASE_URL = 'https://YOUR-PROJECT-REF.supabase.co';
   const SUPABASE_ANON_KEY = 'YOUR-ANON-PUBLIC-KEY';
   ```
   with your TillPoint project's actual values (Supabase dashboard → Project Settings → API).

2. **Serve the folder with a static server.** These files use ES modules (`type="module"`), so opening `login.html` directly via `file://` won't work — the browser blocks module imports from the filesystem. Use any of:
   - VS Code's "Live Server" extension
   - `npx serve .`
   - `python3 -m http.server`

3. **Bootstrap your manager account** (only needed once):
   - In the Supabase dashboard: Authentication → Users → Add user. Create yourself with an email/password.
   - Copy that user's UUID, then in the SQL editor:
     ```sql
     insert into public.profiles (auth_user_id, full_name, role, active)
     values ('YOUR-AUTH-USER-UUID', 'Your Name', 'manager', true);
     ```
   - (This manual step exists because the `profiles` insert policy requires an *existing* manager — there's no manager yet for the very first row.)

4. **Open `login.html`** and sign in. You should land on `reports.html` — that page doesn't exist yet (Phase 5), so you'll get a 404 until then. That's expected at this stage; `pos.html` and `till.html` are next (Phase 3).

## How future pages will use this

Every protected page starts with the same three lines:

```html
<link rel="stylesheet" href="components/components.css" />
<script type="module">
  import { requireAuth } from './lib/supabase.js';
  import { mountAppShell } from './components/navbar.js';

  const profile = await requireAuth(['manager']); // or ['cashier'], or both roles
  if (profile) {
    const content = await mountAppShell({ profile, pageTitle: 'Inventory', activeKey: 'inventory' });
    content.innerHTML = '<div class="panel">Page content goes here…</div>';
    // page-specific logic below
  }
</script>
```

`requireAuth()` handles redirect-if-not-logged-in and redirect-if-wrong-role automatically — individual pages never need to duplicate that logic. `mountAppShell()` builds the sidebar + topbar + content area in one call and returns the element to render into.

## Design notes

Utilitarian back-office look, not a marketing site: charcoal sidebar (`--slate`), warm off-white canvas (`--canvas`), one copper accent (`--copper`) reserved for primary actions. Money amounts and invoice/reference numbers use a monospace face (IBM Plex Mono) with tabular figures so columns of numbers line up like a real till tape. Page headers use a dashed "torn receipt" divider — a small nod to the POS domain rather than a decorative flourish.

All colors, spacing, and type are defined as CSS custom properties at the top of `components.css`, so a future re-theme only touches one place.
