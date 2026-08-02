// /lib/supabase.js
// TillPoint — Supabase client init + auth guards + RPC helpers.
// Fill in your project's URL and anon key below (Project Settings → API).

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const SUPABASE_URL = 'https://eyjagugwjmmwnrpglocy.supabase.co';
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImV5amFndWd3am1td25ycGdsb2N5Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODU1NzczNzQsImV4cCI6MjEwMTE1MzM3NH0.Pf1ndtK_CxgSQ7W0zQqZzuMMJnfDspSgF9uMymt67k4';

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

// ---------------------------------------------------------------------
// Auth / profile helpers
// ---------------------------------------------------------------------

export async function getCurrentProfile() {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return null;

  const { data, error } = await supabase
    .from('profiles')
    .select('*')
    .eq('auth_user_id', user.id)
    .single();

  if (error) {
    console.error('getCurrentProfile error:', error);
    return null;
  }
  return data;
}

export async function signIn(email, password) {
  return supabase.auth.signInWithPassword({ email, password });
}

export async function signOut() {
  await supabase.auth.signOut();
  window.location.href = 'login.html';
}

/**
 * Call at the top of every protected page.
 * Redirects to login.html if not authenticated or inactive, or to the
 * right landing page if the profile's role isn't in allowedRoles.
 * Returns the profile if the check passes, otherwise null (page should
 * stop rendering — the redirect is already in flight).
 */
export async function requireAuth(allowedRoles = ['manager', 'cashier']) {
  const { data: { session } } = await supabase.auth.getSession();
  if (!session) {
    window.location.href = 'login.html';
    return null;
  }

  const profile = await getCurrentProfile();
  if (!profile || !profile.active) {
    await signOut();
    return null;
  }

  if (!allowedRoles.includes(profile.role)) {
    window.location.href = profile.role === 'manager' ? 'reports.html' : 'pos.html';
    return null;
  }

  return profile;
}

// ---------------------------------------------------------------------
// RPC helpers — thin wrappers around the Phase 1 database functions.
// Each returns { data, error }, same shape as any supabase-js call.
// ---------------------------------------------------------------------

export async function completeSale({ shiftId, customerId = null, paymentMethod, items, isBackdated = false, date = null }) {
  return supabase.rpc('complete_sale', {
    p_shift_id: shiftId,
    p_customer_id: customerId,
    p_payment_method: paymentMethod,
    p_items: items,
    p_is_backdated: isBackdated,
    p_date: date
  });
}

export async function closeShift({ shiftId, countedCash, note = null }) {
  return supabase.rpc('close_shift', {
    p_shift_id: shiftId,
    p_counted_cash: countedCash,
    p_note: note
  });
}

export async function recordPurchase({ supplierId, date, reference, items, paidVia = 'on_account', isBackdated = false }) {
  return supabase.rpc('record_purchase', {
    p_supplier_id: supplierId,
    p_date: date,
    p_reference: reference,
    p_items: items,
    p_paid_via: paidVia,
    p_is_backdated: isBackdated
  });
}

export async function recordExpense({ date, category, description, amount, paidVia, isBackdated = false }) {
  return supabase.rpc('record_expense', {
    p_date: date,
    p_category: category,
    p_description: description,
    p_amount: amount,
    p_paid_via: paidVia,
    p_is_backdated: isBackdated
  });
}

export async function approveRefund({ refundRequestId, approve, reviewNote = null }) {
  return supabase.rpc('approve_refund', {
    p_refund_request_id: refundRequestId,
    p_approve: approve,
    p_review_note: reviewNote
  });
}

/**
 * Calls the manage-users Edge Function (create/reset_password/set_active).
 * supabase-js automatically attaches the current session's auth token,
 * which the function uses to verify the caller is an active manager.
 */
export async function manageUser(action, payload = {}) {
  return supabase.functions.invoke('manage-users', { body: { action, ...payload } });
}

export async function recordOpeningBalance(payload) {
  return supabase.rpc('record_opening_balance', {
    p_go_live_date: payload.goLiveDate,
    p_cash_balance: payload.cashBalance ?? 0,
    p_bank_balance: payload.bankBalance ?? 0,
    p_opening_inventory_value: payload.openingInventoryValue ?? 0,
    p_opening_debtors: payload.openingDebtors ?? 0,
    p_opening_creditors: payload.openingCreditors ?? 0,
    p_share_capital: payload.shareCapital ?? 0,
    p_retained_earnings: payload.retainedEarnings ?? 0
  });
}

// ---------------------------------------------------------------------
// Formatting helpers (ZAR, South African locale)
// ---------------------------------------------------------------------

export function formatZAR(amount) {
  return new Intl.NumberFormat('en-ZA', {
    style: 'currency',
    currency: 'ZAR',
    currencyDisplay: 'symbol'
  }).format(amount ?? 0);
}

export function formatDate(dateStr) {
  if (!dateStr) return '';
  return new Intl.DateTimeFormat('en-ZA', {
    year: 'numeric', month: 'short', day: '2-digit'
  }).format(new Date(dateStr));
}