import test from 'node:test';
import assert from 'node:assert/strict';
import {
    normalizeOverview, normalizeMonitor, normalizeDetail, normalizeIncidents,
    filteredMonitors, utcDays, isStale, chartSegments, number
} from '../../status/model.mjs';

const generatedAt = '2026-10-08T14:00:00Z';
function payload(days = 30, total = 54) {
    const windowStart = new Date(Date.parse('2026-10-08T00:00:00Z') - (days - 1) * 86_400_000).toISOString().replace('.000Z', 'Z');
    return {
        generatedAt, windowStart, windowEnd: generatedAt, overallStatus: 'OPERATIONAL',
        counts: { total, up: total, down: 0, unknown: 0 },
        monitors: Array.from({ length: total }, (_, index) => ({
            id: 'monitor-' + index, name: 'Monitor ' + index,
            type: index < 11 ? 'API' : index < 13 ? 'RENDERER' : 'WEBSITE', status: 'UP',
            uptimePercent: 100, coveragePercent: .18, observedSeconds: 4500,
            responseTimeMillis: index, averageResponseTimeMillis: index,
            lastCheckedAt: generatedAt, message: 'Operational',
            dailyHistory: [{ date: '2026-10-08', status: 'UP', uptimePercent: 100, coveragePercent: 8, observedSeconds: 4500 }]
        }))
    };
}
function incidentPage(overrides = {}) {
    return { generatedAt, page: 0, size: 20, totalElements: 1, items: [{
        id: 1, monitorId: 'monitor-0', monitorName: 'Monitor 0', startedAt: '2026-10-08T13:00:00Z',
        endedAt: null, status: 'ONGOING', observedDowntimeSeconds: 60, message: 'Service is not reachable'
    }], ...overrides };
}

test('overview includes the entire inventory, not just the default 50-item page', () => {
    const data = normalizeOverview(payload(), 30);
    assert.equal(data.monitors.length, 54);
    assert.equal(filteredMonitors(data.monitors, 'services').length, 13);
    assert.equal(filteredMonitors(data.monitors, 'websites').length, 41);
});
test('unknown days remain unknown with no fabricated uptime', () => {
    const monitor = normalizeOverview(payload(), 30).monitors[0];
    assert.equal(monitor.dailyHistory.length, 30);
    assert.equal(monitor.dailyHistory[0].date, '2026-09-09');
    assert.equal(monitor.dailyHistory[0].status, 'UNKNOWN');
    assert.equal(monitor.dailyHistory[0].uptimePercent, null);
    assert.equal(monitor.dailyHistory[0].coveragePercent, 0);
    assert.equal(monitor.coveragePercent, .18);
    assert.equal(monitor.responseTimeMillis, 0);
});
test('daily outage is not overwritten by current recovered state', () => {
    const raw = payload();
    raw.monitors[0].dailyHistory[0].status = 'DOWN';
    const data = normalizeOverview(raw, 30);
    assert.equal(data.monitors[0].status, 'UP');
    assert.equal(data.monitors[0].dailyHistory.at(-1).status, 'DOWN');
});
test('one- and seven-day windows include the current UTC calendar day', () => {
    assert.deepEqual(utcDays('2026-10-02T00:00:00Z', 7), ['2026-10-02', '2026-10-03', '2026-10-04', '2026-10-05', '2026-10-06', '2026-10-07', '2026-10-08']);
    assert.equal(normalizeOverview(payload(1), 1).monitors[0].dailyHistory.length, 1);
    assert.equal(normalizeOverview(payload(7), 7).monitors[0].dailyHistory.length, 7);
});
test('null uptime and coverage are not coerced to zero or 100', () => {
    const monitor = normalizeMonitor({ ...payload().monitors[0], uptimePercent: null, coveragePercent: null }, []);
    assert.equal(monitor.uptimePercent, null);
    assert.equal(monitor.coveragePercent, null);
    for (const value of ['100', NaN, Infinity, -1, 101]) assert.equal(number(value, 100), null);
});
test('invalid inventory, duplicate IDs, counts and operational claims fail closed', () => {
    for (const mutate of [
        raw => { raw.monitors = null; },
        raw => { raw.monitors[1].id = raw.monitors[0].id; },
        raw => { raw.counts.total = 53; },
        raw => { raw.monitors[0].status = 'DOWN'; raw.counts.up--; raw.counts.down++; },
        raw => { raw.monitors[0].type = 'SECRET'; },
        raw => { raw.generatedAt = 'invalid'; },
        raw => { raw.windowStart = '2026-09-10T00:00:00Z'; }
    ]) {
        const raw = payload(); mutate(raw);
        assert.throws(() => normalizeOverview(raw, 30));
    }
});
test('empty inventory is unknown, not operational', () => {
    assert.equal(normalizeOverview(payload(30, 0), 30).overallStatus, 'UNKNOWN');
});
test('stale and unreasonable future timestamps cannot report live state', () => {
    const snapshot = normalizeOverview(payload(), 30);
    assert.equal(isStale(snapshot, Date.parse(generatedAt) + 180_000), false);
    assert.equal(isStale(snapshot, Date.parse(generatedAt) + 180_001), true);
    assert.equal(isStale(snapshot, Date.parse(generatedAt) - 60_001), true);
    assert.equal(isStale(null), true);
});
test('search is case-insensitive and down/unknown targets sort first', () => {
    const monitors = normalizeOverview(payload(), 30).monitors;
    monitors[2].status = 'DOWN'; monitors[1].status = 'UNKNOWN';
    const services = filteredMonitors(monitors, 'services', 'MONITOR');
    assert.equal(services[0].id, 'monitor-2');
    assert.equal(services[1].id, 'monitor-1');
    assert.equal(filteredMonitors(monitors, 'websites', 'no match').length, 0);
});
test('detail cannot render the wrong monitor', () => {
    const raw = payload();
    assert.throws(() => normalizeDetail({ ...raw, monitor: raw.monitors[0] }, 30, 'monitor-1'));
    assert.equal(normalizeDetail({ ...raw, monitor: raw.monitors[0] }, 30, 'monitor-0').monitor.id, 'monitor-0');
});
test('chart gaps and null/no-sample points split observed series', () => {
    const history = [
        { at: '2026-10-08T08:00:00Z', averageResponseTimeMillis: 10, samples: 1 },
        { at: '2026-10-08T09:00:00Z', averageResponseTimeMillis: 0, samples: 1 },
        { at: '2026-10-08T10:00:00Z', averageResponseTimeMillis: null, samples: 0 },
        { at: '2026-10-08T11:00:00Z', averageResponseTimeMillis: 15, samples: 2 },
        { at: '2026-10-08T14:00:00Z', averageResponseTimeMillis: 25, samples: 2 }
    ];
    assert.deepEqual(chartSegments(history).map(segment => segment.length), [2, 1, 1]);
});
test('incident states preserve unknown recovery and null end time', () => {
    const raw = incidentPage();
    raw.items[0].status = 'UNKNOWN';
    const item = normalizeIncidents(raw, 0).items[0];
    assert.equal(item.status, 'UNKNOWN'); assert.equal(item.endedAt, null);
    raw.items[0].status = 'RESOLVED';
    assert.equal(normalizeIncidents(raw, 0).items[0].status, 'UNKNOWN');
    raw.items[0].endedAt = generatedAt;
    assert.equal(normalizeIncidents(raw, 0).items[0].status, 'RESOLVED');
});
test('incident pagination is validated and bounded', () => {
    assert.throws(() => normalizeIncidents(incidentPage(), 1));
    assert.throws(() => normalizeIncidents(incidentPage(), 0, 'wrong-monitor'));
    assert.throws(() => normalizeIncidents(incidentPage({ size: 0 }), 0));
    assert.equal(normalizeIncidents(incidentPage({ totalElements: 21 }), 0).hasMore, true);
    assert.equal(normalizeIncidents(incidentPage({ page: 1, items: [], totalElements: 21 }), 1).hasMore, false);
    assert.equal(normalizeIncidents(incidentPage({ page: 1000, totalElements: 30_000 }), 1000).hasMore, false);
});
test('untrusted markup remains text in the model', () => {
    const raw = payload(); raw.monitors[0].name = '<img src=x onerror=alert(1)>';
    assert.equal(normalizeOverview(raw, 30).monitors[0].name, raw.monitors[0].name);
});
