// supabase/functions/manage-users/index.ts
//
// TillPoint — User management Edge Function.
// This is the ONLY place the service_role key is ever used. It runs on
// Supabase's servers, never in the browser. The users.html page calls
// this via supabase.functions.invoke('manage-users', { body: {...} }),
// which automatically attaches the caller's session token — this
// function checks that token belongs to an active manager before doing
// anything.
//
// Actions supported (passed as body.action):
//   'create'           -> creates an Auth user + matching profiles row (role: cashier)
//   'reset_password'   -> sets a new password for an existing user
//   'set_active'       -> activates/deactivates a profile (soft delete, not a hard delete)
//
// Deploy with:
//   supabase functions deploy manage-users
// Secrets (SUPABASE_URL, SUPABASE_ANON_KEY, SUPABASE_SERVICE_ROLE_KEY) are
// injected automatically by Supabase for Edge Functions — no manual setup needed.

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

function jsonResponse(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' },
  });
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: CORS_HEADERS });
  }

  const authHeader = req.headers.get('Authorization');
  if (!authHeader) {
    return jsonResponse({ error: 'Missing Authorization header' }, 401);
  }

  const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
  const anonKey = Deno.env.get('SUPABASE_ANON_KEY')!;
  const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;

  // Client scoped to the CALLER's own session — used only to verify who's asking.
  const callerClient = createClient(supabaseUrl, anonKey, {
    global: { headers: { Authorization: authHeader } },
  });

  const { data: { user }, error: userErr } = await callerClient.auth.getUser();
  if (userErr || !user) {
    return jsonResponse({ error: 'Invalid or expired session' }, 401);
  }

  const { data: callerProfile, error: profileErr } = await callerClient
    .from('profiles')
    .select('id, role, active')
    .eq('auth_user_id', user.id)
    .single();

  if (profileErr || !callerProfile || callerProfile.role !== 'manager' || !callerProfile.active) {
    return jsonResponse({ error: 'Only active managers can manage user accounts' }, 403);
  }

  // Admin client — the ONLY thing in this codebase allowed to hold the service_role key.
  const adminClient = createClient(supabaseUrl, serviceRoleKey);

  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return jsonResponse({ error: 'Invalid JSON body' }, 400);
  }

  const { action } = body;

  if (action === 'create') {
    const email = String(body.email || '').trim();
    const password = String(body.password || '');
    const fullName = String(body.full_name || '').trim();

    if (!email || !password || !fullName) {
      return jsonResponse({ error: 'email, password, and full_name are all required' }, 400);
    }
    if (password.length < 8) {
      return jsonResponse({ error: 'Password must be at least 8 characters' }, 400);
    }

    const { data: created, error: createErr } = await adminClient.auth.admin.createUser({
      email,
      password,
      email_confirm: true, // internal system — no email verification flow needed
    });

    if (createErr) {
      return jsonResponse({ error: createErr.message }, 400);
    }

    const { data: newProfile, error: insertErr } = await adminClient
      .from('profiles')
      .insert({ auth_user_id: created.user.id, full_name: fullName, role: 'cashier', active: true })
      .select()
      .single();

    if (insertErr) {
      // Roll back the auth user so we don't leave an orphaned login with no profile.
      await adminClient.auth.admin.deleteUser(created.user.id);
      return jsonResponse({ error: insertErr.message }, 400);
    }

    return jsonResponse({ profile: newProfile });
  }

  if (action === 'reset_password') {
    const profileId = String(body.profile_id || '');
    const newPassword = String(body.new_password || '');

    if (!profileId || !newPassword) {
      return jsonResponse({ error: 'profile_id and new_password are required' }, 400);
    }
    if (newPassword.length < 8) {
      return jsonResponse({ error: 'Password must be at least 8 characters' }, 400);
    }

    const { data: targetProfile, error: findErr } = await adminClient
      .from('profiles')
      .select('auth_user_id')
      .eq('id', profileId)
      .single();

    if (findErr || !targetProfile) {
      return jsonResponse({ error: 'User not found' }, 404);
    }

    const { error: updateErr } = await adminClient.auth.admin.updateUserById(
      targetProfile.auth_user_id,
      { password: newPassword }
    );

    if (updateErr) {
      return jsonResponse({ error: updateErr.message }, 400);
    }

    return jsonResponse({ success: true });
  }

  if (action === 'set_active') {
    const profileId = String(body.profile_id || '');
    const active = Boolean(body.active);

    if (!profileId) {
      return jsonResponse({ error: 'profile_id is required' }, 400);
    }
    if (profileId === callerProfile.id) {
      return jsonResponse({ error: 'You cannot deactivate your own account' }, 400);
    }

    const { error: updateErr } = await adminClient
      .from('profiles')
      .update({ active })
      .eq('id', profileId);

    if (updateErr) {
      return jsonResponse({ error: updateErr.message }, 400);
    }

    return jsonResponse({ success: true });
  }

  return jsonResponse({ error: `Unknown action: ${action}` }, 400);
});