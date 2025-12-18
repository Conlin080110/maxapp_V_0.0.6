const LS_DAILY = "maxapp_daily_stats_v1";

function safeParse(s, fb){
  try { const v = JSON.parse(s); return v ?? fb; } catch { return fb; }
}
export function ymd(d = new Date()){
  const x = new Date(d);
  const y = x.getFullYear();
  const m = String(x.getMonth()+1).padStart(2,"0");
  const day = String(x.getDate()).padStart(2,"0");
  return `${y}-${m}-${day}`;
}

export function loadDailyStats(){
  try { return safeParse(localStorage.getItem(LS_DAILY), {}); } catch { return {}; }
}

export function saveDailyStats(map){
  try { localStorage.setItem(LS_DAILY, JSON.stringify(map)); } catch {}
}

export function updateDailyStats(dateKey, patch){
  const all = loadDailyStats();
  const prev = all[dateKey] || { focusMin: 0, focusSessions: 0, checklistDone: 0, checklistTotal: 0 };
  const next = {
    focusMin: typeof patch.focusMin === "number" ? patch.focusMin : prev.focusMin,
    focusSessions: typeof patch.focusSessions === "number" ? patch.focusSessions : prev.focusSessions,
    checklistDone: typeof patch.checklistDone === "number" ? patch.checklistDone : prev.checklistDone,
    checklistTotal: typeof patch.checklistTotal === "number" ? patch.checklistTotal : prev.checklistTotal,
    updatedAt: Date.now(),
  };
  all[dateKey] = next;
  saveDailyStats(all);
  return next;
}

export function getRangeKeys(startDate, endDate){
  const out = [];
  const s = new Date(startDate);
  s.setHours(0,0,0,0);
  const e = new Date(endDate);
  e.setHours(0,0,0,0);
  for (let d = new Date(s); d <= e; d.setDate(d.getDate()+1)){
    out.push(ymd(d));
  }
  return out;
}
