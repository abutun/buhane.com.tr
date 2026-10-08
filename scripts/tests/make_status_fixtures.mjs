import { mkdirSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { utcDays } from '../../status/model.mjs';

// Only the explicitly launched fixture preview serves these generated test responses.
const [directory, scenario = 'normal'] = process.argv.slice(2);
if (!directory) throw new Error('Usage: node make_status_fixtures.mjs <directory> [scenario]');
const root = resolve(directory);
mkdirSync(root, { recursive: true });
const now = new Date(Date.now() - (scenario === 'stale' ? 600_000 : 0));
const generatedAt = now.toISOString();
function write(name, data) { writeFileSync(resolve(root, name), JSON.stringify(data)); }

for (const days of [1, 7, 30]) {
    const start = new Date(now);
    start.setUTCHours(0, 0, 0, 0);
    start.setUTCDate(start.getUTCDate() - days + 1);
    const windowStart = start.toISOString().replace('.000Z', 'Z');
    const dates = utcDays(windowStart, days);
    const base = { generatedAt, windowStart, windowEnd: generatedAt, timezone: 'UTC' };
    const monitors = Array.from({ length: 54 }, (_, index) => ({
        id: index === 0 ? 'cosmic-meta-api' : 'test-' + index,
        name: index === 0 ? 'Cosmic Meta API' : index < 13 ? 'Test Service ' + index : 'test-' + index + '.example',
        type: index < 11 ? 'API' : index < 13 ? 'RENDERER' : 'WEBSITE',
        status: index === 13 ? 'DOWN' : index === 14 ? 'UNKNOWN' : 'UP',
        message: index === 13 ? 'Service is not reachable' : 'Operational',
        lastCheckedAt: generatedAt, uptimePercent: index === 14 ? null : 100,
        coveragePercent: index === 14 ? null : .25, observedSeconds: 5000,
        responseTimeMillis: index === 13 ? null : 20, averageResponseTimeMillis: 25,
        dailyHistory: dates.map((date, day) => ({
            date, status: day === dates.length - 1 ? 'DOWN' : 'UNKNOWN',
            uptimePercent: day === dates.length - 1 ? 99 : null,
            coveragePercent: day === dates.length - 1 ? 10 : 0,
            observedSeconds: day === dates.length - 1 ? 5000 : 0
        }))
    }));
    if (scenario === 'xss') {
        monitors[0].name = '<img src=x onerror=alert(1)>';
        monitors[0].message = '<script>alert(1)</script>';
    }
    const overview = { ...base, overallStatus: 'PARTIAL_OUTAGE', counts: { total: 54, up: 52, down: 1, unknown: 1 }, monitors };
    if (scenario === 'empty') { overview.monitors = []; overview.counts = { total: 0, up: 0, down: 0, unknown: 0 }; overview.overallStatus = 'OPERATIONAL'; }
    if (scenario === 'malformed') overview.counts.up = 54;
    write('overview-' + days + '.json', scenario === 'failure' ? { preview_http_status: 503 } : overview);
    write('detail-cosmic-meta-api-' + days + '.json', scenario === 'detail-error' ? { preview_http_status: 503 } : {
        ...base, monitor: monitors[0], responseTimeHistory: [
            { at: new Date(now.getTime() - 3_600_000).toISOString(), averageResponseTimeMillis: 30, samples: 30 },
            { at: generatedAt, averageResponseTimeMillis: 20, samples: 20 }
        ].filter(point => point.at >= windowStart)
    });
}
for (const monitorId of ['all', 'cosmic-meta-api']) {
    for (const page of [0, 1]) {
        const items = Array.from({ length: page ? 1 : 20 }, (_, index) => ({
            id: page * 20 + index, monitorId: 'cosmic-meta-api', monitorName: 'Cosmic Meta API',
            startedAt: generatedAt, endedAt: null, status: index === 0 ? 'UNKNOWN' : 'ONGOING',
            observedDowntimeSeconds: 60, message: 'Service is not reachable', truncated: index === 0
        }));
        write('incidents-' + monitorId + '-' + page + '.json', scenario === 'incidents-error' ? { preview_http_status: 503 } : {
            generatedAt, page, size: 20, totalElements: 21, items
        });
    }
}
console.log('Generated status fixtures: ' + scenario);
