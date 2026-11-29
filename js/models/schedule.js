const timeZone = 'Europe/Moscow';
const dateLabel = new Intl.DateTimeFormat('ru-RU', { day: 'numeric', month: 'short', timeZone });
const weekdayLabel = new Intl.DateTimeFormat('ru-RU', { weekday: 'short', timeZone });
const clock = new Intl.DateTimeFormat('ru-RU', { hour: '2-digit', minute: '2-digit', hourCycle: 'h23', timeZone });
const dateParts = new Intl.DateTimeFormat('en', { year: 'numeric', month: '2-digit', day: '2-digit', timeZone });
const monthCodes = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];

export function monthKey(date) {
  return dayKey(date).slice(0, 7);
}

function dayKey(date) {
  const parts = dateParts.formatToParts(date);
  return ['year', 'month', 'day'].map((type) => parts.find((part) => part.type === type).value).join('-');
}

export function sessionDayKey(session) {
  if (session.day) return session.day;
  const day = session.dateLabel?.match(/^([0-9]{1,2})\b/)?.[1];
  return day && /^\d{4}-(0[1-9]|1[0-2])$/.test(session.month)
    ? `${session.month}-${day.padStart(2, '0')}`
    : null;
}

export function prepareSessions(sessions, demo = false) {
  if (!Array.isArray(sessions)) return [];

  return sessions.map((session) => {
    const monthNumber = monthCodes.indexOf(session.month) + 1;
    const year = session.year || (demo ? { dec: 2026, jan: 2027 }[session.month] : null);
    const month = /^\d{4}-(0[1-9]|1[0-2])$/.test(session.month) ? session.month
      : monthNumber && /^[1-9]\d{3}$/.test(year) ? `${year}-${String(monthNumber).padStart(2, '0')}` : null;
    const day = sessionDayKey({ ...session, month });
    const time = /^(?:[01]\d|2[0-3]):[0-5]\d$/.test(session.time) ? session.time : null;
    const startsAt = session.startsAt || (day && time
      ? `${day}T${time}:00+03:00`
      : null);
    const timestamp = startsAt ? Date.parse(startsAt) : NaN;
    if (!Number.isFinite(timestamp)) return session;

    const date = new Date(timestamp);
    const normalizedDay = dayKey(date);
    return {
      ...session,
      startsAt,
      timestamp,
      month: normalizedDay.slice(0, 7),
      day: normalizedDay,
      dateLabel: `${dateLabel.format(date)}, ${weekdayLabel.format(date)}`,
      time: clock.format(date),
    };
  }).sort((a, b) => (a.timestamp ?? Infinity) - (b.timestamp ?? Infinity) || 0);
}
