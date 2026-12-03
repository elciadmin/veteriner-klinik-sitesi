// Europe/Istanbul has been UTC+03:00 year-round since 2016.
// Require an exact calendar date and minute; Date.parse normalizes invalid days.
export function parseIstanbulSchedule(day,time) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(day) || !/^([01]\d|2[0-3]):[0-5]\d$/.test(time)) return null;
  const [year,month,date]=day.split("-").map(Number);
  const [hour,minute]=time.split(":").map(Number);
  const utc=Date.UTC(year,month-1,date,hour-3,minute);
  const parsed=new Date(utc);
  if (!Number.isFinite(utc)) return null;
  // Compare against the original local calendar components, not UTC day.
  const local=new Date(utc+3*3600_000);
  if (local.getUTCFullYear()!==year || local.getUTCMonth()+1!==month ||
      local.getUTCDate()!==date || local.getUTCHours()!==hour ||
      local.getUTCMinutes()!==minute) return null;
  return parsed.toISOString();
}
export function validateIstanbulSchedule(day,time,now=Date.now()) {
  const iso=parseIstanbulSchedule(day,time);
  if (!iso) return {ok:false,reason:"Geçerli bir gün, saat ve dakika seçin."};
  const target=Date.parse(iso);
  if (target<now+60_000 || target>now+365*86400000)
    return {ok:false,reason:"Yayın tarihi 1 dakika ile 1 yıl sonrası arasında olmalı."};
  return {ok:true,publishAt:iso};
}
