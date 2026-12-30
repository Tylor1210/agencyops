/**
 * components.js — Agency Ops UI Component Renderers
 * All functions return HTML strings for innerHTML injection.
 */

// ── Utilities ─────────────────────────────────────────────────────────────────

function fmtDate(ts) {
  if (!ts) return 'N/A';
  return new Date(ts).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

function fmtDateTime(ts) {
  if (!ts) return 'N/A';
  return new Date(ts).toLocaleString('en-US', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
}

function fmtTime(t) {
  if (!t) return 'N/A';
  const [h, m] = t.split(':').map(Number);
  const ampm = h >= 12 ? 'PM' : 'AM';
  const hr = h % 12 || 12;
  return `${hr}:${String(m).padStart(2,'0')} ${ampm}`;
}

function initials(name) {
  if (!name) return '?';
  return name.split(' ').map(n => n[0]).join('').slice(0,2).toUpperCase();
}

function safeStatus(value) {
  return ['ADMIN', 'CREATOR', 'ASSIGNED', 'UNASSIGNED', 'PAUSED', 'PENDING', 'IN_PROGRESS', 'COMPLETED'].includes(value)
    ? value : 'UNKNOWN';
}

function statusBadge(status) {
  const label = safeStatus(status);
  const cls = label.toLowerCase().replace('_','-');
  return `<span class="badge badge-${cls}">${label}</span>`;
}

function safeLink(value) {
  try {
    const url = new URL(value);
    if (['http:', 'https:'].includes(url.protocol)) return escHtml(url.href);
  } catch { /* Invalid stored link */ }
  return '#';
}

function pipelineChip(type) {
  if (!type) return '';
  const map = {
    'INTERVAL_SCHEDULED': { cls: 'interval',  label: '⏱ Scheduled' },
    'EVENT_DRIVEN':       { cls: 'event',     label: '⚡ Manual Trigger' },
    'SOCIAL_MONITOR':     { cls: 'social',    label: '📱 Social Monitor' },
  };
  const { cls, label } = map[type] || { cls: 'event', label: type };
  return `<span class="pipeline-chip ${cls}">${label}</span>`;
}

function avatarColor(name) {
  const colors = [
    'linear-gradient(135deg,#7c5cfc,#5b21b6)',
    'linear-gradient(135deg,#10b981,#065f46)',
    'linear-gradient(135deg,#f59e0b,#92400e)',
    'linear-gradient(135deg,#38bdf8,#0c4a6e)',
    'linear-gradient(135deg,#ef4444,#7f1d1d)',
  ];
  let h = 0;
  for (const c of (name || '')) h += c.charCodeAt(0);
  return colors[h % colors.length];
}

// ── Parse Markdown Checklist ──────────────────────────────────────────────────

function parseChecklist(markdown) {
  if (!markdown) return [];
  return markdown
    .split('\n')
    .filter(l => l.trim().startsWith('- [ ]') || l.trim().startsWith('- [x]'))
    .map((l, i) => ({
      id: i,
      done: l.trim().startsWith('- [x]'),
      text: l.replace(/^- \[[ x]\] /, '').trim(),
    }));
}

// ── Stat Cards ────────────────────────────────────────────────────────────────

function renderStatCard(icon, value, label, colorClass) {
  return `
    <div class="stat-card">
      <div class="stat-icon ${colorClass}">${icon}</div>
      <div class="stat-value">${value}</div>
      <div class="stat-label">${label}</div>
    </div>
  `;
}

// ── Asset Library Components ──────────────────────────────────────────────────

const CATEGORY_META = {
  SPOTIFY:  { icon: '🎵', color: 'rgba(30,215,96,0.12)',  text: '#1ed760' },
  NEWS:     { icon: '📰', color: 'rgba(56,189,248,0.12)',  text: '#38bdf8' },
  SPECIALS: { icon: '🍽️', color: 'rgba(245,158,11,0.12)', text: '#f59e0b' },
  CMS:      { icon: '🖥️', color: 'rgba(124,92,252,0.12)', text: '#9f80ff' },
  IMAGE:    { icon: '🖼️', color: 'rgba(239,68,68,0.12)',  text: '#f87171' },
  GENERAL:  { icon: '🔗', color: 'rgba(100,100,130,0.15)','text': '#8b8fad' },
};

function categoryMeta(cat) {
  return CATEGORY_META[(cat || '').toUpperCase()] || CATEGORY_META.GENERAL;
}

function renderAssetCard(a, canDelete) {
  const meta = categoryMeta(a.category);
  const isImage = a.asset_type === 'IMAGE';
  const scopeLabel = a.agency_id ? escHtml(a.agency_name || 'Agency') : 'Global';
  const addedBy = a.added_by_name ? `Added by ${escHtml(a.added_by_name)}` : '';

  return `
    <div class="asset-card" id="asset-${a.id}">
      <div class="asset-icon" style="background:${meta.color};color:${meta.text}">${meta.icon}</div>
      <div class="asset-info">
        <div class="asset-label">${escHtml(a.label)}</div>
        <a class="asset-url" href="${safeLink(a.url)}" target="_blank" rel="noopener">${escHtml(a.url)}</a>
        ${a.notes ? `<div class="asset-notes">${escHtml(a.notes)}</div>` : ''}
        <div class="asset-meta">
          <span class="asset-cat-tag" style="background:${meta.color};color:${meta.text}">${escHtml(a.category || 'GENERAL')}</span>
          <span>${isImage ? 'Image' : 'Link'}</span>
          <span>${scopeLabel}</span>
          ${addedBy ? `<span>${addedBy}</span>` : ''}
        </div>
      </div>
      <div style="display:flex;gap:6px;flex-shrink:0">
        ${isImage ? `<a href="${safeLink(a.url)}" target="_blank" rel="noopener" class="btn btn-secondary btn-sm">View</a>` : ''}
        <button class="btn btn-secondary btn-sm" data-copy="${escHtml(a.url)}" onclick="navigator.clipboard.writeText(this.dataset.copy)" title="Copy URL">Copy</button>
        ${canDelete ? `<button class="btn btn-danger btn-sm" onclick="App.deleteAsset(${a.id})">Delete</button>` : ''}
      </div>
    </div>
  `;
}

function renderAddAssetModal(agencyId, agencyName) {
  const scopeLabel = agencyId ? `Agency: ${escHtml(agencyName)}` : 'Global Library';
  const categories = Object.keys(CATEGORY_META);
  return `
    <div class="modal-overlay" id="add-asset-modal" onclick="if(event.target===this)Components.closeModal('add-asset-modal')">
      <div class="modal">
        <div class="modal-header">
          <h3>Add Asset to ${scopeLabel}</h3>
          <button class="modal-close" onclick="Components.closeModal('add-asset-modal')">✕</button>
        </div>
        <div class="modal-body">
          <div class="form-group">
            <label class="form-label">Label *</label>
            <input class="form-input" id="aa-label" placeholder="e.g. Spotify Page, Weekly Specials URL" />
          </div>
          <div class="form-group">
            <label class="form-label">URL *</label>
            <input class="form-input" id="aa-url" placeholder="https://..." />
          </div>
          <div class="form-grid">
            <div class="form-group">
              <label class="form-label">Type</label>
              <select class="form-select" id="aa-type">
                <option value="LINK">Link (website / page)</option>
                <option value="IMAGE">Image (direct image URL)</option>
              </select>
            </div>
            <div class="form-group">
              <label class="form-label">Category</label>
              <select class="form-select" id="aa-category">
                ${categories.map(c => `<option value="${c}">${CATEGORY_META[c].icon} ${c}</option>`).join('')}
              </select>
            </div>
          </div>
          <div class="form-group">
            <label class="form-label">Notes (optional)</label>
            <input class="form-input" id="aa-notes" placeholder="What is this used for?" />
          </div>
          <input type="hidden" id="aa-agency-id" value="${agencyId || ''}" />
        </div>
        <div class="modal-footer">
          <button class="btn btn-secondary" onclick="Components.closeModal('add-asset-modal')">Cancel</button>
          <button class="btn btn-primary" onclick="App.submitAddAsset()">Add Asset</button>
        </div>
      </div>
    </div>
  `;
}

// ── Service Request Card (formerly Bundle Card) ───────────────────────────────

function renderServiceRequestCard(sr, role, creators) {
  const profileCount = (sr.sub_profiles || []).length;
  const ruleCount    = (sr.routine_rules || []).length;
  const _creators    = creators || window._cachedCreators || [];
  const creatorList  = _creators.filter(c => c.role === 'CREATOR');

  const scheduleHtml = sr.preferred_execution_day
    ? `<span class="meta-item">📅 ${sr.preferred_execution_day} ${fmtTime(sr.preferred_execution_time)}</span>`
    : '';

  // ── Unified inline assign / reassign dropdown (ADMIN only) ──
  const assignLabel  = sr.assigned_creator_id ? '🔄 Reassign' : '⚡ Assign';
  const inlineAssignHtml = (role === 'ADMIN' && creatorList.length > 0) ? `
    <div class="quick-assign-row" onclick="event.stopPropagation()">
      ${sr.assigned_creator_id
        ? `<div class="mini-avatar" style="background:${avatarColor(sr.creator_name)};flex-shrink:0">${initials(sr.creator_name)}</div>
           <span class="assigned-creator-name" style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:90px" title="${escHtml(sr.creator_name)}">${escHtml(sr.creator_name)}</span>`
        : `<span style="font-size:0.75rem;color:var(--warning);font-weight:600">⚠️ Unassigned</span>`
      }
      <select class="quick-assign-select" id="qa-select-${sr.id}"
        onchange="event.stopPropagation();App.quickAssignCreator(${sr.id},this.value)">
        <option value="">${assignLabel}…</option>
        ${creatorList.map(c =>
          `<option value="${c.id}" ${c.id === sr.assigned_creator_id ? 'selected' : ''}>${escHtml(c.name)} (${c.active_bundles || 0} active)</option>`
        ).join('')}
      </select>
    </div>
  ` : (sr.assigned_creator_id
    ? `<div class="assigned-creator-row">
         <div class="mini-avatar" style="background:${avatarColor(sr.creator_name)}">${initials(sr.creator_name)}</div>
         <span class="assigned-creator-name">${escHtml(sr.creator_name)}</span>
       </div>`
    : `<span class="text-muted">Unassigned</span>`);

  const adminControls = role === 'ADMIN' ? `
    <div style="display:flex;gap:6px;margin-top:12px">
      ${sr.status !== 'PAUSED'
        ? `<button class="btn btn-warning btn-sm" onclick="event.stopPropagation();App.setServiceRequestStatus(${sr.id},'PAUSED')">⏸ Pause</button>`
        : `<button class="btn btn-success btn-sm" onclick="event.stopPropagation();App.setServiceRequestStatus(${sr.id},'ASSIGNED')">▶ Resume</button>`}
      <button class="btn btn-danger btn-sm" onclick="event.stopPropagation();App.deleteServiceRequest(${sr.id})">🗑 Delete</button>
    </div>
  ` : '';

  return `
    <div class="bundle-card" onclick="App.navigate('service_requests/${sr.id}')">
      <div class="bundle-card-top">
        <div>
          <div class="bundle-card-name">${escHtml(sr.service_name)}</div>
          <div style="font-size:0.75rem;color:var(--text-secondary);margin-top:2px">🏢 ${escHtml(sr.agency_name)}</div>
          <div style="margin-top:5px">${statusBadge(sr.status)}</div>
        </div>
      </div>
      <div class="bundle-card-meta">
        <span class="meta-item">👤 ${profileCount} profiles</span>
        <span class="meta-item">📋 ${ruleCount} routines</span>
        ${scheduleHtml}
      </div>
      <div class="bundle-card-footer">
        ${inlineAssignHtml}
        <button class="btn btn-secondary btn-sm"
          data-label="${escHtml(sr.service_name)}" onclick="event.stopPropagation();App.openTrigger(${sr.id},this.dataset.label)">
          ⚡ Trigger
        </button>
      </div>
      ${adminControls}
    </div>
  `;
}

// ── Task Item ─────────────────────────────────────────────────────────────────

function renderTaskItem(t, role) {
  const st = safeStatus(t.status).toLowerCase().replace('_','-');
  const actionBtns = (role === 'CREATOR' || role === 'ADMIN') ? (() => {
    if (t.status === 'PENDING')      return `<button class="btn btn-warning btn-sm" onclick="event.stopPropagation();App.updateTaskStatus(${t.id},'IN_PROGRESS')">▶ Start</button>`;
    if (t.status === 'IN_PROGRESS')  return `<button class="btn btn-success btn-sm" onclick="event.stopPropagation();App.updateTaskStatus(${t.id},'COMPLETED')">✓ Complete</button>`;
    return '';
  })() : '';

  return `
    <div class="task-item ${st}" onclick="App.navigate('workspace/${t.id}')">
      <div class="task-info">
        <div class="task-agency">🏢 ${escHtml(t.agency_name || 'Unknown Agency')}</div>
        <div style="font-size:0.8rem;color:var(--text-secondary);margin-top:2px">${escHtml(t.service_name || 'Service Request')}</div>
        <div class="task-meta">
          <span class="task-meta-item">📅 ${fmtDateTime(t.scheduled_for_timestamp)}</span>
          <span class="task-meta-item">👤 ${escHtml(t.creator_name || 'Unassigned')}</span>
          ${statusBadge(t.status)}
        </div>
      </div>
      <div class="task-actions">
        ${actionBtns}
        <button class="btn btn-secondary btn-sm" onclick="event.stopPropagation();App.navigate('workspace/${t.id}')">→</button>
      </div>
    </div>
  `;
}

// ── Creator Capacity Card ─────────────────────────────────────────────────────

function renderCreatorCard(u) {
  const maxBundles = 8;
  const fillPct = Math.min(100, Math.round((u.active_bundles / maxBundles) * 100));
  const fillClass = fillPct >= 75 ? 'danger' : fillPct >= 50 ? 'warning' : '';

  return `
    <div class="creator-card">
      <div class="creator-card-top">
        <div class="creator-big-avatar" style="background:${avatarColor(u.name)}">${initials(u.name)}</div>
        <div style="flex:1;min-width:0">
          <div class="creator-name">${escHtml(u.name)}</div>
          <div class="creator-email">${escHtml(u.email)}</div>
          ${statusBadge(u.role)}
        </div>
      </div>
      <div class="capacity-bar-wrap">
        <div class="capacity-bar-label">
          <span>Service Requests Workload</span>
          <span>${u.active_bundles} / ${maxBundles} active</span>
        </div>
        <div class="capacity-bar">
          <div class="capacity-bar-fill ${fillClass}" style="width:${fillPct}%"></div>
        </div>
      </div>
      <div class="capacity-bar-wrap">
        <div class="capacity-bar-label">
          <span>Open Tasks</span>
          <span>${u.open_tasks}</span>
        </div>
        <div class="capacity-bar">
          <div class="capacity-bar-fill ${u.open_tasks > 6 ? 'danger' : ''}" style="width:${Math.min(100, u.open_tasks * 10)}%"></div>
        </div>
      </div>
    </div>
  `;
}

// ── Capacity Match Card ───────────────────────────────────────────────────────

function renderMatchCard(creator, rank, selectedId) {
  const selected = creator.id === selectedId ? 'selected' : '';
  const rankClass = rank === 1 ? 'rank-1' : '';
  const labelClass = {
    'Open Slot':   'match-label-open',
    'Near-Match':  'match-label-near',
    'Fully Booked':'match-label-booked',
  }[creator.label] || 'match-label-open';

  return `
    <div class="match-card ${selected}" onclick="App.selectMatchCreator(${creator.id})" id="match-${creator.id}">
      <div class="match-rank ${rankClass}">#${rank}</div>
      <div style="display:flex;align-items:center;gap:10px;flex:1;min-width:0">
        <div class="creator-big-avatar" style="width:36px;height:36px;font-size:0.8rem;background:${avatarColor(creator.name)}">${initials(creator.name)}</div>
        <div class="match-info">
          <div class="match-name">${escHtml(creator.name)}</div>
          <div class="match-stats">${creator.active_bundles} requests · ${creator.open_tasks} open tasks · Score: ${creator.score}</div>
        </div>
      </div>
      <span class="match-label-badge ${labelClass}">${creator.label}</span>
    </div>
  `;
}

// ── Checklist Renderer ────────────────────────────────────────────────────────

function renderChecklist(items, taskId) {
  if (!items || items.length === 0) {
    return '<p class="text-muted">No checklist items found for this routine.</p>';
  }
  return `
    <div class="checklist" id="checklist-${taskId}">
      ${items.map(item => `
        <div class="checklist-item ${item.done ? 'done' : ''}" id="ci-${taskId}-${item.id}"
          onclick="Components.toggleChecklistItem(${taskId}, ${item.id})">
          <div class="check-box">${item.done ? '✓' : ''}</div>
          <div class="check-label">${escHtml(item.text)}</div>
        </div>
      `).join('')}
    </div>
  `;
}

function toggleChecklistItem(taskId, itemId) {
  const el = document.getElementById(`ci-${taskId}-${itemId}`);
  if (!el) return;
  el.classList.toggle('done');
  const box = el.querySelector('.check-box');
  const isDone = el.classList.contains('done');
  box.textContent = isDone ? '✓' : '';

  // Update progress
  const cl = document.getElementById(`checklist-${taskId}`);
  if (!cl) return;
  const total = cl.querySelectorAll('.checklist-item').length;
  const done  = cl.querySelectorAll('.checklist-item.done').length;
  const prog = document.getElementById(`progress-${taskId}`);
  if (prog) prog.textContent = `${done} / ${total} complete`;
}

// ── Time Block Planner (Weekly Schedule Dashboard) ───────────────────────────

// ── Plumber-Style Dispatch Planner (Creator Route Planner) ───────────────────

function renderTimeBlockPlanner(myRequests, myTasks) {
  const todayJobs = [];
  const upcomingJobs = [];
  const standbyJobs = [];

  const now = new Date();
  // End of today (23:59:59.999)
  const endOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59, 999);

  for (const r of myRequests) {
    if (r.status === 'PAUSED') {
      standbyJobs.push(r);
      continue;
    }

    const currentTask = myTasks.find(t => t.service_request_id === r.id && t.status !== 'COMPLETED');
    
    if (currentTask) {
      const taskDate = new Date(currentTask.scheduled_for_timestamp);
      if (taskDate <= endOfToday) {
        // Due today or overdue!
        todayJobs.push(r);
      } else {
        upcomingJobs.push(r);
      }
    } else {
      // No active task currently spawned
      if (r.preferred_execution_day) {
        upcomingJobs.push(r);
      } else {
        standbyJobs.push(r);
      }
    }
  }

  const formatScheduleLabel = (r, timeLabel) => {
    if (!r.preferred_execution_day) return '⚡ Event-driven / Manual Trigger';
    const dayVal = r.preferred_execution_day;
    const isSpecial = dayVal.toLowerCase().includes('month') || dayVal.toLowerCase() === 'daily' || dayVal.toLowerCase() === 'bi-weekly';
    return `📅 Runs ${isSpecial ? dayVal : 'every ' + dayVal} at ${timeLabel}`;
  };

  const renderRouteCard = (r, isToday) => {
    const currentTask = myTasks.find(t => t.service_request_id === r.id && t.status !== 'COMPLETED');
    const status = currentTask ? currentTask.status : (r.status === 'PAUSED' ? 'PAUSED' : 'PENDING');
    
    let statusBadgeHtml = '';
    if (r.status === 'PAUSED') {
      statusBadgeHtml = `<span class="badge badge-paused">Paused</span>`;
    } else if (currentTask) {
      statusBadgeHtml = statusBadge(currentTask.status);
    } else {
      statusBadgeHtml = `<span class="badge badge-pending">Scheduled</span>`;
    }

    const timeLabel = r.preferred_execution_time ? fmtTime(r.preferred_execution_time) : 'Flexible';
    const scheduleDesc = formatScheduleLabel(r, timeLabel);

    const actionBtn = currentTask 
      ? `<button class="btn btn-primary btn-sm" onclick="App.navigate('workspace/${currentTask.id}')">Start Dispatch →</button>`
      : `<button class="btn btn-secondary btn-sm" onclick="App.navigate('service_requests/${r.id}')">View Details</button>`;

    return `
      <div class="dispatch-card ${safeStatus(status).toLowerCase()}${isToday ? ' highlight-today' : ''}">
        <div class="dispatch-card-left">
          <div style="display:flex; align-items:center; gap:8px;">
            <strong class="dispatch-client-name">🏢 ${escHtml(r.agency_name)}</strong>
            ${statusBadgeHtml}
          </div>
          <div class="dispatch-job-name">${escHtml(r.service_name)}</div>
          <div class="dispatch-schedule-meta">${scheduleDesc}</div>
        </div>
        <div class="dispatch-card-right">
          ${actionBtn}
        </div>
      </div>
    `;
  };

  return `
    <div class="dispatch-planner" style="display:flex; flex-direction:column; gap:18px">
      <!-- 🚨 Today's Dispatch Route -->
      <div class="dispatch-section today">
        <div class="dispatch-section-header">
          <span class="dispatch-badge today">TODAY</span>
          <h3>Today's Service Dispatch Route</h3>
          <span class="dispatch-count">${todayJobs.length} scheduled</span>
        </div>
        <div class="dispatch-list">
          ${todayJobs.map(j => renderRouteCard(j, true)).join('') 
            || '<div class="dispatch-empty">🌴 No service routes scheduled for today.</div>'}
        </div>
      </div>

      <!-- 📅 Weekly Route -->
      <div class="dispatch-section upcoming">
        <div class="dispatch-section-header">
          <span class="dispatch-badge upcoming">UPCOMING</span>
          <h3>Upcoming Service Routes</h3>
          <span class="dispatch-count">${upcomingJobs.length} clients</span>
        </div>
        <div class="dispatch-list">
          ${upcomingJobs.map(j => renderRouteCard(j, false)).join('') 
            || '<div class="dispatch-empty">No upcoming routes scheduled.</div>'}
        </div>
      </div>

      <!-- ⚡ Standby Queue -->
      <div class="dispatch-section standby">
        <div class="dispatch-section-header">
          <span class="dispatch-badge standby">STANDBY</span>
          <h3>Manual / Event-Driven Queue</h3>
          <span class="dispatch-count">${standbyJobs.length} active</span>
        </div>
        <div class="dispatch-list">
          ${standbyJobs.map(j => renderRouteCard(j, false)).join('') 
            || '<div class="dispatch-empty">No standby queues active.</div>'}
        </div>
      </div>
    </div>
  `;
}

function srLabelFix(name) {
  return name.replace('Sync', 'Update').replace('sync', 'update');
}

// ── Chat Logs Feed Component ──────────────────────────────────────────────────

function renderChatLogsFeed(logs, agencyId) {
  return `
    <div class="workspace-chat-widget">
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px">
        <h3 style="font-size:0.88rem;font-weight:700">💬 Client Chat Feed</h3>
        <button class="btn btn-secondary btn-sm" onclick="App.openAddChatLog(${agencyId})">Paste Text</button>
      </div>
      <div class="chat-feed" style="max-height:280px">
        ${logs.length ? logs.map(l => `
          <div class="chat-bubble-card" style="margin-bottom:8px">
            <div class="chat-bubble-header">
              <strong>${escHtml(l.sender_name)}</strong>
              <span>${fmtDateTime(l.created_at)}</span>
            </div>
            <div class="chat-bubble-body">${escHtml(l.message_content)}</div>
          </div>
        `).join('') : `
          <div style="text-align:center;padding:20px;color:var(--text-muted);font-size:0.75rem">
            No client updates pasted yet. Copy Slack/WhatsApp messages here.
          </div>
        `}
      </div>
    </div>
  `;
}

// ── Hot-Swap Modal ────────────────────────────────────────────────────────────

function renderHotSwapModal(srId, serviceName, creators) {
  const options = creators
    .filter(c => c.role === 'CREATOR')
    .map(c => `<option value="${c.id}">${escHtml(c.name)} (${c.active_bundles} requests, ${c.open_tasks} tasks)</option>`)
    .join('');

  return `
    <div class="modal-overlay" id="hotswap-modal" onclick="if(event.target===this)Components.closeModal('hotswap-modal')">
      <div class="modal">
        <div class="modal-header">
          <h3>Re-route: ${escHtml(serviceName)}</h3>
          <button class="modal-close" onclick="Components.closeModal('hotswap-modal')">x</button>
        </div>
        <div class="modal-body">
          <p class="text-muted">Select a creator to instantly re-route all active tasks for this request. Completed tasks are preserved for audit.</p>
          <div class="form-group">
            <label class="form-label">New Assigned Creator</label>
            <select class="form-select" id="hotswap-creator-select">
              <option value="">Select a Creator</option>
              ${options}
            </select>
          </div>
        </div>
        <div class="modal-footer">
          <button class="btn btn-secondary" onclick="Components.closeModal('hotswap-modal')">Cancel</button>
          <button class="btn btn-primary" onclick="App.confirmHotSwap(${srId})">Confirm Re-route</button>
        </div>
      </div>
    </div>
  `;
}

// ── Create Agency Modal ───────────────────────────────────────────────────────

function renderCreateAgencyModal() {
  return `
    <div class="modal-overlay" id="create-agency-modal" onclick="if(event.target===this)Components.closeModal('create-agency-modal')">
      <div class="modal">
        <div class="modal-header">
          <h3>🏢 New Client Agency</h3>
          <button class="modal-close" onclick="Components.closeModal('create-agency-modal')">✕</button>
        </div>
        <div class="modal-body">
          <div class="form-group">
            <label class="form-label">Agency Name *</label>
            <input class="form-input" id="ca-name" placeholder="e.g. Paramount Talent Group" />
          </div>
        </div>
        <div class="modal-footer">
          <button class="btn btn-secondary" onclick="Components.closeModal('create-agency-modal')">Cancel</button>
          <button class="btn btn-primary" onclick="App.submitCreateAgency()">🏢 Create Agency</button>
        </div>
      </div>
    </div>
  `;
}

// ── Create Service Request Modal (formerly Create Bundle Modal) ───────────────

function renderCreateServiceRequestModal(agencies, creators) {
  const agencyOptions = agencies.map(a => `<option value="${a.id}">${escHtml(a.name)}</option>`).join('');
  const creatorOptions = creators
    .filter(c => c.role === 'CREATOR')
    .map(c => `<option value="${c.id}">${escHtml(c.name)}</option>`)
    .join('');

  const days = ['MONDAY','TUESDAY','WEDNESDAY','THURSDAY','FRIDAY','SATURDAY','SUNDAY'];

  const presetOptions = FREQ_PRESETS
    .map(p => `<option value="${p.value}">${p.label}</option>`)
    .join('');

  const platformBtns = SOCIAL_PLATFORMS.map(p => `
    <button type="button" class="platform-btn" id="rr-plat-btn-0-${p.id}"
      onclick="Components.selectPlatform(0,'${p.id}')">
      <span class="platform-icon">${p.icon}</span>
      <span class="platform-label">${p.label}</span>
    </button>
  `).join('');

  _stepCounters[0] = 1;

  return `
    <div class="modal-overlay" id="create-sr-modal" onclick="if(event.target===this)Components.closeModal('create-sr-modal')">
      <div class="modal modal-wide">
        <div class="modal-header">
          <h3>🛠️ New Service Request</h3>
          <button class="modal-close" onclick="Components.closeModal('create-sr-modal')">✕</button>
        </div>
        <div class="modal-body">
          <div class="form-grid">
            <div class="form-group">
              <label class="form-label">Client Agency *</label>
              <select class="form-select" id="csr-agency">
                <option value="">Select Agency</option>
                ${agencyOptions}
              </select>
            </div>
            <div class="form-group">
              <label class="form-label">Service Request Name *</label>
              <input class="form-input" id="csr-name" placeholder="e.g. Weekly Profile Update" />
            </div>
          </div>
          <div class="form-grid">
            <div class="form-group">
              <label class="form-label">Preferred Execution Schedule *</label>
              <select class="form-select" id="csr-day">
                <option value="">Select Schedule...</option>
                <optgroup label="Weekly Options">
                  <option value="MONDAY" selected>Every Monday</option>
                  <option value="TUESDAY">Every Tuesday</option>
                  <option value="WEDNESDAY">Every Wednesday</option>
                  <option value="THURSDAY">Every Thursday</option>
                  <option value="FRIDAY">Every Friday</option>
                  <option value="SATURDAY">Every Saturday</option>
                  <option value="SUNDAY">Every Sunday</option>
                </optgroup>
                <optgroup label="Monthly Options">
                  <option value="1st of Month">1st of Month</option>
                  <option value="15th of Month">15th of Month</option>
                  <option value="1st & 15th of Month">1st & 15th of Month</option>
                  <option value="Last Day of Month">Last Day of Month</option>
                </optgroup>
                <optgroup label="Daily & Bi-Weekly Options">
                  <option value="DAILY">Daily (Every Day)</option>
                  <option value="BI-WEEKLY">Bi-Weekly (Every 2 Weeks on Monday)</option>
                </optgroup>
              </select>
            </div>
            <div class="form-group">
              <label class="form-label">Preferred Time</label>
              <input class="form-input" type="time" id="csr-time" value="09:00" />
            </div>
          </div>
          <div class="form-group">
            <label class="form-label">Assign Creator (optional)</label>
            <select class="form-select" id="csr-creator">
              <option value="">Leave Unassigned</option>
              ${creatorOptions}
            </select>
          </div>

          <div class="divider"></div>

          <!-- Trigger selection integrated directly -->
          <div style="border:1px solid var(--border);border-radius:var(--radius-lg);padding:16px 18px;display:flex;flex-direction:column;gap:14px;background:var(--bg-elevated)">
            <!-- Run type toggle (3 options) -->
            <div class="form-group">
              <label class="form-label">How does this routine get triggered?</label>
              <div class="rule-type-toggle rule-type-toggle-3" id="rr-toggle-0">
                <button type="button" class="rule-type-btn active" id="rr-btn-scheduled-0"
                  onclick="Components.selectRuleType(0,'INTERVAL_SCHEDULED')">
                  <span class="rule-type-icon">📅</span>
                  <span class="rule-type-label">Runs on a schedule</span>
                  <span class="rule-type-sub">Auto-runs on set days</span>
                </button>
                <button type="button" class="rule-type-btn" id="rr-btn-social-0"
                  onclick="Components.selectRuleType(0,'SOCIAL_MONITOR')">
                  <span class="rule-type-icon">📱</span>
                  <span class="rule-type-label">Watches social media</span>
                  <span class="rule-type-sub">Triggers when they post</span>
                </button>
                <button type="button" class="rule-type-btn" id="rr-btn-event-0"
                  onclick="Components.selectRuleType(0,'EVENT_DRIVEN')">
                  <span class="rule-type-icon">⚡</span>
                  <span class="rule-type-label">Manual trigger only</span>
                  <span class="rule-type-sub">You kick it off yourself</span>
                </button>
              </div>
              <input type="hidden" id="rr-type-0" value="INTERVAL_SCHEDULED" />
            </div>

            <!-- Frequency (hidden for INTERVAL_SCHEDULED, as we use Preferred Execution Schedule) -->
            <div class="form-group" id="rr-freq-grp-0" style="display:none">
              <label class="form-label">How often should this run?</label>
              <select class="form-select" id="rr-freq-0" onchange="Components.onFreqChange(0)">
                ${presetOptions}
              </select>
              <div id="rr-freq-hint-0" style="margin-top:5px;font-size:0.73rem;color:var(--text-muted);display:none"></div>
            </div>

            <!-- Social media panel (shown for SOCIAL_MONITOR) -->
            <div id="rr-social-grp-0" style="display:none;flex-direction:column;gap:12px">
              <div class="form-group">
                <label class="form-label">Which platform do they post on?</label>
                <div class="platform-picker" id="rr-platform-picker-0">
                  ${platformBtns}
                </div>
                <input type="hidden" id="rr-platform-0" value="" />
              </div>

              <div class="form-group">
                <label class="form-label">What to watch <span style="color:var(--text-muted);font-weight:400">(Instagram only)</span></label>
                <div style="display:flex;gap:8px" id="rr-watch-type-grp-0">
                  <label class="watch-type-option">
                    <input type="radio" name="rr-watch-0" id="rr-watch-feed-0" value="Feed" checked /> Feed posts
                  </label>
                  <label class="watch-type-option">
                    <input type="radio" name="rr-watch-0" id="rr-watch-stories-0" value="Stories" /> Stories
                  </label>
                  <label class="watch-type-option">
                    <input type="radio" name="rr-watch-0" id="rr-watch-both-0" value="Feed & Stories" /> Both
                  </label>
                </div>
              </div>

              <div class="form-group">
                <label class="form-label">Their handle or profile URL</label>
                <input class="form-input" placeholder="e.g. @clienthandle or https://instagram.com/clienthandle" id="rr-social-handle-0" />
              </div>

              <div class="form-group">
                <label class="form-label">How often should we check for new posts?</label>
                <select class="form-select" id="rr-social-freq-0" onchange="Components.onSocialFreqChange(0)">
                  ${presetOptions}
                </select>
                <div id="rr-social-freq-hint-0" style="margin-top:5px;font-size:0.73rem;color:var(--text-muted);display:none"></div>
              </div>
            </div>

            <!-- Source link (shown for INTERVAL_SCHEDULED / EVENT_DRIVEN) -->
            <div class="form-group" id="rr-src-grp-0">
              <label class="form-label">Client page or content link <span style="color:var(--text-muted);font-weight:400">(optional)</span></label>
              <input class="form-input" placeholder="Paste the link the team needs to work from (e.g. Spotify page, menu page…)" id="rr-src-0" />
            </div>

            <!-- Step builder -->
            <div class="form-group">
              <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:6px">
                <label class="form-label" style="margin:0">Steps the team needs to complete</label>
                <button type="button" class="btn btn-secondary btn-sm" onclick="Components.addStep(0)">+ Add Step</button>
              </div>
              <div id="rr-steps-0" style="display:flex;flex-direction:column;gap:6px">
                <div id="rr-step-0-0" style="display:flex;align-items:center;gap:8px">
                  <span style="font-size:0.75rem;color:var(--text-muted);width:20px;text-align:right;flex-shrink:0">1.</span>
                  <input class="form-input" placeholder="e.g. Open the Spotify page and update bio" id="rr-step-text-0-0" style="flex:1" />
                  <button type="button" class="btn btn-danger btn-icon btn-sm" onclick="Components.removeStep(0,0)" title="Remove step">✕</button>
                </div>
              </div>
            </div>
          </div>

        </div>
        <div class="modal-footer">
          <button class="btn btn-secondary" onclick="Components.closeModal('create-sr-modal')">Cancel</button>
          <button class="btn btn-primary" onclick="App.submitCreateServiceRequest()">🛠️ Create Request</button>
        </div>
      </div>
    </div>
  `;
}

let _subProfileCount = 1;
let _ruleCount = 1;

function subProfileRow(idx) {
  return `
    <div id="sp-row-${idx}" style="display:grid;grid-template-columns:1fr 1fr auto;gap:8px;align-items:center">
      <input class="form-input" placeholder="Profile name" id="sp-name-${idx}" />
      <input class="form-input" placeholder="CMS edit URL" id="sp-url-${idx}" />
      <button class="btn btn-danger btn-icon btn-sm" onclick="document.getElementById('sp-row-${idx}').remove()">✕</button>
    </div>
  `;
}

// ── Frequency preset → cron expression converter ─────────────────────────────

const FREQ_PRESETS = [
  { value: '',              label: 'Select frequency…' },
  // x times a week
  { value: '1x_week',      label: '1× a week  (every Monday)' },
  { value: '2x_week',      label: '2× a week  (Mon & Thu)' },
  { value: '3x_week',      label: '3× a week  (Mon, Wed & Fri)' },
  // specific days
  { value: 'every_mon',    label: 'Every Monday' },
  { value: 'every_tue',    label: 'Every Tuesday' },
  { value: 'every_wed',    label: 'Every Wednesday' },
  { value: 'every_thu',    label: 'Every Thursday' },
  { value: 'every_fri',    label: 'Every Friday' },
  { value: 'every_sat',    label: 'Every Saturday' },
  { value: 'every_sun',    label: 'Every Sunday' },
  // monthly
  { value: 'monthly_1st',  label: '1st of every month' },
  { value: 'monthly_15th', label: '15th of every month' },
  // daily
  { value: 'daily',        label: 'Every day' },
];

function freqToCron(value) {
  // Returns a cron expression string or null for EVENT_DRIVEN
  const map = {
    '1x_week':      '0 9 * * 1',
    '2x_week':      '0 9 * * 1,4',
    '3x_week':      '0 9 * * 1,3,5',
    'every_mon':    '0 9 * * 1',
    'every_tue':    '0 9 * * 2',
    'every_wed':    '0 9 * * 3',
    'every_thu':    '0 9 * * 4',
    'every_fri':    '0 9 * * 5',
    'every_sat':    '0 9 * * 6',
    'every_sun':    '0 9 * * 0',
    'monthly_1st':  '0 9 1 * *',
    'monthly_15th': '0 9 15 * *',
    'daily':        '0 9 * * *',
  };
  return map[value] || null;
}

function scheduleToCron(schedule, timeStr) {
  if (!schedule) return null;
  const [hourStr, minStr] = (timeStr || '09:00').split(':');
  const h = parseInt(hourStr, 10) || 9;
  const m = parseInt(minStr, 10) || 0;

  switch (schedule) {
    case 'MONDAY':    return `${m} ${h} * * 1`;
    case 'TUESDAY':   return `${m} ${h} * * 2`;
    case 'WEDNESDAY': return `${m} ${h} * * 3`;
    case 'THURSDAY':  return `${m} ${h} * * 4`;
    case 'FRIDAY':    return `${m} ${h} * * 5`;
    case 'SATURDAY':  return `${m} ${h} * * 6`;
    case 'SUNDAY':    return `${m} ${h} * * 0`;
    case '1st of Month': return `${m} ${h} 1 * *`;
    case '15th of Month': return `${m} ${h} 15 * *`;
    case '1st & 15th of Month': return `${m} ${h} 1,15 * *`;
    case 'Last Day of Month': return `${m} ${h} L * *`;
    case 'DAILY':     return `${m} ${h} * * *`;
    case 'BI-WEEKLY': return `${m} ${h} * * 1/2`;
    default:          return null;
  }
}

// ── Social media platform definitions ────────────────────────────────────────
const SOCIAL_PLATFORMS = [
  { id: 'instagram', label: 'Instagram',  icon: '📸' },
  { id: 'linkedin',  label: 'LinkedIn',   icon: '💼' },
  { id: 'tiktok',    label: 'TikTok',     icon: '🎵' },
  { id: 'twitter',   label: 'X / Twitter',icon: '𝕏' },
  { id: 'facebook',  label: 'Facebook',   icon: '📘' },
  { id: 'youtube',   label: 'YouTube',    icon: '▶️' },
];

let _stepCounters = {};

function routineRuleRow(idx) {
  const presetOptions = FREQ_PRESETS
    .map(p => `<option value="${p.value}">${p.label}</option>`)
    .join('');

  const platformBtns = SOCIAL_PLATFORMS.map(p => `
    <button type="button" class="platform-btn" id="rr-plat-btn-${idx}-${p.id}"
      onclick="Components.selectPlatform(${idx},'${p.id}')">
      <span class="platform-icon">${p.icon}</span>
      <span class="platform-label">${p.label}</span>
    </button>
  `).join('');

  _stepCounters[idx] = 1;

  return `
    <div id="rr-row-${idx}" style="border:1px solid var(--border);border-radius:var(--radius-lg);padding:16px 18px;display:flex;flex-direction:column;gap:14px;background:var(--bg-elevated)">

      <!-- Run type toggle (3 options) -->
      <div class="form-group">
        <label class="form-label">How does this routine get triggered?</label>
        <div class="rule-type-toggle rule-type-toggle-3" id="rr-toggle-${idx}">
          <button type="button" class="rule-type-btn active" id="rr-btn-scheduled-${idx}"
            onclick="Components.selectRuleType(${idx},'INTERVAL_SCHEDULED')">
            <span class="rule-type-icon">📅</span>
            <span class="rule-type-label">Runs on a schedule</span>
            <span class="rule-type-sub">Auto-runs on set days</span>
          </button>
          <button type="button" class="rule-type-btn" id="rr-btn-social-${idx}"
            onclick="Components.selectRuleType(${idx},'SOCIAL_MONITOR')">
            <span class="rule-type-icon">📱</span>
            <span class="rule-type-label">Watches social media</span>
            <span class="rule-type-sub">Triggers when they post</span>
          </button>
          <button type="button" class="rule-type-btn" id="rr-btn-event-${idx}"
            onclick="Components.selectRuleType(${idx},'EVENT_DRIVEN')">
            <span class="rule-type-icon">⚡</span>
            <span class="rule-type-label">Manual trigger only</span>
            <span class="rule-type-sub">You kick it off yourself</span>
          </button>
        </div>
        <input type="hidden" id="rr-type-${idx}" value="INTERVAL_SCHEDULED" />
      </div>

      <!-- Frequency (shown for INTERVAL_SCHEDULED) -->
      <div class="form-group" id="rr-freq-grp-${idx}">
        <label class="form-label">How often should this run?</label>
        <select class="form-select" id="rr-freq-${idx}" onchange="Components.onFreqChange(${idx})">
          ${presetOptions}
        </select>
        <div id="rr-freq-hint-${idx}" style="margin-top:5px;font-size:0.73rem;color:var(--text-muted);display:none"></div>
      </div>

      <!-- Social media panel (shown for SOCIAL_MONITOR) -->
      <div id="rr-social-grp-${idx}" style="display:none;flex-direction:column;gap:12px">
        <div class="form-group">
          <label class="form-label">Which platform do they post on?</label>
          <div class="platform-picker" id="rr-platform-picker-${idx}">
            ${platformBtns}
          </div>
          <input type="hidden" id="rr-platform-${idx}" value="" />
        </div>

        <div class="form-group">
          <label class="form-label">What to watch <span style="color:var(--text-muted);font-weight:400">(Instagram only)</span></label>
          <div style="display:flex;gap:8px" id="rr-watch-type-grp-${idx}">
            <label class="watch-type-option">
              <input type="radio" name="rr-watch-${idx}" id="rr-watch-feed-${idx}" value="Feed" checked /> Feed posts
            </label>
            <label class="watch-type-option">
              <input type="radio" name="rr-watch-${idx}" id="rr-watch-stories-${idx}" value="Stories" /> Stories
            </label>
            <label class="watch-type-option">
              <input type="radio" name="rr-watch-${idx}" id="rr-watch-both-${idx}" value="Feed & Stories" /> Both
            </label>
          </div>
        </div>

        <div class="form-group">
          <label class="form-label">Their handle or profile URL</label>
          <input class="form-input" placeholder="e.g. @clienthandle or https://instagram.com/clienthandle" id="rr-social-handle-${idx}" />
        </div>

        <div class="form-group">
          <label class="form-label">How often should we check for new posts?</label>
          <select class="form-select" id="rr-social-freq-${idx}" onchange="Components.onSocialFreqChange(${idx})">
            ${presetOptions}
          </select>
          <div id="rr-social-freq-hint-${idx}" style="margin-top:5px;font-size:0.73rem;color:var(--text-muted);display:none"></div>
        </div>
      </div>

      <!-- Source link (shown for INTERVAL_SCHEDULED / EVENT_DRIVEN) -->
      <div class="form-group" id="rr-src-grp-${idx}">
        <label class="form-label">Client page or content link <span style="color:var(--text-muted);font-weight:400">(optional)</span></label>
        <input class="form-input" placeholder="Paste the link the team needs to work from (e.g. Spotify page, menu page…)" id="rr-src-${idx}" />
      </div>

      <!-- Step builder -->
      <div class="form-group">
        <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:6px">
          <label class="form-label" style="margin:0">Steps the team needs to complete</label>
          <button type="button" class="btn btn-secondary btn-sm" onclick="Components.addStep(${idx})">+ Add Step</button>
        </div>
        <div id="rr-steps-${idx}" style="display:flex;flex-direction:column;gap:6px">
          <div id="rr-step-${idx}-0" style="display:flex;align-items:center;gap:8px">
            <span style="font-size:0.75rem;color:var(--text-muted);width:20px;text-align:right;flex-shrink:0">1.</span>
            <input class="form-input" placeholder="e.g. Open the Spotify page and update bio" id="rr-step-text-${idx}-0" style="flex:1" />
            <button type="button" class="btn btn-danger btn-icon btn-sm" onclick="Components.removeStep(${idx},0)" title="Remove step">✕</button>
          </div>
        </div>
      </div>

      <div style="text-align:right;padding-top:4px;border-top:1px solid var(--border)">
        <button class="btn btn-danger btn-sm" onclick="document.getElementById('rr-row-${idx}').remove()">🗑 Remove This Rule</button>
      </div>
    </div>
  `;
}

function selectRuleType(idx, type) {
  document.getElementById(`rr-type-${idx}`).value = type;

  const freqGrp   = document.getElementById(`rr-freq-grp-${idx}`);
  const socialGrp = document.getElementById(`rr-social-grp-${idx}`);
  const srcGrp    = document.getElementById(`rr-src-grp-${idx}`);

  // Reset all buttons
  ['scheduled','social','event'].forEach(k => {
    document.getElementById(`rr-btn-${k}-${idx}`)?.classList.remove('active');
  });

  if (type === 'INTERVAL_SCHEDULED') {
    document.getElementById(`rr-btn-scheduled-${idx}`)?.classList.add('active');
    if (freqGrp)   { freqGrp.style.display = 'none'; }
    if (socialGrp) { socialGrp.style.display = 'none'; }
    if (srcGrp)    { srcGrp.style.display = ''; }
  } else if (type === 'SOCIAL_MONITOR') {
    document.getElementById(`rr-btn-social-${idx}`)?.classList.add('active');
    if (freqGrp)   { freqGrp.style.display = 'none'; }
    if (socialGrp) { socialGrp.style.display = 'flex'; }
    if (srcGrp)    { srcGrp.style.display = 'none'; }
  } else { // EVENT_DRIVEN
    document.getElementById(`rr-btn-event-${idx}`)?.classList.add('active');
    if (freqGrp)   { freqGrp.style.display = 'none'; }
    if (socialGrp) { socialGrp.style.display = 'none'; }
    if (srcGrp)    { srcGrp.style.display = ''; }
  }
}

function selectPlatform(ruleIdx, platformId) {
  // Update hidden value
  document.getElementById(`rr-platform-${ruleIdx}`).value = platformId;
  // Toggle button active states
  SOCIAL_PLATFORMS.forEach(p => {
    document.getElementById(`rr-plat-btn-${ruleIdx}-${p.id}`)?.classList.toggle('active', p.id === platformId);
  });
  // Show/hide the "Feed/Stories/Both" option — only relevant for Instagram
  const watchGrp = document.getElementById(`rr-watch-type-grp-${ruleIdx}`);
  if (watchGrp) watchGrp.style.display = platformId === 'instagram' ? 'flex' : 'none';
}

function onSocialFreqChange(idx) {
  const val  = document.getElementById(`rr-social-freq-${idx}`)?.value;
  const hint = document.getElementById(`rr-social-freq-hint-${idx}`);
  if (!hint) return;
  const cron = freqToCron(val);
  if (cron) {
    hint.textContent = `Will check: ${cron}`;
    hint.style.display = 'block';
  } else {
    hint.style.display = 'none';
  }
}

/** Collect social media rule fields and return { source_url, cron, instr_prefix } */
function collectSocialSource(idx) {
  const platform = document.getElementById(`rr-platform-${idx}`)?.value || '';
  const handle   = document.getElementById(`rr-social-handle-${idx}`)?.value.trim() || '';
  const watchVal = document.querySelector(`input[name="rr-watch-${idx}"]:checked`)?.value || 'Feed';
  const freq     = document.getElementById(`rr-social-freq-${idx}`)?.value || '';
  const cron     = freqToCron(freq);

  const platformMeta = SOCIAL_PLATFORMS.find(p => p.id === platform);
  const platformLabel = platformMeta ? `${platformMeta.icon} ${platformMeta.label}` : platform;

  // Encode source as a clean URL-like reference
  const source_url = handle || null;

  // Build a header that will appear at the top of the checklist
  const instr_prefix = platform
    ? `📱 Social Monitor — ${platformLabel}${platform === 'instagram' ? ` (${watchVal})` : ''}\nProfile: ${handle}\n\n`
    : '';

  return { source_url, cron, instr_prefix };
}

function addStep(ruleIdx) {
  if (!_stepCounters[ruleIdx]) _stepCounters[ruleIdx] = 1;
  const stepIdx = _stepCounters[ruleIdx]++;
  const container = document.getElementById(`rr-steps-${ruleIdx}`);
  if (!container) return;
  const stepNum = container.children.length + 1;
  const div = document.createElement('div');
  div.id = `rr-step-${ruleIdx}-${stepIdx}`;
  div.style.cssText = 'display:flex;align-items:center;gap:8px';
  div.innerHTML = `
    <span style="font-size:0.75rem;color:var(--text-muted);width:20px;text-align:right;flex-shrink:0">${stepNum}.</span>
    <input class="form-input" placeholder="Describe what needs to be done…" id="rr-step-text-${ruleIdx}-${stepIdx}" style="flex:1" />
    <button type="button" class="btn btn-danger btn-icon btn-sm" onclick="Components.removeStep(${ruleIdx},${stepIdx})" title="Remove step">✕</button>
  `;
  container.appendChild(div);
  // Renumber all steps
  Components.renumberSteps(ruleIdx);
  document.getElementById(`rr-step-text-${ruleIdx}-${stepIdx}`)?.focus();
}

function removeStep(ruleIdx, stepIdx) {
  const el = document.getElementById(`rr-step-${ruleIdx}-${stepIdx}`);
  if (el) el.remove();
  Components.renumberSteps(ruleIdx);
}

function renumberSteps(ruleIdx) {
  const container = document.getElementById(`rr-steps-${ruleIdx}`);
  if (!container) return;
  [...container.children].forEach((row, i) => {
    const numSpan = row.querySelector('span');
    if (numSpan) numSpan.textContent = `${i + 1}.`;
  });
}

/** Collect steps from a rule row and produce a markdown checklist string */
function collectSteps(ruleIdx) {
  const container = document.getElementById(`rr-steps-${ruleIdx}`);
  if (!container) return null;
  const lines = [...container.querySelectorAll('input[id^="rr-step-text-"]')]
    .map(el => el.value.trim())
    .filter(Boolean)
    .map(t => `- [ ] ${t}`);
  return lines.length ? lines.join('\n') : null;
}

function addSubProfileRow() {
  const list = document.getElementById('sub-profiles-list');
  if (!list) return;
  const idx = _subProfileCount++;
  const div = document.createElement('div');
  div.innerHTML = subProfileRow(idx);
  list.appendChild(div.firstElementChild);
}

function addRoutineRuleRow() {
  const list = document.getElementById('routine-rules-list');
  if (!list) return;
  // Hide the empty-state hint once the first rule is added
  const hint = document.getElementById('rr-empty-hint');
  if (hint) hint.style.display = 'none';
  const idx = _ruleCount++;
  const div = document.createElement('div');
  div.innerHTML = routineRuleRow(idx);
  list.appendChild(div.firstElementChild);
}

function onRuleTypeChange(idx) {
  // legacy — kept for backwards-compat; selectRuleType is now primary
  const type = document.getElementById(`rr-type-${idx}`)?.value;
  selectRuleType(idx, type);
}

function onFreqChange(idx) {
  const val  = document.getElementById(`rr-freq-${idx}`)?.value;
  const hint = document.getElementById(`rr-freq-hint-${idx}`);
  if (!hint) return;
  const cron = freqToCron(val);
  if (cron) {
    hint.textContent = `Scheduled as: ${cron}`;
    hint.style.display = 'block';
  } else {
    hint.style.display = 'none';
  }
}

// ── Create User Modal ─────────────────────────────────────────────────────────

function renderCreateUserModal() {
  return `
    <div class="modal-overlay" id="create-user-modal" onclick="if(event.target===this)Components.closeModal('create-user-modal')">
      <div class="modal">
        <div class="modal-header">
          <h3>👤 Add Creator</h3>
          <button class="modal-close" onclick="Components.closeModal('create-user-modal')">✕</button>
        </div>
        <div class="modal-body">
          <div class="form-group">
            <label class="form-label">Full Name *</label>
            <input class="form-input" id="cu-name" placeholder="e.g. Alex Rivera" />
          </div>
          <div class="form-group">
            <label class="form-label">Email *</label>
            <input class="form-input" type="email" id="cu-email" placeholder="alex@agencyops.io" />
          </div>
          <div class="form-group">
            <label class="form-label">Role</label>
            <select class="form-select" id="cu-role">
              <option value="CREATOR">Creator (Support Success Manager)</option>
              <option value="ADMIN">Admin</option>
            </select>
          </div>
        </div>
        <div class="modal-footer">
          <button class="btn btn-secondary" onclick="Components.closeModal('create-user-modal')">Cancel</button>
          <button class="btn btn-primary" onclick="App.submitCreateUser()">Add Creator</button>
        </div>
      </div>
    </div>
  `;
}

// ── Add Chat Log Modal [NEW] ──────────────────────────────────────────────────

function renderAddChatLogModal(agencyId) {
  return `
    <div class="modal-overlay" id="add-chat-modal" onclick="if(event.target===this)Components.closeModal('add-chat-modal')">
      <div class="modal">
        <div class="modal-header">
          <h3>💬 Paste Client Group Chat Updates</h3>
          <button class="modal-close" onclick="Components.closeModal('add-chat-modal')">✕</button>
        </div>
        <div class="modal-body">
          <div class="form-group">
            <label class="form-label">Sender Name *</label>
            <input class="form-input" id="ac-sender" value="Client Team" placeholder="e.g. Client Rep, Jordan (Admin)" />
          </div>
          <div class="form-group">
            <label class="form-label">Raw Chat Message Content *</label>
            <textarea class="chat-paste-area" id="ac-content" placeholder="Paste the text messages, WhatsApp dump, or Slack block here..."></textarea>
          </div>
          <input type="hidden" id="ac-agency-id" value="${agencyId}" />
        </div>
        <div class="modal-footer">
          <button class="btn btn-secondary" onclick="Components.closeModal('add-chat-modal')">Cancel</button>
          <button class="btn btn-primary" onclick="App.submitCreateChatLog()">💾 Save Chat Log</button>
        </div>
      </div>
    </div>
  `;
}

// ── Trigger Confirm Modal ─────────────────────────────────────────────────────

function renderTriggerModal(srId, serviceName) {
  return `
    <div class="modal-overlay" id="trigger-modal" onclick="if(event.target===this)Components.closeModal('trigger-modal')">
      <div class="modal">
        <div class="modal-header">
          <h3>⚡ Trigger Pipeline</h3>
          <button class="modal-close" onclick="Components.closeModal('trigger-modal')">✕</button>
        </div>
        <div class="modal-body">
          <p>Generate a new task for request <strong>${escHtml(serviceName)}</strong> right now?</p>
          <p class="text-muted" style="margin-top:6px">This will create one <code>PENDING</code> task from all active routine rules assigned to this request.</p>
        </div>
        <div class="modal-footer">
          <button class="btn btn-secondary" onclick="Components.closeModal('trigger-modal')">Cancel</button>
          <button class="btn btn-primary" onclick="App.confirmTrigger(${srId})">⚡ Generate Task</button>
        </div>
      </div>
    </div>
  `;
}

// ── Scheduler Match Modal ─────────────────────────────────────────────────────

function renderSchedulerModal(results, srId) {
  const cards = results.map((c, i) => renderMatchCard(c, i + 1, null)).join('');
  return `
    <div class="modal-overlay" id="scheduler-modal" onclick="if(event.target===this)Components.closeModal('scheduler-modal')">
      <div class="modal modal-wide">
        <div class="modal-header">
          <h3>📊 Capacity Match Results</h3>
          <button class="modal-close" onclick="Components.closeModal('scheduler-modal')">✕</button>
        </div>
        <div class="modal-body">
          <p class="text-muted" style="margin-bottom:12px">Creators ranked by suitability. Select one to assign.</p>
          <div style="display:flex;flex-direction:column;gap:8px">
            ${cards || '<p class="text-muted">No creators available.</p>'}
          </div>
          <input type="hidden" id="scheduler-selected-creator" value="" />
          <input type="hidden" id="scheduler-target-bundle" value="${srId || ''}" />
        </div>
        <div class="modal-footer">
          <button class="btn btn-secondary" onclick="Components.closeModal('scheduler-modal')">Cancel</button>
          <button class="btn btn-primary" onclick="App.confirmSchedulerAssign()">✅ Assign Selected Creator</button>
        </div>
      </div>
    </div>
  `;
}

// ── Modal helpers ─────────────────────────────────────────────────────────────

function openModal(html) {
  const mount = document.getElementById('modal-mount');
  if (mount) mount.innerHTML = html;
}

function closeModal(id) {
  const el = document.getElementById(id);
  if (el) el.remove();
}

// ── XSS helper ────────────────────────────────────────────────────────────────

function escHtml(str) {
  if (!str) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

window.escHtml = escHtml;
window.Components = {
  renderStatCard, renderServiceRequestCard, renderTaskItem, renderCreatorCard,
  renderMatchCard, renderChecklist, toggleChecklistItem, parseChecklist,
  renderHotSwapModal, renderCreateServiceRequestModal, renderCreateUserModal,
  renderCreateAgencyModal, renderAddChatLogModal,
  renderTriggerModal, renderSchedulerModal,
  renderAssetCard, renderAddAssetModal, categoryMeta,
  renderTimeBlockPlanner, renderChatLogsFeed,
  addSubProfileRow, addRoutineRuleRow, onRuleTypeChange, onFreqChange, freqToCron, scheduleToCron,
  selectRuleType, addStep, removeStep, renumberSteps, collectSteps,
  selectPlatform, onSocialFreqChange, collectSocialSource,
  openModal, closeModal,
  fmtDate, fmtDateTime, fmtTime, initials, statusBadge, pipelineChip, avatarColor,
  subProfileRow, routineRuleRow,
  get subProfileCount() { return _subProfileCount; },
  get ruleCount() { return _ruleCount; },
  resetSubProfileCount() { _subProfileCount = 1; },
  resetRuleCount() { _ruleCount = 1; },
};
