/* =============================================================================
   h2p-proto.js — H2 Prime Notification Center · clean prototype
   One script for every page in this package.

   Implements the UX v2 specification (25 Oct 2026) and style guide v2 §3.9:
     · Bell in the shell, Info-derived badge, "99+" cap, count in the name
     · Drawer: native <dialog>, NON-MODAL by default (show()) per UX v2;
       a prototype switch opens it with showModal() to test Decision 15-1
     · All / Unread tabs (ARIA tabs, roving tabindex), date groups
     · List → detail (types 1, 2, 3) → list, focus returned to the row
     · Read is earned by opening the detail, never by scrolling past
     · Row menu: mark read/unread, remind tomorrow / next week (P1), delete
     · Delete with a persistent undo toast (SC 2.2.1)
     · Empty, loading, could-not-load and offline states
     · /notifications page: search, filters, multi-select bulk actions,
       30-day recovery of deleted items, pagination
   State persists across the package's pages in sessionStorage so a change
   made in the drawer shows up on the full page and vice versa.
   Prototype only: no network, no real data.
   ============================================================================= */
(function () {
  'use strict';

  /* ── 1. Clock & data ──────────────────────────────────────────────── */
  var MIN = 6e4, HOUR = 36e5, DAY = 864e5;
  var NOW = Date.now();
  var TODAY0 = new Date(new Date().setHours(0, 0, 0, 0)).getTime();
  var BASE = 'https://staging.h-2prime.com/en/contracts/70697';

  // target.proto = true → a page in this prototype; false → a staging route
  // the prototype does not include (announced instead of navigated).
  var DATA = [
    { id: 'n00', incoming: true, type: 'company.documents_uploaded', entity: 'document', priority: 2, detail: 2,
      title: "Workers' compensation certificate uploaded",
      preview: 'Dana Whitfield at H2 Prime uploaded a new certificate to your company documents.',
      body: ["Dana Whitfield at H2 Prime uploaded the 2027 workers' compensation certificate to Youngblood Farms LLC's company documents.", 'No action is needed. The certificate will be attached to every contract that starts after 1 January 2027.'],
      actor: 'Dana Whitfield, H2 Prime', ago: 0, contract: '—', unread: true,
      cta: { label: 'View company documents', href: '/en/company-profile/documents', proto: false } },

    { id: 'n01', type: 'contract.forms_awaiting_approval', entity: 'contract', priority: 1, detail: 3,
      title: 'ETA 790 job order is ready for your review',
      preview: 'H2 Prime prepared the draft ETA 790 for 004-014. Review and approve it so filing can continue.',
      body: ['H2 Prime prepared the draft ETA 790 job order for Youngblood Farms LLC – 004-014.', 'Review the draft and approve it, or request changes. Filing with US DOL waits on your approval.'],
      actor: 'Dana Whitfield, H2 Prime', ago: 25 * MIN, contract: '004-014', unread: true,
      cta: { label: 'Review 790 filing', href: 'contract-detail.html#alert-790', proto: true },
      link: { label: 'View contract', href: 'contract-detail.html', proto: true } },

    { id: 'n02', type: 'contract.delay_added', entity: 'contract', priority: 2, detail: 1,
      title: 'A delay was added to 004-014',
      preview: 'Projected arrival moved to 6/4/2027, 206 days after the date of need. US DOL requested more recruitment documentation.',
      body: ['US DOL requested additional recruitment documentation for Youngblood Farms LLC – 004-014.', 'Projected arrival is now 6/4/2027, 206 days after the 11/10/2026 date of need. H2 Prime is preparing the response; you do not need to do anything yet.'],
      actor: 'H2 Prime', ago: 2 * HOUR, contract: '004-014', unread: true,
      link: { label: 'View the delay on the contract', href: 'contract-detail-alerts.html#alert-delay', proto: true } },

    { id: 'n03', type: 'contract.status_changed', entity: 'contract', priority: 3, detail: 1,
      title: '004-014 moved to SWA Approved',
      preview: 'The State Workforce Agency approved the job order. Next step: DOL Submitted.',
      body: ['The State Workforce Agency approved the job order for Youngblood Farms LLC – 004-014.', 'The contract moved from SWA Submitted to SWA Approved. The next step is DOL Submitted.'],
      actor: 'H2 Prime', ago: 5 * HOUR, contract: '004-014', unread: true,
      link: { label: 'View contract', href: 'contract-detail.html', proto: true } },

    { id: 'n04', type: 'recruitment.awaiting_submission', entity: 'contract', priority: 1, detail: 3,
      title: 'Domestic recruitment form is waiting for you',
      preview: 'Start the domestic recruitment form for 004-014. It is due before the 50% point of the contract.',
      body: ['The domestic recruitment form for Youngblood Farms LLC – 004-014 has not been started.', 'It records every US applicant who responded to the job order and must be submitted before the 50% point of the contract.'],
      actor: 'H2 Prime', ago: DAY + 2 * HOUR, contract: '004-014', unread: true,
      cta: { label: 'Open domestic recruitment form', href: BASE + '/domestic-recruitment', proto: false } },

    { id: 'n05', type: 'contract.documents_uploaded', entity: 'document', priority: 2, detail: 2,
      title: '3 documents uploaded to 004-014',
      preview: 'Housing inspection, transportation plan and wage survey were added by H2 Prime.',
      body: ['Three documents were uploaded to Youngblood Farms LLC – 004-014: housing inspection report, daily transportation plan and prevailing wage survey.'],
      actor: 'Dana Whitfield, H2 Prime', ago: DAY + 5 * HOUR, contract: '004-014', unread: false,
      cta: { label: 'View documents', href: BASE + '/document-uploads', proto: false } },

    { id: 'n06', type: 'invoice.received', entity: 'invoice', priority: 2, detail: 2,
      title: 'Invoice INV-2026-1142 is ready',
      preview: 'H2 Prime sent an invoice for 004-014 filing services. Due 1/12/2027.',
      body: ['H2 Prime sent invoice INV-2026-1142 for filing services on Youngblood Farms LLC – 004-014.', 'Payment is due on 1/12/2027.'],
      actor: 'H2 Prime billing', ago: 3 * DAY, contract: '004-014', unread: true,
      cta: { label: 'View invoice', href: '/en/billing/INV-2026-1142', proto: false } },

    { id: 'n07', type: 'contract.submitted', entity: 'contract', priority: 2, detail: 1,
      title: '004-011 was submitted to US DOL',
      preview: 'H2 Prime submitted the ETA 9142A and job order for 004-011.',
      body: ['H2 Prime submitted the ETA 9142A and ETA 790 for Youngblood Farms LLC – 004-011 to US DOL.'],
      actor: 'H2 Prime', ago: 4 * DAY, contract: '004-011', unread: false,
      link: { label: 'View contract', href: '/en/contracts/70681', proto: false } },

    { id: 'n08', type: 'company.user_added', entity: 'company', priority: 3, detail: 1,
      title: 'Maria Lopez was added to Youngblood Farms LLC',
      preview: 'Corey Krall gave Maria Lopez Company User access.',
      body: ['Corey Krall added Maria Lopez to Youngblood Farms LLC with Company User access.'],
      actor: 'Corey Krall', ago: 5 * DAY, contract: '—', unread: false,
      link: { label: 'View team members', href: '/en/company-profile/members', proto: false } },

    { id: 'n09', type: 'contract.pending_too_long', entity: 'contract', priority: 2, detail: 1,
      title: '004-009 has been in H2 Prime Processing for 30 days',
      preview: 'This contract has not moved for 30 days. Your H2 Prime team has been told.',
      body: ['Youngblood Farms LLC – 004-009 has been in H2 Prime Processing for 30 days.', 'Your H2 Prime team has been told. If you are waiting on something, use Request help on the contract.'],
      actor: 'H2 Prime', ago: 9 * DAY, contract: '004-009', unread: true,
      link: { label: 'View contract', href: '/en/contracts/70655', proto: false } },

    { id: 'n10', type: 'company.annual_onboarding', entity: 'company', priority: 2, detail: 2,
      title: 'Annual onboarding for 2027 is open',
      preview: 'Confirm your company details, locations and contacts before your first 2027 contract.',
      body: ['Annual onboarding for 2027 is open for Youngblood Farms LLC.', 'Confirm your company details, locations and contacts before your first 2027 contract is created.'],
      actor: 'H2 Prime', ago: 14 * DAY, contract: '—', unread: false,
      cta: { label: 'Start annual onboarding', href: '/en/onboarding', proto: false } },

    { id: 'n11', type: 'defaultvalue.changed', entity: 'company', priority: 3, detail: 1,
      title: 'Default wage rate updated to $16.62 an hour',
      preview: 'The 2027 AEWR for your state replaced the default wage rate on new contracts.',
      body: ['The default wage rate on new contracts changed from $15.81 to $16.62 an hour, the 2027 Adverse Effect Wage Rate for your state.', 'Existing contracts keep their current rate.'],
      actor: 'H2 Prime', ago: 21 * DAY, contract: '—', unread: false,
      link: { label: 'View default values', href: '/en/default-values', proto: false } },

    { id: 'n12', type: 'contract.status_changed', entity: 'contract', priority: 3, detail: 1, stale: true,
      title: '004-002 moved to Closed',
      preview: 'The contract was closed after the final audit documents were filed.',
      body: ['Youngblood Farms LLC – 004-002 moved from Review to Closed after the final audit documents were filed.'],
      actor: 'H2 Prime', ago: 40 * DAY, contract: '004-002', unread: false,
      link: { label: 'View contract', href: '/en/contracts/70512', proto: false } },

    { id: 'n13', type: 'contract.forms_awaiting_approval', entity: 'contract', priority: 1, detail: 3,
      title: 'ETA 9142A for 004-011 is ready for your review',
      preview: 'H2 Prime prepared the draft ETA 9142A for 004-011.',
      body: ['H2 Prime prepared the draft ETA 9142A for Youngblood Farms LLC – 004-011.', 'You approved it on the same day.'],
      actor: 'Dana Whitfield, H2 Prime', ago: 52 * DAY, contract: '004-011', unread: false,
      cta: { label: 'Review 9142A filing', href: '/en/contracts/70681/form-packages/70681', proto: false } },

    // Older than 90 days: the full page only (drawer retention is 90 days).
    { id: 'n14', archive: true, type: 'contract.submitted', entity: 'contract', priority: 2, detail: 1,
      title: '004-007 was submitted to USCIS', preview: 'H2 Prime filed the I-129 petition for 004-007.',
      body: ['H2 Prime filed the I-129 petition for Youngblood Farms LLC – 004-007.'],
      actor: 'H2 Prime', ago: 120 * DAY, contract: '004-007', unread: false,
      link: { label: 'View contract', href: '/en/contracts/70420', proto: false } },
    { id: 'n15', archive: true, type: 'invoice.received', entity: 'invoice', priority: 2, detail: 2,
      title: 'Invoice INV-2026-0877 is ready', preview: 'H2 Prime sent an invoice for 004-007 filing services.',
      body: ['H2 Prime sent invoice INV-2026-0877 for filing services on Youngblood Farms LLC – 004-007.'],
      actor: 'H2 Prime billing', ago: 150 * DAY, contract: '004-007', unread: false,
      cta: { label: 'View invoice', href: '/en/billing/INV-2026-0877', proto: false } },
    { id: 'n16', archive: true, type: 'contract.status_changed', entity: 'contract', priority: 3, detail: 1,
      title: '004-005 moved to Consular Processing', preview: 'USCIS approved the petition. Workers can now book visa appointments.',
      body: ['USCIS approved the petition for Youngblood Farms LLC – 004-005.'],
      actor: 'H2 Prime', ago: 200 * DAY, contract: '004-005', unread: false,
      link: { label: 'View contract', href: '/en/contracts/70388', proto: false } },
    { id: 'n17', archive: true, type: 'company.profile_updated', entity: 'company', priority: 3, detail: 1,
      title: 'Company profile updated', preview: 'Corey Krall changed the mailing address.',
      body: ['Corey Krall changed the mailing address for Youngblood Farms LLC.'],
      actor: 'Corey Krall', ago: 260 * DAY, contract: '—', unread: false,
      link: { label: 'View company profile', href: '/en/company-profile', proto: false } }
  ];
  DATA.forEach(function (n) { n.at = NOW - n.ago; });

  var ENTITY = {
    contract: { label: 'Contract', icon: 'i-contract' },
    document: { label: 'Document', icon: 'i-doc' },
    company:  { label: 'Company',  icon: 'i-company' },
    invoice:  { label: 'Invoice',  icon: 'i-invoice' },
    task:     { label: 'Task',     icon: 'i-task' }
  };
  var PRIORITY = { 1: 'Action required', 2: 'Attention', 3: 'Informational' };

  /* ── 2. Persistent prototype state ────────────────────────────────── */
  var KEY = 'h2p-nc-proto-v1';
  var DEFAULTS = { read: {}, deleted: {}, snoozed: {}, arrived: false, dismissedAlerts: {},
                   mode: 'dark', modal: false, view: 'live', backlog: 0, alertLayout: '33' };
  var S = load();

  function load() {
    var s = null;
    try { s = JSON.parse(window.sessionStorage.getItem(KEY)); } catch (e) { s = null; }
    var out = JSON.parse(JSON.stringify(DEFAULTS));
    if (s && typeof s === 'object') Object.keys(out).forEach(function (k) { if (k in s) out[k] = s[k]; });
    return out;
  }
  function save() { try { window.sessionStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { /* storage blocked: state lives in memory */ } }

  function byId(id) { for (var i = 0; i < DATA.length; i++) if (DATA[i].id === id) return DATA[i]; return null; }
  function isUnread(n) { return (n.id in S.read) ? !S.read[n.id] : n.unread; }
  function isDeleted(n) { return !!S.deleted[n.id]; }
  function isSnoozed(n) { return !!S.snoozed[n.id] && S.snoozed[n.id] > Date.now(); }
  function isPresent(n) { return !n.incoming || S.arrived; }
  function inDrawer(n) { return isPresent(n) && !n.archive && !isDeleted(n) && !isSnoozed(n); }
  function setRead(n, read) { S.read[n.id] = read; save(); }

  function unreadCount() {
    var c = S.backlog;
    DATA.forEach(function (n) { if (inDrawer(n) && isUnread(n)) c++; });
    return c;
  }

  /* ── 3. Formatting ────────────────────────────────────────────────── */
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function iso(t) { return new Date(t).toISOString(); }
  function clock(d) { return d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' }); }
  function rel(t) {
    var diff = NOW - t;
    if (diff < MIN) return 'Just now';
    if (diff < HOUR) { var m = Math.round(diff / MIN); return m + (m === 1 ? ' minute ago' : ' minutes ago'); }
    if (t >= TODAY0) { var h = Math.round(diff / HOUR); return h + (h === 1 ? ' hour ago' : ' hours ago'); }
    if (t >= TODAY0 - DAY) return 'Yesterday at ' + clock(new Date(t));
    if (diff < 7 * DAY) return Math.floor(diff / DAY) + ' days ago';
    return new Date(t).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  }
  function absolute(t) {
    var d = new Date(t);
    return d.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' }) + ' at ' + clock(d);
  }
  function group(t) {
    if (t >= TODAY0) return 'Today';
    if (t >= TODAY0 - DAY) return 'Yesterday';
    if (NOW - t < 7 * DAY) return 'This week';
    return 'Earlier';
  }
  function plural(n, one, many) { return n + ' ' + (n === 1 ? one : many); }
  function icon(id, cls) { return '<svg class="icon ' + (cls || '') + '" aria-hidden="true" focusable="false"><use href="#' + id + '"/></svg>'; }

  /* ── 4. Icon sprite (one copy, injected so pages stay lean) ───────── */
  var SPRITE =
    '<svg xmlns="http://www.w3.org/2000/svg" aria-hidden="true" focusable="false" style="position:absolute;width:0;height:0;overflow:hidden">' +
    sym('i-bell', '<path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/><path d="M21 17H3a3 3 0 0 0 2-3V9a7 7 0 1 1 14 0v5a3 3 0 0 0 2 3"/>') +
    sym('i-close', '<path d="M18 6 6 18M6 6l12 12"/>') +
    sym('i-back', '<path d="m15 18-6-6 6-6"/>') +
    sym('i-chev', '<path d="m6 9 6 6 6-6"/>') +
    sym('i-arrow', '<path d="M5 12h14M13 6l6 6-6 6"/>') +
    sym('i-arrow-circle', '<circle cx="12" cy="12" r="9"/><path d="M8 12h8M13 9l3 3-3 3"/>') +
    '<symbol id="i-more" viewBox="0 0 24 24" fill="currentColor"><circle cx="12" cy="5" r="1.8"/><circle cx="12" cy="12" r="1.8"/><circle cx="12" cy="19" r="1.8"/></symbol>' +
    sym('i-contract', '<path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z"/><path d="M15 2v5h5"/><path d="M9 13h6M9 17h4"/>') +
    sym('i-doc', '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8Z"/><path d="M14 2v6h6"/><path d="M12 18v-6M9 15l3-3 3 3"/>') +
    sym('i-company', '<path d="M3 21h18"/><path d="M5 21V5a2 2 0 0 1 2-2h6a2 2 0 0 1 2 2v16"/><path d="M17 21V11h2a2 2 0 0 1 2 2v8"/><path d="M9 7h2M9 11h2M9 15h2"/>') +
    sym('i-invoice', '<path d="M4 2v20l2-1 2 1 2-1 2 1 2-1 2 1 2-1V2l-2 1-2-1-2 1-2-1-2 1-2-1Z"/><path d="M8 9h8M8 13h5"/>') +
    sym('i-task', '<rect x="4" y="4" width="16" height="16" rx="2"/><path d="m8 12 3 3 5-6"/>') +
    sym('i-warn', '<path d="M10.3 3.3 2.3 17.3A2 2 0 0 0 4 20.3h16a2 2 0 0 0 1.7-3L13.7 3.3a2 2 0 0 0-3.4 0Z"/><path d="M12 9v4M12 17h.01"/>') +
    sym('i-info', '<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8h.01"/>') +
    sym('i-clock', '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>') +
    sym('i-check', '<path d="M20 6 9 17l-5-5"/>') +
    sym('i-check-circle', '<circle cx="12" cy="12" r="9"/><path d="m8 12 3 3 5-6"/>') +
    sym('i-trash', '<path d="M3 6h18"/><path d="M8 6V4a1 1 0 0 1 1-1h6a1 1 0 0 1 1 1v2"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6"/>') +
    sym('i-mail-unread', '<rect x="2" y="4" width="20" height="16" rx="2"/><path d="m22 7-8.97 5.7a2 2 0 0 1-2.06 0L2 7"/>') +
    sym('i-mail-open', '<path d="M21.2 8.4c.5.38.8.97.8 1.6v10a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V10a2 2 0 0 1 .8-1.6l8-6a2 2 0 0 1 2.4 0l8 6Z"/><path d="m22 10-8.97 5.7a2 2 0 0 1-2.06 0L2 10"/>') +
    sym('i-inbox', '<path d="M22 12h-6l-2 3h-4l-2-3H2"/><path d="M5.45 5.11 2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11Z"/>') +
    sym('i-offline', '<path d="M2 2l20 20"/><path d="M8.5 16.5a5 5 0 0 1 7 0M5 13a10 10 0 0 1 5.17-2.8M19 13a10 10 0 0 0-2.2-1.6M2 8.82a15 15 0 0 1 4.17-2.65M10.66 5c4.01-.36 8.14.9 11.34 3.76M12 20h.01"/>') +
    sym('i-dashboard', '<rect x="3" y="3" width="7" height="9" rx="1"/><rect x="14" y="3" width="7" height="5" rx="1"/><rect x="14" y="12" width="7" height="9" rx="1"/><rect x="3" y="16" width="7" height="5" rx="1"/>') +
    sym('i-list', '<path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01"/>') +
    sym('i-file-plus', '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8Z"/><path d="M14 2v6h6M12 18v-6M9 15h6"/>') +
    sym('i-globe', '<circle cx="12" cy="12" r="10"/><path d="M2 12h20M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10Z"/>') +
    sym('i-report', '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8Z"/><path d="M14 2v6h6M8 18v-2M12 18v-4M16 18v-6"/>') +
    sym('i-settings', '<path d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z"/><circle cx="12" cy="12" r="3"/>') +
    sym('i-feedback', '<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/><path d="M8 9h8M8 13h5"/>') +
    sym('i-logout', '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9"/>') +
    sym('i-menu', '<path d="M4 6h16M4 12h16M4 18h16"/>') +
    sym('i-search', '<circle cx="11" cy="11" r="7"/><path d="m21 21-4.3-4.3"/>') +
    sym('i-restore', '<path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/>') +
    '</svg>';
  function sym(id, paths) {
    return '<symbol id="' + id + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">' + paths + '</symbol>';
  }

  /* ── 5. Announcements (SC 4.1.3) — polite only, never assertive ───── */
  function announce(msg) {
    var drawer = document.getElementById('nc-drawer');
    var live = (drawer && drawer.open && drawer.querySelector('[data-live]')) || document.getElementById('page-live');
    if (!live) return;
    live.textContent = '';
    window.setTimeout(function () { live.textContent = msg; }, 80);
  }

  /* ── 6. Toast — persistent until dismissed or replaced (SC 2.2.1) ─── */
  function toast(msg, opts) {
    opts = opts || {};
    document.querySelectorAll('.toast-host').forEach(function (h) { h.innerHTML = ''; });
    var drawer = document.getElementById('nc-drawer');
    var host = (drawer && drawer.open) ? drawer.querySelector('.toast-host') : document.getElementById('page-toast');
    if (!host) return;
    var danger = opts.tone === 'danger';
    host.innerHTML =
      '<aside class="toast' + (danger ? ' toast--danger' : '') + '" aria-label="Message">' +
        icon(danger ? 'i-warn' : 'i-check-circle', 'toast__icon') +
        '<p>' + esc(msg) + '</p>' +
        (opts.undo ? '<button type="button" class="btn btn--secondary btn--sm" data-toast-undo>Undo</button>' : '<span></span>') +
        '<button type="button" class="icon-btn" data-toast-close aria-label="Dismiss message">' + icon('i-close') + '</button>' +
      '</aside>';
    var undo = host.querySelector('[data-toast-undo]');
    if (undo) undo.addEventListener('click', function () { host.innerHTML = ''; opts.undo(); });
    host.querySelector('[data-toast-close]').addEventListener('click', function () {
      host.innerHTML = '';
      if (opts.afterClose) opts.afterClose();
    });
    announce(msg + (opts.undo ? ' Undo available.' : ''));
  }
  function clearToast() { document.querySelectorAll('.toast-host').forEach(function (h) { h.innerHTML = ''; }); }

  /* ── 7. Bell ──────────────────────────────────────────────────────── */
  function updateBell() {
    var n = unreadCount();
    document.querySelectorAll('[data-nc-bell]').forEach(function (bell) {
      var badge = bell.querySelector('.nc-bell__badge');
      if (n === 0) {
        badge.hidden = true;
        bell.setAttribute('aria-label', 'Notifications, none unread');
      } else {
        badge.hidden = false;
        badge.textContent = n > 99 ? '99+' : String(n);
        bell.setAttribute('aria-label', n > 99 ? 'Notifications, more than 99 unread' : 'Notifications, ' + n + ' unread');
      }
    });
    var drawer = document.getElementById('nc-drawer');
    if (drawer) {
      var head = drawer.querySelector('[data-nc-count]');
      if (head) head.textContent = n === 0 ? 'All caught up' : (n > 99 ? 'More than 99 unread' : n + ' unread');
      var tc = drawer.querySelector('[data-nc-tabcount]');
      if (tc) tc.textContent = n > 99 ? '99+' : String(n);
    }
  }

  /* ── 8. Drawer ────────────────────────────────────────────────────── */
  var D = { drawer: null, scrim: null, bell: null, filter: 'all', detailId: null, lastOpener: null,
            menuOwner: null, skipBellFocus: false, loaded: 0 };

  function drawerShell() {
    return '' +
      '<dialog class="nc-drawer" id="nc-drawer" aria-labelledby="nc-title">' +
        '<p class="sr-only" aria-live="polite" data-live></p>' +
        '<article class="nc-drawer__panel" aria-labelledby="nc-title">' +
        '<header class="nc-drawer__header">' +
          '<h2 id="nc-title" tabindex="-1">Notifications</h2>' +
          '<p class="nc-drawer__count" data-nc-count></p>' +
          '<button type="button" class="icon-btn" data-nc-close aria-label="Close notifications">' + icon('i-close', 'icon--lg') + '</button>' +
        '</header>' +
        '<nav class="nc-tabs" role="tablist" aria-label="Filter notifications" data-nc-tabs>' +
          '<button type="button" role="tab" id="nc-tab-all" aria-controls="nc-panel" aria-selected="true" data-filter="all">All</button>' +
          '<button type="button" role="tab" id="nc-tab-unread" aria-controls="nc-panel" aria-selected="false" tabindex="-1" data-filter="unread">Unread <span class="nc-tabs__count" data-nc-tabcount></span></button>' +
        '</nav>' +
        '<section class="nc-scroll" data-nc-listview>' +
          '<section role="tabpanel" id="nc-panel" aria-labelledby="nc-tab-all" data-nc-panel></section>' +
        '</section>' +
        '<section class="nc-detail" data-nc-detail aria-label="Notification detail" hidden></section>' +
        '<footer class="nc-drawer__footer" data-nc-footer>' +
          '<button type="button" class="btn btn--ghost" data-nc-markall>' + icon('i-check') + 'Mark all as read</button>' +
          '<a class="btn btn--secondary" href="notifications.html" data-nc-viewall>View all notifications</a>' +
        '</footer>' +
        '</article>' +
        '<menu class="nc-menu" role="menu" aria-label="Notification actions" data-nc-menu hidden>' +
          '<li role="none"><button type="button" role="menuitem" tabindex="-1" data-act="toggleread"></button></li>' +
          '<li role="none" data-p1><button type="button" role="menuitem" tabindex="-1" data-act="snooze-tomorrow">' + icon('i-clock') + 'Remind me tomorrow</button></li>' +
          '<li role="none" data-p1><button type="button" role="menuitem" tabindex="-1" data-act="snooze-week">' + icon('i-clock') + 'Remind me next week</button></li>' +
          '<li role="separator"></li>' +
          '<li role="none"><button type="button" role="menuitem" tabindex="-1" data-act="delete" data-danger>' + icon('i-trash') + 'Delete</button></li>' +
        '</menu>' +
        '<section class="toast-host" aria-label="Notification messages"></section>' +
      '</dialog>';
  }

  function itemHTML(n) {
    var e = ENTITY[n.entity];
    var unread = isUnread(n);
    return '' +
      '<li class="nc-item' + (unread ? ' is-unread' : '') + '" data-id="' + n.id + '">' +
        '<button type="button" class="nc-item__main" data-open>' +
          '<span class="sr-only">' + (unread ? 'Unread. ' : '') + '</span>' +
          '<span class="nc-item__dot" aria-hidden="true"></span>' +
          icon(e.icon, 'nc-item__icon') +
          '<span class="nc-item__text">' +
            '<strong class="nc-item__title">' + esc(n.title) + '</strong>' +
            '<span class="nc-item__preview">' + esc(n.preview) + '</span>' +
            '<span class="nc-item__meta">' +
              (n.priority === 1 ? '<span class="tag tag--action">Action needed</span>' : '') +
              '<span class="tag">' + e.label + '</span>' +
              '<time datetime="' + iso(n.at) + '">' + rel(n.at) + '</time>' +
            '</span>' +
          '</span>' +
        '</button>' +
        '<button type="button" class="icon-btn nc-item__menu" data-menu aria-haspopup="menu" aria-expanded="false" aria-label="More actions for: ' + esc(n.title) + '">' + icon('i-more') + '</button>' +
      '</li>';
  }

  function emptyHTML(kind) {
    if (kind === 'unread') {
      return '<section class="nc-empty" aria-labelledby="nc-empty-h">' + icon('i-check-circle') +
        '<h3 id="nc-empty-h" tabindex="-1">No unread notifications</h3>' +
        '<p><a href="#" data-goto-all>Switch to All</a> to see earlier ones.</p></section>';
    }
    return '<section class="nc-empty" aria-labelledby="nc-empty-h">' + icon('i-inbox') +
      '<h3 id="nc-empty-h" tabindex="-1">No notifications yet</h3>' +
      '<p>When something changes on your contracts or your company, it will show up here.</p></section>';
  }

  function visibleItems() {
    if (S.view === 'empty') return [];
    return DATA.filter(function (n) { return inDrawer(n) && (D.filter === 'all' || isUnread(n)); })
               .sort(function (a, b) { return b.at - a.at; });
  }

  function renderList(opts) {
    opts = opts || {};
    var panel = D.drawer.querySelector('[data-nc-panel]');
    var active = document.activeElement;
    var keep = active && active.closest && active.closest('.nc-item') ? { id: active.closest('.nc-item').getAttribute('data-id'), menu: active.hasAttribute('data-menu') } : null;

    panel.setAttribute('aria-labelledby', D.filter === 'all' ? 'nc-tab-all' : 'nc-tab-unread');
    var html = '';

    if (S.view === 'offline') {
      html += '<aside class="alert alert--warning alert--compact nc-banner" aria-labelledby="nc-off-h">' + icon('i-offline', 'alert__icon') +
        '<header class="alert__head"><h3 class="alert__title" id="nc-off-h">You\'re offline</h3></header><p class="alert__body">This list may be out of date. It refreshes when you reconnect.</p></aside>';
    }

    if (S.view === 'loading') {
      html += '<p class="sr-only">Loading notifications</p><ul class="nc-list" aria-hidden="true">' +
        [1, 2, 3].map(function () { return '<li class="nc-skel"><i></i><i></i><i></i><i></i></li>'; }).join('') + '</ul>';
      panel.innerHTML = html; return;
    }
    if (S.view === 'error') {
      html += '<aside class="alert alert--danger nc-banner" aria-labelledby="nc-err-h">' + icon('i-warn', 'alert__icon') +
        '<header class="alert__head"><h3 class="alert__title" id="nc-err-h">We couldn\'t load your notifications</h3></header>' +
        '<p class="alert__body">Check your connection and try again. The bell still works while you do.</p>' +
        '<p class="alert__actions"><button type="button" class="btn btn--secondary" data-nc-retry>Try again</button></p></aside>';
      panel.innerHTML = html; return;
    }

    var items = visibleItems();
    if (!items.length) {
      panel.innerHTML = html + emptyHTML(D.filter === 'unread' && S.view !== 'empty' ? 'unread' : 'all');
      return;
    }
    var groups = {};
    var order = [];
    items.forEach(function (n) { var g = group(n.at); if (!groups[g]) { groups[g] = []; order.push(g); } groups[g].push(n); });
    order.forEach(function (g, gi) {
      var hid = 'nc-g-' + gi;
      html += '<section aria-labelledby="' + hid + '"><h3 class="nc-group" id="' + hid + '">' + g + '</h3><ul class="nc-list">' +
        groups[g].map(itemHTML).join('') + '</ul></section>';
    });
    html += '<section class="nc-more" data-nc-more>' + (D.loaded
      ? '<p>That\'s everything from the last 90 days.</p><p><a href="notifications.html">See older notifications on the full page</a></p>'
      : '<button type="button" class="btn btn--secondary" data-nc-loadmore>Load more</button>') + '</section>';
    panel.innerHTML = html;

    if (opts.flash) {
      var f = panel.querySelector('.nc-item[data-id="' + opts.flash + '"]');
      if (f) f.classList.add('is-flash');
    }
    if (keep && D.drawer.contains(active) === false) {
      var li = panel.querySelector('.nc-item[data-id="' + keep.id + '"]');
      if (li) li.querySelector(keep.menu ? '[data-menu]' : '[data-open]').focus();
    }
  }

  function refresh(opts) { updateBell(); if (D.drawer && D.detailId === null) renderList(opts); if (window.__npRender) window.__npRender(); }

  function focusHeading(el) { if (!el) return; el.setAttribute('tabindex', '-1'); el.focus(); }

  function openDrawer() {
    var d = D.drawer;
    if (d.open) return;
    D.filter = D.filter || 'all';
    showList(false);
    renderList();
    updateBell();
    if (S.modal) { d.showModal(); }
    else { d.show(); D.scrim.hidden = false; }
    D.bell.setAttribute('aria-expanded', 'true');
    document.documentElement.setAttribute('data-nc-open', '');
    focusHeading(d.querySelector('#nc-title'));
  }

  function durationOf(name) {
    var v = getComputedStyle(document.documentElement).getPropertyValue(name).trim();
    var n = parseFloat(v) || 0;
    return /ms$/.test(v) ? n : n * 1000;
  }

  function closeDrawer(skipFocus) {
    var d = D.drawer;
    if (!d.open || d.classList.contains('is-closing')) return;
    D.skipBellFocus = !!skipFocus;
    closeMenu(false);
    d.classList.add('is-closing');
    window.setTimeout(function () { d.classList.remove('is-closing'); d.close(); }, durationOf('--duration-drawer-out'));
  }

  function onClosed() {
    D.scrim.hidden = true;
    D.bell.setAttribute('aria-expanded', 'false');
    document.documentElement.removeAttribute('data-nc-open');
    D.detailId = null;
    clearToast();
    if (!D.skipBellFocus) D.bell.focus();    // focus returns to the bell on every close path
    D.skipBellFocus = false;
  }

  /* Tabs — ARIA tabs pattern with roving tabindex */
  function selectTab(tab, focusIt) {
    var tabs = D.drawer.querySelectorAll('[role="tab"]');
    tabs.forEach(function (t) { var on = t === tab; t.setAttribute('aria-selected', String(on)); t.tabIndex = on ? 0 : -1; });
    D.filter = tab.getAttribute('data-filter');
    renderList();
    if (focusIt) tab.focus();
    var n = visibleItems().length;
    announce((D.filter === 'all' ? 'All' : 'Unread') + ': ' + plural(n, 'notification', 'notifications'));
  }

  /* List ↔ detail */
  function showList(restoreFocus) {
    var d = D.drawer;
    d.querySelector('[data-nc-detail]').hidden = true;
    d.querySelector('[data-nc-listview]').hidden = false;
    d.querySelector('[data-nc-tabs]').hidden = false;
    d.querySelector('[data-nc-footer]').hidden = false;
    var id = D.detailId;
    D.detailId = null;
    renderList();
    if (restoreFocus) {
      var li = id && d.querySelector('.nc-item[data-id="' + id + '"]');
      if (li) { li.querySelector('[data-open]').focus(); li.scrollIntoView({ block: 'nearest' }); }
      else d.querySelector('[role="tab"][aria-selected="true"]').focus();
    }
  }

  function linkHTML(l, cls) {
    return '<a class="' + cls + '" href="' + esc(l.href) + '" data-follow data-proto="' + (l.proto ? '1' : '0') + '">' + esc(l.label) +
      (cls.indexOf('link-arrow') > -1 ? icon('i-arrow', 'icon--sm') : '') + '</a>';
  }

  function showDetail(id) {
    var n = byId(id); if (!n) return;
    var d = D.drawer, e = ENTITY[n.entity];
    D.detailId = id;
    closeMenu(false);
    setRead(n, true);                         // read is earned here
    updateBell();
    if (window.__npRender) window.__npRender();

    var actions = '';
    if (n.stale) {
      actions = '<aside class="alert alert--info alert--compact" aria-labelledby="nc-stale-h">' + icon('i-info', 'alert__icon') +
        '<header class="alert__head"><h4 class="alert__title" id="nc-stale-h">This contract is no longer available.</h4></header>' +
        '<p class="alert__body">It may have been archived or your access changed. You can still delete this notification.</p></aside>';
    } else if (n.detail >= 2 && n.cta) {
      actions = '<p class="nc-detail__cta">' + linkHTML(n.cta, 'btn btn--primary') +
        (n.detail === 3 ? '<button type="button" class="btn btn--secondary" data-snooze-toggle aria-expanded="false" aria-controls="nc-snooze">' + icon('i-clock') + 'Remind me later</button>' : '') +
        '</p>' +
        (n.detail === 3 ? snoozeForm() : '') +
        (n.link ? '<p>' + linkHTML(n.link, 'link-arrow') + '</p>' : '');
    } else if (n.link) {
      actions = '<p>' + linkHTML(n.link, 'link-arrow') + '</p>';
    }

    var panel = d.querySelector('[data-nc-detail]');
    panel.innerHTML =
      '<button type="button" class="btn btn--ghost nc-detail__back" data-nc-back>' + icon('i-back') + 'Back to notifications</button>' +
      '<article aria-labelledby="nc-detail-title" data-id="' + n.id + '">' +
        '<header class="nc-detail__head">' +
          '<p class="nc-detail__tags">' + (n.priority === 1 ? '<span class="tag tag--action">Action needed</span>' : '') + '<span class="tag">' + e.label + '</span></p>' +
          '<h3 id="nc-detail-title" tabindex="-1">' + esc(n.title) + '</h3>' +
        '</header>' +
        '<ul class="nc-detail__meta">' +
          '<li>From ' + esc(n.actor) + '</li>' +
          '<li><time datetime="' + iso(n.at) + '">' + absolute(n.at) + '</time></li>' +
          (n.contract !== '—' ? '<li>Contract ' + esc(n.contract) + '</li>' : '') +
        '</ul>' +
        '<section class="nc-detail__body" aria-label="Message">' + n.body.map(function (p) { return '<p>' + esc(p) + '</p>'; }).join('') + '</section>' +
        actions +
        '<footer class="nc-detail__secondary">' +
          '<button type="button" class="btn btn--ghost btn--sm" data-detail-unread>' + icon('i-mail-unread') + 'Mark as unread</button>' +
          '<button type="button" class="btn btn--ghost btn--sm" data-detail-delete>' + icon('i-trash') + 'Delete</button>' +
        '</footer>' +
      '</article>';

    d.querySelector('[data-nc-listview]').hidden = true;
    d.querySelector('[data-nc-tabs]').hidden = true;
    d.querySelector('[data-nc-footer]').hidden = true;
    panel.hidden = false;
    panel.scrollTop = 0;
    focusHeading(panel.querySelector('#nc-detail-title'));
  }

  function snoozeForm() {
    return '<form class="nc-snooze" id="nc-snooze" data-snooze-form hidden>' +
      '<fieldset class="nc-snooze__set">' +
        '<legend>Remind me</legend>' +
        '<label class="choice"><input type="radio" name="nc-snooze-when" value="tomorrow" checked> Tomorrow at 9:00 AM</label>' +
        '<label class="choice"><input type="radio" name="nc-snooze-when" value="week"> Next week, Monday at 9:00 AM</label>' +
      '</fieldset>' +
      '<p class="nc-snooze__actions"><button type="submit" class="btn btn--primary">Set reminder</button>' +
      '<button type="button" class="btn btn--ghost" data-snooze-cancel>Cancel</button></p>' +
    '</form>';
  }

  /* Actions */
  function snoozeUntil(kind) {
    var t = new Date();
    if (kind === 'week') { t.setDate(t.getDate() + ((8 - t.getDay()) % 7 || 7)); }
    else { t.setDate(t.getDate() + 1); }
    t.setHours(9, 0, 0, 0);
    return t.getTime();
  }
  function snooze(n, kind, fromDetail) {
    var until = snoozeUntil(kind);
    S.snoozed[n.id] = until; save();
    var when = new Date(until).toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric' }) + ' at 9:00 AM';
    if (fromDetail) showList(false);
    refresh();
    focusAfterRemoval(null);
    toast('Reminder set for ' + when + '. It will come back as unread.', {
      undo: function () { delete S.snoozed[n.id]; save(); refresh({ flash: n.id }); focusItem(n.id); announce('Reminder cancelled.'); }
    });
  }

  function remove(n) {
    // Neighbour for focus: next row, else previous, else the empty heading.
    var rows = Array.prototype.slice.call(D.drawer.querySelectorAll('.nc-item'));
    var idx = rows.map(function (r) { return r.getAttribute('data-id'); }).indexOf(n.id);
    var next = rows[idx + 1] || rows[idx - 1] || null;
    var nextId = next ? next.getAttribute('data-id') : null;
    S.deleted[n.id] = Date.now(); save();
    if (D.detailId) showList(false);
    refresh();
    focusAfterRemoval(nextId);
    toast('Notification deleted. You can recover it from the full page for 30 days.', {
      undo: function () { delete S.deleted[n.id]; save(); refresh({ flash: n.id }); focusItem(n.id); announce('Delete undone.'); }
    });
  }

  function focusItem(id) {
    var li = D.drawer && D.drawer.querySelector('.nc-item[data-id="' + id + '"]');
    if (li) li.querySelector('[data-open]').focus();
  }
  function focusAfterRemoval(nextId) {
    var d = D.drawer;
    var li = nextId && d.querySelector('.nc-item[data-id="' + nextId + '"]');
    if (li) { li.querySelector('[data-open]').focus(); return; }
    var first = d.querySelector('.nc-item [data-open]');
    if (first) { first.focus(); return; }
    focusHeading(d.querySelector('#nc-empty-h'));
  }

  /* Row menu */
  function openMenu(btn) {
    var d = D.drawer, menu = d.querySelector('[data-nc-menu]');
    if (D.menuOwner === btn) { closeMenu(true); return; }
    closeMenu(false);
    var n = byId(btn.closest('.nc-item').getAttribute('data-id'));
    D.menuOwner = btn;
    var unread = isUnread(n);
    menu.querySelector('[data-act="toggleread"]').innerHTML = icon(unread ? 'i-mail-open' : 'i-mail-unread') + (unread ? 'Mark as read' : 'Mark as unread');
    menu.querySelectorAll('[data-p1]').forEach(function (li) { li.hidden = n.priority !== 1; });
    menu.hidden = false;
    btn.setAttribute('aria-expanded', 'true');
    var r = btn.getBoundingClientRect(), host = d.getBoundingClientRect();
    var top = r.bottom - host.top + 4;
    if (top + menu.offsetHeight > host.height - 16) top = r.top - host.top - menu.offsetHeight - 4;
    menu.style.top = Math.max(8, top) + 'px';
    menuItems()[0].focus();
  }
  function menuItems() {
    return Array.prototype.filter.call(D.drawer.querySelectorAll('[data-nc-menu] [role="menuitem"]'), function (b) { return !b.closest('li').hidden; });
  }
  function closeMenu(focusOwner) {
    if (!D.drawer) return;
    var menu = D.drawer.querySelector('[data-nc-menu]');
    if (menu.hidden) return;
    menu.hidden = true;
    if (D.menuOwner) {
      D.menuOwner.setAttribute('aria-expanded', 'false');
      if (focusOwner) D.menuOwner.focus();
    }
    D.menuOwner = null;
  }

  function handleEscape() {
    var menu = D.drawer.querySelector('[data-nc-menu]');
    if (!menu.hidden) { closeMenu(true); return; }
    var form = D.drawer.querySelector('[data-snooze-form]:not([hidden])');
    if (form) { toggleSnooze(false); return; }
    if (D.detailId) { showList(true); return; }   // Escape closes the detail first
    closeDrawer();
  }

  function toggleSnooze(open) {
    var form = D.drawer.querySelector('[data-snooze-form]');
    var btn = D.drawer.querySelector('[data-snooze-toggle]');
    if (!form || !btn) return;
    form.hidden = !open;
    btn.setAttribute('aria-expanded', String(open));
    if (open) form.querySelector('input:checked').focus(); else btn.focus();
  }

  /* Following a CTA or link: mark read, close, navigate. */
  function follow(a, e) {
    var n = byId(a.closest('[data-id]').getAttribute('data-id'));
    if (n) { setRead(n, true); updateBell(); }
    if (a.getAttribute('data-proto') !== '1') {
      e.preventDefault();
      closeDrawer();
      window.setTimeout(function () {
        toast('Prototype: this opens ' + a.getAttribute('href') + ' in the product. That page is not part of this prototype.');
      }, durationOf('--duration-drawer-out') + 20);
      return;
    }
    var url = new URL(a.getAttribute('href'), location.href);
    if (url.pathname === location.pathname && url.hash) {
      e.preventDefault();
      closeDrawer(true);
      window.setTimeout(function () {
        history.replaceState(null, '', url.hash);
        focusHashTarget();
      }, durationOf('--duration-drawer-out') + 20);
    }
    // Otherwise the browser navigates; state is already saved.
  }

  function initDrawer() {
    D.bell = document.querySelector('[data-nc-bell]');
    if (!D.bell) return;
    document.body.insertAdjacentHTML('beforeend', '<div class="nc-scrim" data-nc-scrim aria-hidden="true" hidden></div>' + drawerShell());
    // ↑ The scrim is the one element here with no semantic equivalent: it is
    //   decoration plus a click target, hidden from assistive technology.
    D.drawer = document.getElementById('nc-drawer');
    D.scrim = document.querySelector('[data-nc-scrim]');
    var d = D.drawer;

    D.bell.addEventListener('click', function () { if (d.open) closeDrawer(); else openDrawer(); });
    D.scrim.addEventListener('click', function () { closeDrawer(); });
    d.addEventListener('close', onClosed);

    // Modal mode: Escape arrives as `cancel`; route it through the same rules.
    d.addEventListener('cancel', function (e) { e.preventDefault(); handleEscape(); });
    // Modal mode: a click on ::backdrop targets the dialog itself.
    d.addEventListener('click', function (e) {
      if (e.target !== d || !S.modal) return;
      var r = d.getBoundingClientRect();
      if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) closeDrawer();
    });
    // Non-modal mode: the platform does nothing for Escape, so we do.
    document.addEventListener('keydown', function (e) {
      if (e.key !== 'Escape' || !d.open || S.modal) return;
      if (document.querySelector('dialog.confirm[open]')) return;
      e.preventDefault();
      handleEscape();
    });

    d.addEventListener('click', function (e) {
      var t = e.target.closest('button, a');
      if (!t || !d.contains(t)) {
        if (!e.target.closest('[data-nc-menu]')) closeMenu(false);
        return;
      }
      if (!t.closest('[data-nc-menu]') && !t.hasAttribute('data-menu')) closeMenu(false);

      if (t.hasAttribute('data-nc-close')) closeDrawer();
      else if (t.getAttribute('role') === 'tab') selectTab(t, false);
      else if (t.hasAttribute('data-open')) { D.lastOpener = t; showDetail(t.closest('.nc-item').getAttribute('data-id')); }
      else if (t.hasAttribute('data-menu')) openMenu(t);
      else if (t.hasAttribute('data-nc-back')) showList(true);
      else if (t.hasAttribute('data-follow')) follow(t, e);
      else if (t.hasAttribute('data-goto-all')) { e.preventDefault(); selectTab(d.querySelector('#nc-tab-all'), true); }
      else if (t.hasAttribute('data-snooze-toggle')) toggleSnooze(t.getAttribute('aria-expanded') !== 'true');
      else if (t.hasAttribute('data-snooze-cancel')) toggleSnooze(false);
      else if (t.hasAttribute('data-detail-unread')) {
        var n1 = byId(D.detailId); setRead(n1, false); showList(true); refresh(); focusItem(n1.id); announce('Marked as unread.');
      }
      else if (t.hasAttribute('data-detail-delete')) remove(byId(D.detailId));
      else if (t.hasAttribute('data-nc-markall')) markAll();
      else if (t.hasAttribute('data-nc-loadmore')) loadMore(t);
      else if (t.hasAttribute('data-nc-retry')) { S.view = 'live'; save(); syncControls(); renderList(); announce('Notifications loaded.'); var f = d.querySelector('.nc-item [data-open]'); if (f) f.focus(); }
      else if (t.getAttribute('role') === 'menuitem') menuAction(t.getAttribute('data-act'));
    });

    d.addEventListener('submit', function (e) {
      if (!e.target.hasAttribute('data-snooze-form')) return;
      e.preventDefault();
      var kind = e.target.querySelector('input:checked').value;
      snooze(byId(D.detailId), kind, true);
    });

    d.addEventListener('keydown', function (e) {
      var t = e.target;
      if (t.getAttribute('role') === 'tab') {
        var tabs = Array.prototype.slice.call(d.querySelectorAll('[role="tab"]'));
        var i = tabs.indexOf(t), next = null;
        if (e.key === 'ArrowRight') next = tabs[(i + 1) % tabs.length];
        else if (e.key === 'ArrowLeft') next = tabs[(i - 1 + tabs.length) % tabs.length];
        else if (e.key === 'Home') next = tabs[0];
        else if (e.key === 'End') next = tabs[tabs.length - 1];
        if (next) { e.preventDefault(); selectTab(next, true); }
      }
      if (t.getAttribute('role') === 'menuitem') {
        var items = menuItems(), j = items.indexOf(t), to = null;
        if (e.key === 'ArrowDown') to = items[(j + 1) % items.length];
        else if (e.key === 'ArrowUp') to = items[(j - 1 + items.length) % items.length];
        else if (e.key === 'Home') to = items[0];
        else if (e.key === 'End') to = items[items.length - 1];
        else if (e.key === 'Tab') closeMenu(false);
        if (to) { e.preventDefault(); to.focus(); }
      }
    });

    document.addEventListener('click', function (e) {
      if (!d.contains(e.target)) closeMenu(false);
    });

    if (/[?&]drawer=open/.test(location.search)) openDrawer();
  }

  function menuAction(act) {
    var owner = D.menuOwner;
    var n = owner && byId(owner.closest('.nc-item').getAttribute('data-id'));
    closeMenu(false);
    if (!n) return;
    if (act === 'toggleread') {
      var was = isUnread(n);
      setRead(n, was);
      refresh();
      focusItem(n.id);
      announce(was ? 'Marked as read.' : 'Marked as unread.');
    } else if (act === 'snooze-tomorrow') snooze(n, 'tomorrow');
    else if (act === 'snooze-week') snooze(n, 'week');
    else if (act === 'delete') remove(n);
  }

  function markAll() {
    var targets = DATA.filter(function (n) { return inDrawer(n) && isUnread(n); });
    if (!targets.length && !S.backlog) { announce('Nothing to mark as read.'); return; }
    var backlog = S.backlog;
    targets.forEach(function (n) { S.read[n.id] = true; });
    S.backlog = 0; save();
    refresh();
    syncControls();
    var total = targets.length + backlog;
    toast(plural(total, 'notification', 'notifications') + ' marked as read.', {
      undo: function () { targets.forEach(function (n) { S.read[n.id] = false; }); S.backlog = backlog; save(); refresh(); syncControls(); announce('Undone. ' + plural(total, 'notification is', 'notifications are') + ' unread again.'); }
    });
  }

  function loadMore(btn) {
    btn.disabled = true;
    btn.innerHTML = '<span class="spinner" aria-hidden="true"></span>Loading…';
    announce('Loading more notifications.');
    window.setTimeout(function () {
      D.loaded = 1;
      var more = D.drawer.querySelector('[data-nc-more]');
      more.innerHTML = '<p>That\'s everything from the last 90 days.</p><p><a href="notifications.html">See older notifications on the full page</a></p>';
      announce('No more notifications in the last 90 days.');
      more.querySelector('a').focus();
    }, 900);
  }

  /* ── 9. Page alerts ───────────────────────────────────────────────── */
  function focusHashTarget() {
    if (!location.hash) return;
    var el = document.getElementById(location.hash.slice(1));
    if (!el) return;
    el.setAttribute('tabindex', '-1');
    el.scrollIntoView({ block: 'start', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
    el.focus({ preventScroll: true });
  }

  function initAlerts() {
    var region = document.querySelector('[data-attention]');
    if (!region) return;
    Object.keys(S.dismissedAlerts).forEach(function (id) {
      var a = document.getElementById(id); if (a) a.closest('li').remove();
    });
    function count() {
      var n = region.querySelectorAll('.attention__list > li').length;
      var c = region.querySelector('[data-attention-count]');
      if (c) c.textContent = plural(n, 'item', 'items');
      region.hidden = n === 0;
    }
    count();
    // Content rule: alert body copy is 64 characters or fewer. Warn, never clip.
    region.querySelectorAll('.alert__body').forEach(function (b) {
      var len = b.textContent.trim().length;
      if (len > 64) console.warn('Alert body is ' + len + ' characters; the limit is 64:', b.closest('.alert').id);
    });
    region.addEventListener('click', function (e) {
      var b = e.target.closest('[data-alert-dismiss]');
      if (!b) return;
      var li = b.closest('li');
      var next = li.nextElementSibling || li.previousElementSibling;
      S.dismissedAlerts[b.closest('.alert').id] = true; save();
      li.remove();
      count();
      announce('Alert dismissed.');
      if (next) { next.querySelector('.alert').setAttribute('tabindex', '-1'); next.querySelector('.alert').focus(); }
      else focusHeading(document.querySelector('h1'));
    });
  }

  /* ── 10. Sidebar ──────────────────────────────────────────────────── */
  function initSidebar() {
    document.querySelectorAll('[data-nav-toggle]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var open = btn.getAttribute('aria-expanded') !== 'true';
        btn.setAttribute('aria-expanded', String(open));
        document.getElementById(btn.getAttribute('aria-controls')).hidden = !open;
        var g = btn.closest('.side-nav__group');
        if (g) { if (open) g.setAttribute('data-open', ''); else g.removeAttribute('data-open'); }
      });
    });
    var menuBtn = document.querySelector('[data-sidebar-toggle]');
    var side = document.getElementById('app-sidebar');
    if (!menuBtn || !side) return;
    function set(open) {
      menuBtn.setAttribute('aria-expanded', String(open));
      menuBtn.setAttribute('aria-label', open ? 'Close navigation' : 'Open navigation');
      if (open) { side.setAttribute('data-open', ''); var f = side.querySelector('a, button'); if (f) f.focus(); }
      else side.removeAttribute('data-open');
    }
    menuBtn.addEventListener('click', function () { set(menuBtn.getAttribute('aria-expanded') !== 'true'); });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && side.hasAttribute('data-open')) { set(false); menuBtn.focus(); }
    });
  }

  /* ── 11. Prototype controls (scaffolding, not product) ────────────── */
  function initControls() {
    if (document.body.hasAttribute('data-no-controls')) return;
    var hasDrawer = !!D.drawer;
    document.body.insertAdjacentHTML('beforeend',
      '<aside class="proto" aria-label="Prototype controls">' +
        '<details><summary>' + icon('i-settings') + 'Prototype controls</summary>' +
        '<form data-proto-form>' +
          '<fieldset><legend>Mode</legend>' +
            '<label class="choice"><input type="radio" name="p-mode" value="dark"> Dark</label>' +
            '<label class="choice"><input type="radio" name="p-mode" value="light"> Light</label>' +
          '</fieldset>' +
          (document.querySelector('[data-attention]') ?
          '<fieldset><legend>Alert width</legend>' +
            '<label class="choice"><input type="radio" name="p-alerts" value="33"> One third, compact</label>' +
            '<label class="choice"><input type="radio" name="p-alerts" value="25"> One quarter, compact</label>' +
            '<label class="choice"><input type="radio" name="p-alerts" value="full"> Full width</label>' +
          '</fieldset>' : '') +
          (hasDrawer ?
          '<fieldset><legend>Drawer behaviour</legend>' +
            '<label class="choice"><input type="radio" name="p-modal" value="0"> Non-modal (UX v2)</label>' +
            '<label class="choice"><input type="radio" name="p-modal" value="1"> Modal (Decision 15-1)</label>' +
            '<p class="proto__hint">Modal makes this panel inert while the drawer is open.</p>' +
          '</fieldset>' +
          '<p class="field"><label for="p-view">Drawer state</label>' +
            '<select id="p-view" class="select" name="p-view">' +
              '<option value="live">Notifications</option><option value="empty">Empty — no notifications yet</option>' +
              '<option value="loading">Loading — first open</option><option value="error">Could not load</option>' +
              '<option value="offline">Offline</option></select></p>' +
          '<button type="button" class="btn btn--secondary" data-p-arrive>Simulate a new notification</button>' +
          '<button type="button" class="btn btn--secondary" data-p-backlog></button>' +
          '<button type="button" class="btn btn--secondary" data-p-unsnooze>Return snoozed reminders now</button>' : '') +
          '<button type="button" class="btn btn--ghost" data-p-reset>Reset prototype data</button>' +
        '</form></details>' +
      '</aside>');

    var form = document.querySelector('[data-proto-form]');
    form.addEventListener('change', function (e) {
      var t = e.target;
      if (t.name === 'p-mode') { S.mode = t.value; applyMode(); }
      if (t.name === 'p-alerts') { S.alertLayout = t.value; applyMode(); }
      if (t.name === 'p-modal') { S.modal = t.value === '1'; if (D.drawer && D.drawer.open) { closeDrawer(true); } }
      if (t.name === 'p-view') { S.view = t.value; D.loaded = 0; if (D.drawer && D.drawer.open && !D.detailId) renderList(); }
      save();
    });
    form.addEventListener('click', function (e) {
      var b = e.target.closest('button'); if (!b) return;
      if (b.hasAttribute('data-p-arrive')) {
        if (S.arrived) { announce('No further notifications to simulate.'); toast('No further notifications to simulate. Reset the prototype data to try again.'); return; }
        S.arrived = true; save();
        refresh({ flash: 'n00' });
        announce('1 new notification');   // debounced, once — never one per item
      }
      if (b.hasAttribute('data-p-backlog')) { S.backlog = S.backlog ? 0 : 121; save(); refresh(); syncControls(); }
      if (b.hasAttribute('data-p-unsnooze')) {
        var n = 0; Object.keys(S.snoozed).forEach(function (id) { S.read[id] = false; n++; });
        S.snoozed = {}; save(); refresh();
        announce(n ? plural(n, 'reminder', 'reminders') + ' returned as unread.' : 'No reminders are set.');
      }
      if (b.hasAttribute('data-p-reset')) {
        try { window.sessionStorage.removeItem(KEY); } catch (err) { /* ignore */ }
        location.href = location.pathname;
      }
    });
    syncControls();
  }
  function syncControls() {
    var form = document.querySelector('[data-proto-form]'); if (!form) return;
    form.querySelectorAll('[name="p-mode"]').forEach(function (r) { r.checked = r.value === S.mode; });
    form.querySelectorAll('[name="p-alerts"]').forEach(function (r) { r.checked = r.value === S.alertLayout; });
    form.querySelectorAll('[name="p-modal"]').forEach(function (r) { r.checked = (r.value === '1') === S.modal; });
    var v = form.querySelector('#p-view'); if (v) v.value = S.view;
    var bl = form.querySelector('[data-p-backlog]'); if (bl) bl.textContent = S.backlog ? 'Clear the unread backlog' : 'Add a 121-item unread backlog (99+)';
  }
  function applyMode() {
    document.documentElement.setAttribute('data-mode', S.mode);
    document.documentElement.setAttribute('data-alert-layout', S.alertLayout);
  }

  /* ── 12. /notifications full page ─────────────────────────────────── */
  function initFullPage() {
    var root = document.querySelector('[data-np]');
    if (!root) return;
    var PER = 8;
    var P = { page: 1, q: '', entity: 'all', priority: 'all', status: 'all', range: 'all', selected: {} };
    var tbody = root.querySelector('tbody');
    var bar = root.querySelector('[data-np-bulk]');
    var allBox = root.querySelector('[data-np-all]');
    var confirmDlg = document.getElementById('np-confirm');

    function statusOf(n) {
      if (isDeleted(n)) return 'deleted';
      if (isSnoozed(n)) return 'snoozed';
      return isUnread(n) ? 'unread' : 'read';
    }
    function rows() {
      var q = P.q.trim().toLowerCase();
      var maxAge = { '7': 7 * DAY, '30': 30 * DAY, '90': 90 * DAY }[P.range] || Infinity;
      return DATA.filter(function (n) {
        if (!isPresent(n)) return false;
        var st = statusOf(n);
        if (P.status === 'all' && st === 'deleted') return false;
        if (P.status !== 'all' && st !== P.status) return false;
        if (P.entity !== 'all' && n.entity !== P.entity) return false;
        if (P.priority !== 'all' && String(n.priority) !== P.priority) return false;
        if (NOW - n.at > maxAge) return false;
        if (q && (n.title + ' ' + n.preview + ' ' + n.contract).toLowerCase().indexOf(q) === -1) return false;
        return true;
      }).sort(function (a, b) { return b.at - a.at; });
    }
    function statusCell(n) {
      var st = statusOf(n);
      if (st === 'deleted') return '<span class="tag tag--danger">Deleted</span> <span class="nc-time">Recoverable until ' + new Date(S.deleted[n.id] + 30 * DAY).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }) + '</span>';
      if (st === 'snoozed') return '<span class="tag tag--info">' + icon('i-clock', 'icon--sm') + 'Reminder</span> <span class="nc-time">' + new Date(S.snoozed[n.id]).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' }) + '</span>';
      return st === 'unread' ? '<strong>Unread</strong>' : 'Read';
    }

    function render() {
      var list = rows();
      var pages = Math.max(1, Math.ceil(list.length / PER));
      if (P.page > pages) P.page = pages;
      var slice = list.slice((P.page - 1) * PER, P.page * PER);
      tbody.innerHTML = slice.length ? slice.map(function (n) {
        var e = ENTITY[n.entity], sel = !!P.selected[n.id], unread = statusOf(n) === 'unread';
        var target = n.cta || n.link;
        return '<tr class="' + (unread ? 'is-unread ' : '') + (sel ? 'is-selected' : '') + '" data-id="' + n.id + '">' +
          '<td class="col-check"><label class="check"><input type="checkbox" data-np-row ' + (sel ? 'checked' : '') + '><span class="sr-only">Select: ' + esc(n.title) + '</span></label></td>' +
          '<th scope="row"><span class="np-title-cell">' +
            (unread ? '<span class="unread-mark">Unread</span>' : '') +
            '<a class="np-title" href="' + esc(target.href) + '" data-follow data-proto="' + (target.proto ? '1' : '0') + '">' + esc(n.title) + '</a>' +
            '<span class="np-tags">' + (n.priority === 1 ? '<span class="tag tag--action">Action needed</span>' : '') + '<span class="tag">' + e.label + '</span></span>' +
          '</span></th>' +
          '<td>' + esc(n.contract) + '</td>' +
          '<td>' + PRIORITY[n.priority] + '</td>' +
          '<td><time datetime="' + iso(n.at) + '">' + rel(n.at) + '</time></td>' +
          '<td>' + statusCell(n) + '</td>' +
        '</tr>';
      }).join('') : '<tr><td colspan="6"><section class="nc-empty" aria-labelledby="np-empty-h">' + icon('i-search') +
        '<h3 id="np-empty-h">No notifications match</h3><p>Try a different search or clear the filters.</p>' +
        '<button type="button" class="btn btn--secondary" data-np-clear>Clear filters</button></section></td></tr>';

      var unreadN = DATA.filter(function (n) { return isPresent(n) && statusOf(n) === 'unread'; }).length;
      root.querySelector('[data-np-summary]').textContent = list.length
        ? 'Showing ' + ((P.page - 1) * PER + 1) + '–' + Math.min(P.page * PER, list.length) + ' of ' + plural(list.length, 'notification', 'notifications') + ' · ' + unreadN + ' unread'
        : 'No notifications match · ' + unreadN + ' unread';

      // Bulk bar
      var ids = Object.keys(P.selected).filter(function (id) { return P.selected[id]; });
      bar.querySelector('[data-np-count]').textContent = ids.length ? plural(ids.length, 'notification selected', 'notifications selected') : 'Select notifications to act on several at once';
      var deletedView = P.status === 'deleted';
      bar.querySelectorAll('[data-bulk]').forEach(function (b) {
        var kind = b.getAttribute('data-bulk');
        b.hidden = deletedView ? kind !== 'restore' : kind === 'restore';
        b.disabled = ids.length === 0;
      });
      var onPage = slice.map(function (n) { return n.id; });
      var selOnPage = onPage.filter(function (id) { return P.selected[id]; }).length;
      allBox.checked = onPage.length > 0 && selOnPage === onPage.length;
      allBox.indeterminate = selOnPage > 0 && selOnPage < onPage.length;
      allBox.disabled = onPage.length === 0;

      // Pager
      var pager = root.querySelector('[data-np-pager]');
      var html = '<p>Page ' + P.page + ' of ' + pages + '</p><ul>';
      html += '<li><button type="button" class="btn btn--secondary btn--sm" data-page="' + (P.page - 1) + '" ' + (P.page === 1 ? 'disabled' : '') + '>Previous</button></li>';
      for (var i = 1; i <= pages; i++) html += '<li><button type="button" class="btn btn--secondary btn--sm" data-page="' + i + '" ' + (i === P.page ? 'aria-current="page"' : '') + ' aria-label="Page ' + i + '">' + i + '</button></li>';
      html += '<li><button type="button" class="btn btn--secondary btn--sm" data-page="' + (P.page + 1) + '" ' + (P.page === pages ? 'disabled' : '') + '>Next</button></li></ul>';
      pager.innerHTML = html;
    }
    window.__npRender = render;

    var form = root.querySelector('[data-np-filters]');
    var debounce;
    form.addEventListener('input', function (e) {
      var t = e.target;
      P[t.getAttribute('data-np-key')] = t.value;
      P.page = 1;
      render();
      window.clearTimeout(debounce);
      debounce = window.setTimeout(function () { var n = rows().length; announce(n ? plural(n, 'notification', 'notifications') + ' found.' : 'No notifications match.'); }, 600);
    });
    form.addEventListener('submit', function (e) { e.preventDefault(); });

    allBox.addEventListener('change', function () {
      var list = rows().slice((P.page - 1) * PER, P.page * PER);
      list.forEach(function (n) { P.selected[n.id] = allBox.checked; });
      render();
      announce(allBox.checked ? plural(list.length, 'notification', 'notifications') + ' on this page selected.' : 'Selection cleared on this page.');
    });

    tbody.addEventListener('change', function (e) {
      if (!e.target.hasAttribute('data-np-row')) return;
      var id = e.target.closest('tr').getAttribute('data-id');
      P.selected[id] = e.target.checked;
      render();
      var box = tbody.querySelector('tr[data-id="' + id + '"] [data-np-row]'); if (box) box.focus();
    });

    root.addEventListener('click', function (e) {
      var t = e.target.closest('button, a'); if (!t) return;
      if (t.hasAttribute('data-page')) { P.page = +t.getAttribute('data-page'); render(); root.querySelector('caption').scrollIntoView({ block: 'nearest' }); var cur = root.querySelector('[data-np-pager] [aria-current]'); if (cur) cur.focus(); announce('Page ' + P.page); }
      if (t.hasAttribute('data-np-clear')) {
        form.reset(); P.q = ''; P.entity = P.priority = P.status = P.range = 'all'; P.page = 1; render(); form.querySelector('input').focus();
      }
      if (t.hasAttribute('data-follow') && t.closest('[data-np]')) {
        var n = byId(t.closest('tr').getAttribute('data-id'));
        setRead(n, true); updateBell();
        if (t.getAttribute('data-proto') !== '1') {
          e.preventDefault(); render();
          toast('Prototype: this opens ' + t.getAttribute('href') + ' in the product. That page is not part of this prototype.');
        }
      }
      var kind = t.getAttribute('data-bulk');
      if (!kind) return;
      var ids = Object.keys(P.selected).filter(function (id) { return P.selected[id]; });
      if (!ids.length) return;
      if (kind === 'read' || kind === 'unread') {
        var prev = {};
        ids.forEach(function (id) { prev[id] = isUnread(byId(id)); S.read[id] = kind === 'read'; });
        save(); P.selected = {}; refresh();
        toast(plural(ids.length, 'notification', 'notifications') + ' marked as ' + kind + '.', {
          undo: function () { ids.forEach(function (id) { S.read[id] = !prev[id]; }); save(); refresh(); announce('Undone.'); }
        });
      }
      if (kind === 'restore') {
        ids.forEach(function (id) { delete S.deleted[id]; }); save(); P.selected = {}; refresh();
        toast(plural(ids.length, 'notification', 'notifications') + ' restored.');
      }
      if (kind === 'delete') {
        confirmDlg.querySelector('[data-confirm-title]').textContent = 'Delete ' + plural(ids.length, 'notification', 'notifications') + '?';
        confirmDlg.returnValue = '';
        confirmDlg.showModal();     // the one surface that genuinely takes over
        confirmDlg.querySelector('[data-confirm-cancel]').focus();
        confirmDlg.onclose = function () {
          if (confirmDlg.returnValue !== 'delete') { t.focus(); return; }
          var at = Date.now();
          ids.forEach(function (id) { S.deleted[id] = at; }); save(); P.selected = {}; refresh();
          root.querySelector('[data-np-summary]').focus();
          toast(plural(ids.length, 'notification', 'notifications') + ' deleted. Find them under Status: Deleted for 30 days.', {
            undo: function () { ids.forEach(function (id) { delete S.deleted[id]; }); save(); refresh(); announce('Delete undone.'); }
          });
        };
      }
    });
    if (confirmDlg) confirmDlg.querySelector('[data-confirm-cancel]').addEventListener('click', function () { confirmDlg.close(''); });

    render();
  }

  /* ── 13. Boot ─────────────────────────────────────────────────────── */
  applyMode();
  document.addEventListener('DOMContentLoaded', function () {
    document.body.insertAdjacentHTML('afterbegin', SPRITE);
    if (!document.getElementById('page-live')) document.body.insertAdjacentHTML('beforeend', '<p class="sr-only" aria-live="polite" id="page-live"></p>');
    if (!document.getElementById('page-toast')) document.body.insertAdjacentHTML('beforeend', '<section class="toast-host" id="page-toast" aria-label="Page messages"></section>');
    initSidebar();
    initDrawer();
    initAlerts();
    initFullPage();
    initControls();
    updateBell();
    if (location.hash) window.setTimeout(focusHashTarget, 60);
  });
})();
