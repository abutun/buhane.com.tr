export const POLL_MS = 60_000;
export const STALE_MS = 180_000;
const DAY_MS = 86_400_000;
const STATES = new Set(['UP', 'DOWN', 'UNKNOWN']);
const TYPES = new Set(['API', 'RENDERER', 'WEBSITE']);

export function timestamp(value) {
    return typeof value === 'string' && Number.isFinite(Date.parse(value)) ? value : null;
}

export function number(value, maximum = Infinity) {
    return typeof value === 'number' && Number.isFinite(value) && value >= 0 && value <= maximum ? value : null;
}

function text(value, maximum = 500) {
    return typeof value === 'string' ? value.slice(0, maximum) : '';
}

export function utcDays(windowStart, days) {
    const start = Date.parse(windowStart);
    return Array.from({ length: days }, (_, index) => new Date(start + index * DAY_MS).toISOString().slice(0, 10));
}

export function normalizeMonitor(raw, dates) {
    if (!raw || !text(raw.id, 256) || !text(raw.name, 200) || !TYPES.has(raw.type)) {
        throw new Error('Invalid monitor');
    }
    const byDate = new Map();
    for (const day of Array.isArray(raw.dailyHistory) ? raw.dailyHistory : []) {
        if (!day || !dates.includes(day.date)) continue;
        byDate.set(day.date, {
            date: day.date,
            status: STATES.has(day.status) ? day.status : 'UNKNOWN',
            uptimePercent: number(day.uptimePercent, 100),
            coveragePercent: number(day.coveragePercent, 100),
            observedSeconds: number(day.observedSeconds),
            averageResponseTimeMillis: number(day.averageResponseTimeMillis)
        });
    }
    return {
        id: text(raw.id, 256), name: text(raw.name, 200), type: raw.type,
        status: STATES.has(raw.status) ? raw.status : 'UNKNOWN',
        lastCheckedAt: timestamp(raw.lastCheckedAt), message: text(raw.message),
        responseTimeMillis: number(raw.responseTimeMillis),
        averageResponseTimeMillis: number(raw.averageResponseTimeMillis),
        uptimePercent: number(raw.uptimePercent, 100), coveragePercent: number(raw.coveragePercent, 100),
        observedSeconds: number(raw.observedSeconds),
        dailyHistory: dates.map(date => byDate.get(date) || {
            date, status: 'UNKNOWN', uptimePercent: null, coveragePercent: 0,
            observedSeconds: 0, averageResponseTimeMillis: null
        })
    };
}

function windowOf(raw, days) {
    const start = timestamp(raw?.windowStart);
    const end = timestamp(raw?.windowEnd);
    const generatedAt = timestamp(raw?.generatedAt);
    if (!start || !end || !generatedAt || !Number.isInteger(days) || days < 1 || days > 30) {
        throw new Error('Invalid status window');
    }
    const dates = utcDays(start, days);
    if (!start.endsWith('T00:00:00Z') || dates.at(-1) !== end.slice(0, 10) || Date.parse(start) > Date.parse(end)) {
        throw new Error('Inconsistent status window');
    }
    return { generatedAt, windowStart: start, windowEnd: end, days, dates };
}

export function countsOf(monitors) {
    return monitors.reduce((counts, monitor) => {
        counts.total++;
        counts[{ UP: 'up', DOWN: 'down', UNKNOWN: 'unknown' }[monitor.status]]++;
        return counts;
    }, { total: 0, up: 0, down: 0, unknown: 0 });
}

export function normalizeOverview(raw, days) {
    const window = windowOf(raw, days);
    if (!Array.isArray(raw.monitors) || raw.monitors.length > 1000) throw new Error('Invalid monitor inventory');
    const monitors = raw.monitors.map(item => normalizeMonitor(item, window.dates));
    if (new Set(monitors.map(item => item.id)).size !== monitors.length) throw new Error('Duplicate monitor');
    const counts = countsOf(monitors);
    if (Object.keys(counts).some(key => raw.counts?.[key] !== counts[key])) throw new Error('Inconsistent monitor counts');
    const allowed = new Set(['OPERATIONAL', 'PARTIAL_OUTAGE', 'MAJOR_OUTAGE', 'UNKNOWN']);
    let overallStatus = allowed.has(raw.overallStatus) ? raw.overallStatus : 'UNKNOWN';
    if (!counts.total) overallStatus = 'UNKNOWN';
    if (overallStatus === 'OPERATIONAL' && (counts.down || counts.unknown)) throw new Error('Inconsistent overall status');
    return { ...window, counts, monitors, overallStatus };
}

export function isStale(snapshot, now = Date.now()) {
    const at = Date.parse(snapshot?.generatedAt);
    return !Number.isFinite(at) || now - at > STALE_MS || at - now > POLL_MS;
}

export function filteredMonitors(monitors, tab, query = '') {
    const needle = query.trim().toLocaleLowerCase();
    const priority = { DOWN: 0, UNKNOWN: 1, UP: 2 };
    return monitors.filter(item => (tab === 'websites' ? item.type === 'WEBSITE' : item.type !== 'WEBSITE') &&
        (item.name.toLocaleLowerCase().includes(needle) || item.id.toLocaleLowerCase().includes(needle)))
        .sort((a, b) => priority[a.status] - priority[b.status] || a.name.localeCompare(b.name));
}

export function normalizeDetail(raw, days, id) {
    const window = windowOf(raw, days);
    const monitor = normalizeMonitor(raw.monitor, window.dates);
    if (monitor.id !== id) throw new Error('Wrong monitor detail');
    const responseTimeHistory = (Array.isArray(raw.responseTimeHistory) ? raw.responseTimeHistory : [])
        .filter(item => timestamp(item?.at))
        .map(item => ({ at: item.at, averageResponseTimeMillis: number(item.averageResponseTimeMillis), samples: number(item.samples) }))
        .filter(item => Date.parse(item.at) >= Date.parse(window.windowStart) && Date.parse(item.at) <= Date.parse(window.windowEnd))
        .sort((a, b) => Date.parse(a.at) - Date.parse(b.at));
    return { ...window, monitor, responseTimeHistory };
}

export function chartSegments(history) {
    const segments = [];
    let segment = [];
    for (const point of history) {
        const previous = segment.at(-1);
        if (point.averageResponseTimeMillis === null || !point.samples ||
            (previous && Date.parse(point.at) - Date.parse(previous.at) > 5_400_000)) {
            if (segment.length) segments.push(segment);
            segment = [];
        }
        if (point.averageResponseTimeMillis !== null && point.samples > 0) segment.push(point);
    }
    if (segment.length) segments.push(segment);
    return segments;
}

export function normalizeIncidents(raw, page, monitorId = null) {
    if (!timestamp(raw?.generatedAt) || raw.page !== page || !Number.isInteger(raw.totalElements) || raw.totalElements < 0 ||
        !Array.isArray(raw.items) || raw.items.length > 100 || (monitorId && raw.items.some(item => item.monitorId !== monitorId))) {
        throw new Error('Invalid incidents');
    }
    if (!Number.isInteger(raw.size) || raw.size < 1 || raw.size > 100 || raw.items.length > raw.size) throw new Error('Invalid incident page size');
    return {
        generatedAt: raw.generatedAt, totalElements: raw.totalElements, page, size: raw.size,
        hasMore: page < 1000 && raw.items.length > 0 && (page + 1) * raw.size < raw.totalElements,
        items: raw.items.map(item => {
            if (!item || !['number', 'string'].includes(typeof item.id) || !text(item.monitorId, 256) || !timestamp(item.startedAt)) throw new Error('Invalid incident');
            const endedAt = timestamp(item.endedAt);
            const status = ['ONGOING', 'RESOLVED', 'UNKNOWN'].includes(item.status) ? item.status : 'UNKNOWN';
            return {
                id: String(item.id), monitorId: text(item.monitorId, 256), monitorName: text(item.monitorName, 200),
                startedAt: item.startedAt, endedAt, message: text(item.message),
                status: status === 'RESOLVED' && (!endedAt || Date.parse(endedAt) < Date.parse(item.startedAt)) ? 'UNKNOWN' : status,
                observedDowntimeSeconds: number(item.observedDowntimeSeconds), truncated: item.truncated === true
            };
        })
    };
}
