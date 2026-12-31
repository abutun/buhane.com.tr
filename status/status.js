import {
    POLL_MS, normalizeOverview, normalizeDetail, normalizeIncidents, isStale,
    filteredMonitors, chartSegments
} from './model.js?v=20261008-mimefix';

const locale = document.documentElement.lang === 'tr' ? 'tr' : 'en';
const words = {
    en: {
        states: { UP: 'Operational', DOWN: 'Down', UNKNOWN: 'Unknown' },
        overall: { OPERATIONAL: 'All systems operational', PARTIAL_OUTAGE: 'Partial outage', MAJOR_OUTAGE: 'Major outage', UNKNOWN: 'Status not confirmed' },
        incidents: { ONGOING: 'Ongoing', RESOLVED: 'Resolved', UNKNOWN: 'Unknown' },
        loading: 'Loading monitoring data...', noData: 'No monitoring data available',
        waiting: 'Waiting for the first monitoring snapshot.', unavailable: 'Status data unavailable',
        outdated: 'Monitoring data is out of date', stale: 'Last known status',
        offline: 'Monitoring could not be refreshed. Last successful data is shown below.',
        unavailableNote: 'The monitoring API could not be reached. Availability cannot be confirmed.',
        staleNote: 'The latest snapshot is older than 3 minutes. Current availability cannot be confirmed.',
        updated: 'Last successful snapshot', next: 'Next update in', seconds: 's',
        allUp: 'All monitored targets are reporting operational.', outagesOne: 'monitor is reporting an outage', outages: 'monitors are reporting an outage',
        unknownsOne: 'monitor without a confirmed current status', unknowns: 'monitors without a confirmed current status', emptyInventory: 'No monitors are configured.',
        uptime: 'Uptime', coverage: 'Coverage', response: 'Response', average: 'Average response',
        today: 'Today', partial: 'Partial day', noObservation: 'No observed checks',
        lastCheck: 'Last check', window: 'Window', foundOne: 'monitor', found: 'monitors', noMatches: 'No monitors match this search.',
        noCategory: 'No monitors in this category.', service: 'Service', website: 'Website', renderer: 'Renderer',
        incidentsHeading: 'Recent incidents', incidentsEmpty: 'No incidents recorded in this window.', incidentsUnavailable: 'Incident data is unavailable.',
        incidentsOld: 'Last successful incident snapshot', more: 'Load more incidents', retry: 'Try again',
        downtime: 'Observed downtime', ended: 'Ended', recoveryUnknown: 'Recovery not confirmed',
        interrupted: 'Observation interrupted; recovery is not confirmed.', truncated: 'Started before retained history.',
        chartTitle: 'Hourly response time', chartNote: 'Hourly averages from observed checks. Gaps have no recorded measurements.',
        chartEmpty: 'No response-time measurements in this window.', measurements: 'Latest observed hours', samples: 'Samples',
        detailUnavailable: 'Monitor detail is unavailable.', incidentReason: 'Service is not reachable',
        publicMessage: 'Check message', refreshed: 'Refreshing', history: 'Daily availability', clear: 'Clear search'
    },
    tr: {
        states: { UP: 'Çalışıyor', DOWN: 'Kesinti', UNKNOWN: 'Bilinmiyor' },
        overall: { OPERATIONAL: 'Tüm sistemler çalışıyor', PARTIAL_OUTAGE: 'Kısmi kesinti', MAJOR_OUTAGE: 'Büyük kesinti', UNKNOWN: 'Durum doğrulanamadı' },
        incidents: { ONGOING: 'Devam ediyor', RESOLVED: 'Çözüldü', UNKNOWN: 'Bilinmiyor' },
        loading: 'İzleme verisi yükleniyor...', noData: 'İzleme verisi bulunamadı',
        waiting: 'İlk izleme verisi bekleniyor.', unavailable: 'Durum verisine erişilemiyor',
        outdated: 'İzleme verisi güncel değil', stale: 'Son bilinen durum',
        offline: 'İzleme yenilenemedi. Aşağıda son başarılı veri gösteriliyor.',
        unavailableNote: "İzleme API'sine ulaşılamadı. Erişilebilirlik doğrulanamıyor.",
        staleNote: 'Son veri 3 dakikadan eski. Güncel erişilebilirlik doğrulanamıyor.',
        updated: 'Son başarılı veri', next: 'Sonraki güncelleme', seconds: 'sn',
        allUp: 'İzlenen tüm hedefler çalışıyor.', outagesOne: 'hedef kesinti bildiriyor', outages: 'hedef kesinti bildiriyor',
        unknownsOne: 'hedefin güncel durumu doğrulanamadı', unknowns: 'hedefin güncel durumu doğrulanamadı', emptyInventory: 'Tanımlı hedef bulunmuyor.',
        uptime: 'Uptime', coverage: 'Kapsam', response: 'Yanıt', average: 'Ortalama yanıt',
        today: 'Bugün', partial: 'Kısmi gün', noObservation: 'Gözlenen kontrol yok',
        lastCheck: 'Son kontrol', window: 'Dönem', foundOne: 'hedef', found: 'hedef', noMatches: 'Aramaya uygun hedef bulunamadı.',
        noCategory: 'Bu kategoride hedef bulunmuyor.', service: 'Servis', website: 'Web sitesi', renderer: 'Renderer',
        incidentsHeading: 'Son kesintiler', incidentsEmpty: 'Bu dönemde kaydedilmiş kesinti yok.', incidentsUnavailable: 'Kesinti verisine erişilemiyor.',
        incidentsOld: 'Son başarılı kesinti verisi', more: 'Daha fazla kesinti', retry: 'Tekrar dene',
        downtime: 'Gözlenen kesinti', ended: 'Bitiş', recoveryUnknown: 'Düzelme doğrulanamadı',
        interrupted: 'Gözlem kesildi; düzelme doğrulanamadı.', truncated: 'Saklanan geçmişten önce başladı.',
        chartTitle: 'Saatlik yanıt süresi', chartNote: 'Gözlenen kontrollerin saatlik ortalaması. Boşluklarda ölçüm kaydı yoktur.',
        chartEmpty: 'Bu dönemde yanıt süresi ölçümü yok.', measurements: 'Son gözlenen saatler', samples: 'Örnek',
        detailUnavailable: 'Hedef ayrıntısına erişilemiyor.', incidentReason: 'Servise ulaşılamıyor',
        publicMessage: 'Kontrol mesajı', refreshed: 'Yenileniyor', history: 'Günlük erişilebilirlik', clear: 'Aramayı temizle'
    }
};
const copy = words[locale];
const language = locale === 'tr' ? 'tr-TR' : 'en-GB';
const api = document.body.dataset.statusApi.replace(/\/$/, '');
const $ = id => document.getElementById(id);
const state = {
    snapshot: null, days: 30, tab: 'services', query: '', error: false, loading: false,
    controller: null, timer: null, nextAt: 0, stale: false,
    incidents: null, incidentPage: 0, incidentError: false, incidentLoading: false,
    incidentController: null, detail: null
};

// The icon nodes are from the bundled Lucide set, not API-supplied markup.
const icons = {
    server: [['rect', { width: '20', height: '8', x: '2', y: '2', rx: '2' }], ['rect', { width: '20', height: '8', x: '2', y: '14', rx: '2' }], ['line', { x1: '6', x2: '6.01', y1: '6', y2: '6' }], ['line', { x1: '6', x2: '6.01', y1: '18', y2: '18' }]],
    globe: [['circle', { cx: '12', cy: '12', r: '10' }], ['path', { d: 'M12 2a14.5 14.5 0 0 0 0 20 14.5 14.5 0 0 0 0-20' }], ['path', { d: 'M2 12h20' }]],
    activity: [['path', { d: 'M22 12h-2.48a2 2 0 0 0-1.93 1.46l-2.35 8.36a.25.25 0 0 1-.48 0L9.24 2.18a.25.25 0 0 0-.48 0l-2.35 8.36A2 2 0 0 1 4.49 12H2' }]]
};

function element(tag, className = '', text = null) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== null) node.textContent = String(text);
    return node;
}

function svgElement(tag, attrs = {}) {
    const node = document.createElementNS('http://www.w3.org/2000/svg', tag);
    for (const [key, value] of Object.entries(attrs)) node.setAttribute(key, value);
    return node;
}

function icon(type) {
    const svg = svgElement('svg', { viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', 'stroke-width': '1.5', 'stroke-linecap': 'round', 'stroke-linejoin': 'round', 'aria-hidden': 'true', class: 'monitor-icon' });
    for (const [tag, attrs] of icons[type]) svg.append(svgElement(tag, attrs));
    return svg;
}

function date(value, short = false) {
    if (!value) return '—';
    return new Intl.DateTimeFormat(language, {
        timeZone: 'UTC', day: 'numeric', month: 'short',
        ...(short ? {} : { year: 'numeric', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' })
    }).format(new Date(value)) + (short ? '' : ' UTC');
}

function percent(value, digits = 3) {
    return value === null ? '—' : new Intl.NumberFormat(language, { minimumFractionDigits: digits, maximumFractionDigits: digits }).format(value) + '%';
}

function millis(value) {
    return value === null ? '—' : new Intl.NumberFormat(language, { maximumFractionDigits: 0 }).format(value) + ' ms';
}

function duration(value) {
    if (value === null) return '—';
    const seconds = Math.floor(value);
    if (seconds < 60) return seconds + 's';
    if (seconds < 3600) return Math.floor(seconds / 60) + 'm ' + seconds % 60 + 's';
    return Math.floor(seconds / 3600) + 'h ' + Math.floor(seconds % 3600 / 60) + 'm';
}

function message(value) {
    if (value === 'Operational') return copy.states.UP;
    if (value === 'Service is not reachable') return copy.incidentReason;
    return value;
}

async function request(path, signal) {
    const controller = new AbortController();
    const abort = () => controller.abort();
    if (signal?.aborted) controller.abort();
    signal?.addEventListener('abort', abort, { once: true });
    const timeout = setTimeout(abort, 12_000);
    try {
        const response = await fetch(api + path, {
            signal: controller.signal, credentials: 'omit', cache: 'no-store',
            headers: { Accept: 'application/json' }
        });
        if (!response.ok) throw new Error('Monitoring response ' + response.status);
        return await response.json();
    } finally {
        clearTimeout(timeout);
        signal?.removeEventListener('abort', abort);
    }
}

function statusLabel(status, stale = false) {
    const node = element('div', 'monitor-state');
    node.dataset.state = status;
    const dot = element('span', 'status-dot');
    dot.setAttribute('aria-hidden', 'true');
    const text = element('span', '', copy.states[status]);
    if (stale) text.append(element('small', '', copy.stale));
    node.append(dot, text);
    return node;
}

function metrics(monitor, detail = false) {
    const group = element('div', detail ? 'monitor-metrics detail-metrics' : 'monitor-metrics');
    for (const [value, label] of [
        [percent(monitor.uptimePercent), copy.uptime],
        [percent(monitor.coveragePercent), copy.coverage],
        [millis(detail ? monitor.averageResponseTimeMillis : monitor.responseTimeMillis), detail ? copy.average : copy.response]
    ]) {
        const cell = element('div');
        cell.append(element('strong', '', value), element('small', '', label));
        group.append(cell);
    }
    return group;
}

function history(monitor, snapshot) {
    const wrapper = element('div', 'history');
    const bars = element('div', 'history-bars');
    bars.setAttribute('role', 'group');
    bars.setAttribute('aria-label', monitor.name + ' · ' + copy.history);
    const today = new Date().toISOString().slice(0, 10);
    for (const [index, day] of monitor.dailyHistory.entries()) {
        const partial = day.date === snapshot.windowEnd.slice(0, 10);
        const text = [date(day.date + 'T00:00:00Z', true) + ' UTC',
            copy.states[day.status],
            day.uptimePercent === null ? copy.noObservation : copy.uptime + ': ' + percent(day.uptimePercent),
            copy.coverage + ': ' + percent(day.coveragePercent),
            ...(partial ? [copy.partial] : [])].join('\n');
        const bar = element('button', 'history-day');
        bar.type = 'button';
        bar.dataset.state = day.status;
        bar.dataset.partial = String(partial);
        bar.dataset.focus = monitor.id + ':' + day.date;
        bar.tabIndex = index === 0 ? 0 : -1;
        bar.setAttribute('aria-label', text.replaceAll('\n', ', '));
        const show = () => showTooltip(bar, text);
        bar.addEventListener('pointerenter', show);
        bar.addEventListener('focus', show);
        bar.addEventListener('click', show);
        bar.addEventListener('pointerleave', hideTooltip);
        bar.addEventListener('blur', hideTooltip);
        bar.addEventListener('keydown', event => {
            let next = index;
            if (event.key === 'ArrowRight') next = Math.min(index + 1, monitor.dailyHistory.length - 1);
            else if (event.key === 'ArrowLeft') next = Math.max(0, index - 1);
            else if (event.key === 'Home') next = 0;
            else if (event.key === 'End') next = monitor.dailyHistory.length - 1;
            else if (event.key === 'Escape') { hideTooltip(); return; }
            else return;
            event.preventDefault();
            bar.tabIndex = -1;
            bars.children[next].tabIndex = 0;
            bars.children[next].focus();
        });
        bars.append(bar);
    }
    const range = element('div', 'history-dates');
    range.append(element('span', '', date(snapshot.windowStart, true)),
        element('span', '', (snapshot.windowEnd.slice(0, 10) === today ? copy.today : date(snapshot.windowEnd, true)) + ' · UTC'));
    wrapper.append(bars, range);
    return wrapper;
}

let tooltipTarget = null;
function showTooltip(target, text) {
    hideTooltip();
    tooltipTarget = target;
    target.setAttribute('aria-describedby', 'history-tooltip');
    const tooltip = $('history-tooltip');
    const layer = target.closest('dialog') || document.body;
    if (tooltip.parentElement !== layer) layer.append(tooltip);
    tooltip.textContent = text;
    tooltip.hidden = false;
    const rect = target.getBoundingClientRect();
    const box = tooltip.getBoundingClientRect();
    tooltip.style.left = Math.max(12, Math.min(window.innerWidth - box.width - 12, rect.left - box.width / 2)) + 'px';
    tooltip.style.top = (rect.top >= box.height + 12 ? rect.top - box.height - 8 : Math.min(window.innerHeight - box.height - 12, rect.bottom + 8)) + 'px';
}

function hideTooltip() {
    tooltipTarget?.removeAttribute('aria-describedby');
    tooltipTarget = null;
    $('history-tooltip').hidden = true;
}

function renderSummary() {
    const snapshot = state.snapshot;
    state.stale = !!snapshot && (state.error || isStale(snapshot));
    const unavailable = state.error || (snapshot && isStale(snapshot));
    const overall = unavailable ? 'UNKNOWN' : snapshot?.overallStatus || 'UNKNOWN';
    $('status-banner').dataset.state = overall;
    $('overall-status').textContent = unavailable ? (state.error ? copy.unavailable : copy.outdated) : snapshot ? copy.overall[overall] : state.loading ? copy.loading : copy.unavailable;
    $('overall-message').textContent = unavailable ? (snapshot ? copy.stale + ': ' + date(snapshot.generatedAt) : copy.unavailableNote) : !snapshot ? copy.waiting :
        !snapshot.counts.total ? copy.emptyInventory : snapshot.counts.down ? snapshot.counts.down + ' ' + (snapshot.counts.down === 1 ? copy.outagesOne : copy.outages) :
            snapshot.counts.unknown ? snapshot.counts.unknown + ' ' + (snapshot.counts.unknown === 1 ? copy.unknownsOne : copy.unknowns) : copy.allUp;
    $('fetch-error').hidden = !unavailable;
    $('fetch-error').textContent = state.error ? (snapshot ? copy.offline : copy.unavailableNote) : copy.staleNote;
    for (const key of ['total', 'up', 'down', 'unknown']) $('count-' + key).textContent = snapshot ? snapshot.counts[key] : '—';
    for (const tab of ['services', 'websites']) {
        $(tab + '-total').textContent = snapshot ? filteredMonitors(snapshot.monitors, tab).length : '—';
    }
    $('refresh-status').disabled = state.loading;
    $('monitor-panel').setAttribute('aria-busy', String(state.loading));
    renderClock();
}

function renderClock() {
    $('last-updated').textContent = state.snapshot ? copy.updated + ': ' + date(state.snapshot.generatedAt) : copy.noData;
    $('next-update').textContent = state.loading ? copy.refreshed + '...' : copy.next + ' ' + Math.max(0, Math.ceil((state.nextAt - Date.now()) / 1000)) + ' ' + copy.seconds;
    if (state.detail?.data) renderDetailFreshness(state.detail);
}

function renderList() {
    const list = $('monitor-list');
    const focus = list.contains(document.activeElement) ? document.activeElement.dataset.focus : null;
    hideTooltip();
    const fragment = document.createDocumentFragment();
    if (!state.snapshot) {
        fragment.append(element('p', 'status-empty', state.loading ? copy.loading : copy.noData));
    } else {
        const monitors = filteredMonitors(state.snapshot.monitors, state.tab, state.query);
        if (!monitors.length) fragment.append(element('p', 'status-empty', state.query ? copy.noMatches : copy.noCategory));
        for (const monitor of monitors) {
            const row = element('article', 'monitor-row');
            row.dataset.monitorId = monitor.id;
            const main = element('div', 'monitor-main');
            main.append(icon(monitor.type === 'WEBSITE' ? 'globe' : monitor.type === 'RENDERER' ? 'activity' : 'server'));
            const open = element('button', 'monitor-open');
            open.type = 'button';
            open.dataset.focus = monitor.id;
            open.setAttribute('aria-haspopup', 'dialog');
            open.append(element('strong', '', monitor.name), element('small', '', monitor.type === 'WEBSITE' ? copy.website : monitor.type === 'RENDERER' ? copy.renderer : 'API'));
            open.addEventListener('click', () => openDetail(monitor.id));
            main.append(open, history(monitor, state.snapshot));
            row.append(main, statusLabel(monitor.status, state.stale), metrics(monitor));
            fragment.append(row);
        }
        $('list-note').textContent = monitors.length + ' ' + (monitors.length === 1 ? copy.foundOne : copy.found) + ' · ' + date(state.snapshot.windowStart, true) + ' – ' + date(state.snapshot.windowEnd, true) + ' UTC';
    }
    list.replaceChildren(fragment);
    if (focus) {
        const target = Array.from(list.querySelectorAll('[data-focus]')).find(node => node.dataset.focus === focus);
        if (target) {
            if (target.classList.contains('history-day')) {
                for (const bar of target.parentElement.children) bar.tabIndex = bar === target ? 0 : -1;
            }
            target.focus({ preventScroll: true });
        }
    }
    $('monitor-panel').setAttribute('aria-labelledby', 'tab-' + state.tab);
    document.querySelector('.monitor-columns > span').textContent = state.tab === 'websites' ? copy.website : copy.service;
}

function incidentRows(snapshot, container, { error = false, detail = false } = {}) {
    container.replaceChildren();
    if (error) container.append(element('p', 'status-error', copy.incidentsUnavailable + (snapshot ? ' ' + copy.incidentsOld + ': ' + date(snapshot.generatedAt) : '')));
    if (!snapshot) {
        if (!error) container.append(element('p', 'status-empty', copy.loading));
        return;
    }
    if (isStale(snapshot)) container.append(element('p', 'status-error', copy.incidentsOld + ': ' + date(snapshot.generatedAt)));
    if (!snapshot.items.length && !error) container.append(element('p', 'status-empty', copy.incidentsEmpty));
    for (const item of snapshot.items) {
        const row = element('article', 'incident-row');
        if (!detail) row.append(element('span', 'incident-name', item.monitorName));
        const status = statusLabel(item.status === 'RESOLVED' ? 'UP' : item.status === 'ONGOING' ? 'DOWN' : 'UNKNOWN', error || isStale(snapshot));
        status.querySelector('span:not(.status-dot)').firstChild.textContent = copy.incidents[item.status];
        const description = element('div', 'incident-description', message(item.message));
        description.append(element('small', '', copy.downtime + ': ' + duration(item.observedDowntimeSeconds)));
        if (item.status === 'UNKNOWN') description.append(element('small', '', copy.interrupted));
        description.append(element('small', '', item.endedAt && item.status === 'RESOLVED' ? copy.ended + ': ' + date(item.endedAt) : copy.recoveryUnknown));
        if (item.truncated) description.append(element('small', '', copy.truncated));
        row.append(status, element('time', 'incident-time', date(item.startedAt)), description);
        container.append(row);
    }
}

function renderIncidents() {
    incidentRows(state.incidents, $('incident-list'), { error: state.incidentError || state.error });
    $('incidents-updated').textContent = state.incidents ? date(state.incidents.generatedAt) : '';
    $('more-incidents').hidden = !state.incidents?.hasMore;
    $('more-incidents').setAttribute('aria-disabled', String(state.incidentLoading));
}

function mergeIncidents(previous, next) {
    const items = new Map(previous.items.map(item => [item.id, item]));
    next.items.forEach(item => items.set(item.id, item));
    return { ...previous, items: Array.from(items.values()), totalElements: next.totalElements, page: next.page, size: next.size, hasMore: next.hasMore };
}

async function loadIncidents(page = 0) {
    if (state.incidentLoading && page > 0) return;
    state.incidentController?.abort();
    const controller = new AbortController();
    state.incidentController = controller;
    state.incidentLoading = true;
    $('more-incidents').setAttribute('aria-disabled', 'true');
    try {
        const raw = await request('/status/incidents?days=' + state.days + '&page=' + page + '&size=20', controller.signal);
        const next = normalizeIncidents(raw, page);
        if (controller !== state.incidentController) return;
        state.incidents = page && state.incidents ? mergeIncidents(state.incidents, next) : next;
        state.incidentPage = page;
        state.incidentError = false;
    } catch {
        if (controller !== state.incidentController || controller.signal.aborted) return;
        state.incidentError = true;
    } finally {
        if (controller === state.incidentController) {
            state.incidentLoading = false;
            renderIncidents();
        }
    }
}

async function loadOverview(days = state.days) {
    clearTimeout(state.timer);
    state.controller?.abort();
    const controller = new AbortController();
    state.controller = controller;
    state.loading = true;
    renderSummary();
    if (!state.snapshot) renderList();
    try {
        const raw = await request('/status?days=' + days, controller.signal);
        const next = normalizeOverview(raw, days);
        if (controller !== state.controller) return;
        const changedWindow = state.days !== days;
        state.snapshot = next;
        state.days = days;
        state.error = false;
        if (changedWindow) {
            state.incidentController?.abort();
            state.incidents = null;
            state.incidentPage = 0;
            state.incidentError = false;
            renderIncidents();
        }
        loadIncidents();
        if (state.detail) openDetail(state.detail.id);
    } catch {
        if (controller !== state.controller || controller.signal.aborted) return;
        state.error = true;
    } finally {
        if (controller === state.controller) {
            state.loading = false;
            state.nextAt = Date.now() + POLL_MS;
            $('history-window').value = String(state.days);
            renderSummary();
            renderList();
            renderIncidents();
            state.timer = setTimeout(() => loadOverview(), POLL_MS);
        }
    }
}

function responseChart(data) {
    const fragment = document.createDocumentFragment();
    fragment.append(element('h3', 'detail-section-title', copy.chartTitle));
    const segments = chartSegments(data.responseTimeHistory);
    const points = segments.flat();
    if (!points.length) {
        fragment.append(element('p', 'status-empty', copy.chartEmpty));
        return fragment;
    }
    const start = Date.parse(points[0].at);
    const end = Date.parse(points.at(-1).at);
    const max = Math.max(1, ...points.map(point => point.averageResponseTimeMillis));
    const x = point => 8 + (Date.parse(point.at) - start) / Math.max(3_600_000, end - start) * 624;
    const y = point => 152 - point.averageResponseTimeMillis / max * 144;
    const plot = element('div', 'response-plot');
    const scale = element('div', 'response-scale');
    scale.setAttribute('aria-hidden', 'true');
    for (const value of [max, max / 2, 0]) scale.append(element('span', '', new Intl.NumberFormat(language, { maximumFractionDigits: 0 }).format(value)));
    const svg = svgElement('svg', { viewBox: '0 0 640 160', preserveAspectRatio: 'none', class: 'response-chart', role: 'img', 'aria-label': copy.chartTitle + ', ms, ' + points.length + ' ' + copy.samples + ', UTC' });
    for (const value of [0, max / 2, max]) {
        const at = 152 - value / max * 144;
        svg.append(svgElement('line', { x1: '8', x2: '632', y1: at, y2: at, class: 'chart-rule' }));
    }
    for (const segment of segments) {
        if (segment.length > 1) svg.append(svgElement('polyline', { class: 'chart-line', points: segment.map(point => x(point) + ',' + y(point)).join(' ') }));
        for (const point of segment) svg.append(svgElement('circle', { class: 'chart-point', cx: x(point), cy: y(point), r: '2.5' }));
    }
    plot.append(scale, svg);
    const axis = element('div', 'response-axis');
    axis.append(element('span', '', date(points[0].at)), element('span', '', date(points.at(-1).at)));
    fragment.append(element('p', 'response-caption', 'ms'), plot, axis, element('p', 'response-caption', copy.chartNote));
    const details = element('details', 'response-table');
    const summary = element('summary', '', copy.measurements);
    summary.dataset.focus = 'detail-hours';
    details.append(summary);
    const table = element('table');
    const heading = element('tr');
    for (const label of ['UTC', copy.average, copy.samples]) heading.append(element('th', '', label));
    const head = element('thead');
    head.append(heading);
    const body = element('tbody');
    for (const point of points.slice(-24)) {
        const row = element('tr');
        for (const value of [date(point.at), millis(point.averageResponseTimeMillis), point.samples]) row.append(element('td', '', value));
        body.append(row);
    }
    table.append(head, body);
    details.append(table);
    fragment.append(details);
    return fragment;
}

function renderDetailFreshness(context) {
    const badge = $('detail-status');
    if (!badge || !context.data) return;
    const stale = context.error || isStale(context.data);
    badge.replaceChildren(statusLabel(context.data.monitor.status, stale));
    $('detail-freshness').textContent = (stale ? copy.stale : copy.updated) + ': ' + date(context.data.generatedAt);
}

function renderDetail(context) {
    const target = $('detail-content');
    const focus = target.contains(document.activeElement) ? document.activeElement.dataset.focus : null;
    const hoursOpen = target.querySelector('.response-table')?.open;
    hideTooltip();
    target.replaceChildren();
    if (!context.data) target.append(element('p', context.error ? 'status-error' : 'status-empty', context.error ? copy.detailUnavailable : copy.loading));
    else {
        const data = context.data;
        const meta = element('div', 'detail-meta');
        const badge = element('div');
        badge.id = 'detail-status';
        const freshness = element('p');
        freshness.id = 'detail-freshness';
        meta.append(badge, element('span', '', copy.lastCheck + ': ' + date(data.monitor.lastCheckedAt)), freshness);
        target.append(meta);
        if (context.error) target.append(element('p', 'status-error', copy.detailUnavailable + ' ' + copy.stale));
        target.append(metrics(data.monitor, true), history(data.monitor, data));
        target.append(element('p', 'response-caption', copy.publicMessage + ': ' + message(data.monitor.message)));
        target.append(responseChart(data));
        renderDetailFreshness(context);
    }
    if (context.error) {
        const retry = element('button', 'status-more', copy.retry);
        retry.type = 'button';
        retry.dataset.focus = 'detail-retry';
        retry.addEventListener('click', () => openDetail(context.id));
        target.append(retry);
    }
    target.append(element('h3', 'detail-section-title', copy.incidentsHeading));
    const incidents = element('div');
    incidentRows(context.incidents, incidents, { error: context.incidentError, detail: true });
    target.append(incidents);
    if (context.incidents) target.append(element('p', 'response-caption', copy.incidentsOld + ': ' + date(context.incidents.generatedAt)));
    if (context.incidents?.hasMore) {
        const more = element('button', 'status-more', copy.more);
        more.type = 'button';
        more.dataset.focus = 'detail-more';
        more.setAttribute('aria-disabled', String(context.incidentLoading));
        more.addEventListener('click', () => loadDetailIncidentPage(context));
        target.append(more);
    }
    const hours = target.querySelector('.response-table');
    if (hours) hours.open = !!hoursOpen;
    if (focus) {
        const next = Array.from(target.querySelectorAll('[data-focus]')).find(node => node.dataset.focus === focus);
        if (next?.classList.contains('history-day')) {
            for (const bar of next.parentElement.children) bar.tabIndex = bar === next ? 0 : -1;
        }
        (next || $('close-detail')).focus({ preventScroll: true });
    }
}

async function openDetail(id) {
    const monitor = state.snapshot?.monitors.find(item => item.id === id);
    if (!monitor) return;
    const previous = state.detail;
    previous?.controller.abort();
    const sameWindow = previous?.id === id && previous.days === state.days;
    const context = {
        id, days: state.days, controller: new AbortController(),
        data: sameWindow ? previous.data : null,
        incidents: sameWindow ? previous.incidents : null,
        page: sameWindow ? previous.page : 0, error: false, incidentError: false, incidentLoading: true
    };
    state.detail = context;
    $('detail-title').textContent = monitor.name;
    $('detail-type').textContent = monitor.type === 'WEBSITE' ? copy.website : monitor.type === 'RENDERER' ? copy.renderer : 'API';
    renderDetail(context);
    if (!$('monitor-dialog').open) $('monitor-dialog').showModal();
    const results = await Promise.allSettled([
        request('/status/monitors/' + encodeURIComponent(id) + '?days=' + context.days, context.controller.signal)
            .then(raw => normalizeDetail(raw, context.days, id)),
        request('/status/incidents?days=' + context.days + '&page=0&size=20&monitorId=' + encodeURIComponent(id), context.controller.signal)
            .then(raw => normalizeIncidents(raw, 0, id))
    ]);
    if (state.detail !== context || context.controller.signal.aborted) return;
    if (results[0].status === 'fulfilled') context.data = results[0].value;
    else context.error = true;
    if (results[1].status === 'fulfilled') { context.incidents = results[1].value; context.page = 0; }
    else context.incidentError = true;
    context.incidentLoading = false;
    renderDetail(context);
}

async function loadDetailIncidentPage(context) {
    if (context.incidentLoading) return;
    context.incidentLoading = true;
    renderDetail(context);
    const page = context.page + 1;
    try {
        const raw = await request('/status/incidents?days=' + context.days + '&page=' + page + '&size=20&monitorId=' + encodeURIComponent(context.id), context.controller.signal);
        const next = normalizeIncidents(raw, page, context.id);
        if (state.detail !== context) return;
        context.incidents = mergeIncidents(context.incidents, next);
        context.page = page;
        context.incidentError = false;
    } catch {
        if (state.detail !== context || context.controller.signal.aborted) return;
        context.incidentError = true;
    } finally {
        if (state.detail === context) { context.incidentLoading = false; renderDetail(context); }
    }
}

function selectTab(tab) {
    state.tab = tab;
    for (const item of document.querySelectorAll('[data-tab]')) {
        const selected = item.dataset.tab === tab;
        item.setAttribute('aria-selected', String(selected));
        item.tabIndex = selected ? 0 : -1;
    }
    renderList();
}

for (const button of document.querySelectorAll('[data-tab]')) {
    button.addEventListener('click', () => selectTab(button.dataset.tab));
    button.addEventListener('keydown', event => {
        if (!['ArrowRight', 'ArrowLeft', 'Home', 'End'].includes(event.key)) return;
        event.preventDefault();
        const tab = event.key === 'Home' ? 'services' : event.key === 'End' ? 'websites' : state.tab === 'services' ? 'websites' : 'services';
        selectTab(tab);
        $('tab-' + tab).focus();
    });
}
$('monitor-search').addEventListener('input', event => { state.query = event.target.value; renderList(); });
$('history-window').addEventListener('change', event => loadOverview(Number(event.target.value)));
$('refresh-status').addEventListener('click', () => loadOverview());
$('more-incidents').addEventListener('click', () => loadIncidents(state.incidentPage + 1));
$('close-detail').addEventListener('click', () => $('monitor-dialog').close());
$('monitor-dialog').addEventListener('close', () => {
    state.detail?.controller.abort();
    state.detail = null;
    hideTooltip();
});
document.addEventListener('keydown', event => { if (event.key === 'Escape') hideTooltip(); });
window.addEventListener('scroll', hideTooltip, { passive: true, capture: true });
window.addEventListener('resize', hideTooltip);
window.addEventListener('offline', () => { state.error = true; renderSummary(); renderList(); renderIncidents(); });
window.addEventListener('online', () => loadOverview());
document.addEventListener('visibilitychange', () => {
    if (!document.hidden && !state.loading && Date.now() >= state.nextAt) loadOverview();
});
setInterval(() => {
    const stale = !!state.snapshot && (state.error || isStale(state.snapshot));
    if (stale !== state.stale) { renderSummary(); renderList(); }
    renderClock();
}, 1000);
loadOverview();
