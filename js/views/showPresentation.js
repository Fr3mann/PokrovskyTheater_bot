const HTML_ENTITIES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };

export function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>"']/g, (char) => HTML_ENTITIES[char]);
}

export function fitShowTitles(container) {
  const titles = Array.from(container.querySelectorAll('[data-fit-title]'));
  for (const line of titles) {
    delete line.dataset.titleWrap;
    line.style.removeProperty('--title-wrap-scale');
  }
  const limits = titles.map((line) => ({
    line, span: line.firstElementChild, available: line.clientWidth, natural: line.firstElementChild.offsetWidth,
  }));
  const wrapped = [];
  for (const { line, span, available, natural } of limits) {
    if (available < 2 || !natural) continue;
    const scale = Math.min(1, (available - 1) / natural);
    const wrap = line.dataset.fitTitle === 'wrap'
      ? scale < 1
      : scale < .84 && /\S\s+\S/.test(span.textContent);
    if (wrap) {
      line.dataset.titleWrap = '';
      wrapped.push({ line, span, available });
    } else {
      line.style.setProperty('--title-scale', scale);
    }
  }
  const wrappedLimits = wrapped.map(({ line, span, available }) => ({ line, available, needed: span.scrollWidth }));
  for (const { line, available, needed } of wrappedLimits) {
    if (needed > available) line.style.setProperty('--title-wrap-scale', (available - 1) / needed);
  }
}

export function showFacts(show, includeDuration = false) {
  return [show.genre, show.ageRating, includeDuration && show.duration].filter(Boolean).join(' · ');
}

export function isImportant(show) {
  return Array.isArray(show.tags)
    && show.tags.some((tag) => String(tag).trim().toLowerCase() === 'важный');
}

export function ticketStatus(session, ticketUrl) {
  if (!session) return 'Даты уточняются';
  if (session.status === 'sold_out') return 'Билеты распроданы';
  if (session.demo) return 'Демо · продажи нет';
  if (session.ticketMode === 'box_office') return 'Уточнить билеты в кассе';
  if (session.status === 'unavailable') return 'Билеты недоступны';
  if (ticketUrl) return 'Билеты онлайн';
  return 'Ссылка на билеты не указана';
}

const FULL_MONTHS = {
  янв: 'января', фев: 'февраля', мар: 'марта', апр: 'апреля',
  май: 'мая', июн: 'июня', июл: 'июля', авг: 'августа',
  сен: 'сентября', окт: 'октября', ноя: 'ноября', дек: 'декабря',
};

const MONTH_NAMES = ['Январь', 'Февраль', 'Март', 'Апрель', 'Май', 'Июнь', 'Июль', 'Август', 'Сентябрь', 'Октябрь', 'Ноябрь', 'Декабрь'];
const LEGACY_MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];

export function monthCaption(key, includeYear = false) {
  const parts = /^(\d{4})-(0[1-9]|1[0-2])$/.exec(key);
  if (parts) {
    const [, year, month] = parts;
    return includeYear ? `${MONTH_NAMES[Number(month) - 1]} ${year}` : MONTH_NAMES[Number(month) - 1];
  }
  return MONTH_NAMES[LEGACY_MONTHS.indexOf(key)] ?? null;
}

export function sessionDate(session) {
  const [date = '', weekday] = String(session.dateLabel ?? '').split(', ');
  return {
    date: date.replace(/^(\d+)\s+([^\s.]+)\.?$/, (label, day, month) =>
      FULL_MONTHS[month] ? `${day} ${FULL_MONTHS[month]}` : label),
    time: [weekday, session.time].filter(Boolean).join(' · '),
  };
}
