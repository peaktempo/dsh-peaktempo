// Generated from PeakTempo sources. React is supplied by DSH.
window.__ModuleLoader__.load({id:'dsh-peaktempo',factory(hostRequire){
const modules={"client.js":function(module,exports,require){
"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.inject = void 0;
exports.apply = apply;
const React = require("react");
const clock_js_1 = require("./clock.js");
const policy_service_js_1 = require("./core/policy-service.js");
const notifications_js_1 = require("./notifications.js");
const engine_js_1 = require("./core/engine.js");
const forecast_js_1 = require("./core/forecast.js");
const time_js_1 = require("./core/time.js");
const locales_js_1 = require("./locales.js");
const presentation_js_1 = require("./presentation.js");
const dashboard_js_1 = require("./dashboard.js");
const panel_style_js_1 = require("./panel-style.js");
const preferences_js_1 = require("./preferences.js");
exports.inject = ['slots', 'locale'];
const namespace = 'peaktempo';
const slot = 'conversation.session.header.utilities';
const h = React.createElement;
const css = `.peaktempo-chip{display:inline-flex;align-items:center;min-width:0;max-width:12rem;box-sizing:border-box;gap:4px;padding:2px 6px;min-height:24px;border:1px solid var(--dsw-alias-border-l1,GrayText);border-radius:999px;background:transparent;color:var(--dsw-alias-label-secondary,CanvasText);font:inherit;font-size:10px;line-height:1.5;cursor:pointer;white-space:nowrap;touch-action:manipulation;-webkit-app-region:no-drag}.peaktempo-chip:focus-visible{outline:2px solid currentColor;outline-offset:2px}.peaktempo-label{font-weight:700;min-width:0;overflow:hidden;text-overflow:ellipsis}.peaktempo-mini{display:flex;position:relative;flex:0 1 68px;width:68px;min-width:42px;height:7px;isolation:isolate}.peaktempo-mini>i{display:block;flex-basis:0;min-width:0}.peaktempo-mini>i:first-child{border-radius:3px 0 0 3px}.peaktempo-mini>i:last-of-type{border-radius:0 3px 3px 0}.peaktempo-mini .peaktempo-marker{position:absolute;top:-2px;bottom:-2px;width:2px;background:var(--pt-marker,CanvasText);box-shadow:none;pointer-events:none;z-index:3}.peaktempo-chip[data-patterns="true"] .peaktempo-marker{background:CanvasText;box-shadow:0 0 0 1px Canvas}@media(max-width:700px){.peaktempo-chip{max-width:10rem}.peaktempo-mini{flex-basis:68px;width:68px}}`;
function storage() { try {
    return window.localStorage;
}
catch {
    return null;
} }
function apply(ctx) {
    ctx.effect(() => ctx.locale.register(namespace, { en: locales_js_1.dictionaries.en, zh: locales_js_1.dictionaries.zh }), 'peaktempo: locale');
    // Resources are created only during activation, never in the loader factory.
    let clock;
    // One shared preference snapshot per activation; storage is PeakTempo-only.
    let prefs = (0, preferences_js_1.readPreferences)(storage());
    let history = (0, policy_service_js_1.readHistory)(storage(), Date.now());
    const delivery = (0, notifications_js_1.browserReminderDelivery)(storage, event => {
        const lang = (0, locales_js_1.languageFor)(prefs.language, ctx.locale.getSnapshot().active);
        const words = locales_js_1.dictionaries[lang];
        return `${words[event.kind === 'lead' ? 'reminderLead' : event.kind === 'start' ? 'reminderStart' : 'reminderEnd']} · ${words[event.to === 'peak' ? 'peak' : 'offPeak']} · ${(0, time_js_1.formatInstant)(event.transition, (0, preferences_js_1.displayZone)(prefs), (0, locales_js_1.intlLocale)(lang), prefs.hour12)} · ${words.reference}`;
    });
    const scheduler = (0, notifications_js_1.createReminderScheduler)(delivery.deliver, delivery.cancel);
    let reminderPolicy = '';
    const tick = () => {
        const now = clock.getSnapshot(), view = (0, policy_service_js_1.policyView)(history, now, prefs.staleDays);
        const key = JSON.stringify([view.active.policyVersion, view.until, view.policy.reviewAfterDays, (0, preferences_js_1.displayZone)(prefs)]);
        if (key !== reminderPolicy) {
            delivery.cancel();
            scheduler.reset();
            reminderPolicy = key;
        }
        scheduler.tick(now, view.policy, view.until, prefs.reminders, (0, preferences_js_1.displayZone)(prefs));
    };
    ctx.effect(() => { clock = (0, clock_js_1.createClock)((0, clock_js_1.browserClockEnvironment)()); const off = clock.subscribe(tick); const dispose = () => { off(); scheduler.dispose(); delivery.dispose(); clock.dispose(); }; try {
        tick();
    }
    catch (error) {
        dispose();
        throw error;
    } return dispose; }, 'peaktempo: shared clock and reminders');
    const preferenceListeners = new Set();
    const subscribePreferences = (listener) => { preferenceListeners.add(listener); return () => { preferenceListeners.delete(listener); }; };
    const getPreferences = () => prefs;
    const emit = () => { for (const listener of [...preferenceListeners])
        listener(); };
    const update = (value) => { prefs = value; (0, preferences_js_1.savePreferences)(storage(), value); delivery.cancel(); scheduler.reset(); tick(); emit(); };
    const review = (text) => {
        if (prefs.updateMode !== 'manual')
            return 'policyManualRequired';
        const result = (0, policy_service_js_1.importPolicy)(history, text, clock.getSnapshot());
        if (result.error)
            return result.error;
        const persisted = (0, policy_service_js_1.saveHistory)(storage(), result.history);
        history = result.history;
        delivery.cancel();
        scheduler.reset();
        tick();
        prefs = { ...prefs };
        emit();
        return persisted ? 'policySaved' : 'policyMemory';
    };
    const resetPolicies = () => { history = (0, policy_service_js_1.resetHistory)(); const persisted = (0, policy_service_js_1.saveHistory)(storage(), history); delivery.cancel(); scheduler.reset(); tick(); prefs = { ...prefs }; emit(); return persisted ? 'policyResetDone' : 'policyMemory'; };
    ctx.effect(() => {
        const sync = (event) => {
            if (event.key !== preferences_js_1.preferenceKey && event.key !== policy_service_js_1.policyKey && event.key !== null)
                return;
            // Only PeakTempo local-storage changes are relevant (not host config or sessionStorage).
            const local = storage();
            if (!local || event.storageArea !== local)
                return;
            if (event.key === policy_service_js_1.policyKey || event.key === null) {
                const incoming = (0, policy_service_js_1.decodeHistory)(event.key === null ? null : event.newValue, clock.getSnapshot());
                // Empty history is the explicit bundled reset. Invalid or conflicting histories never replace known-good data.
                if (incoming && (incoming.length === 1 || history.every((p, i) => JSON.stringify(p) === JSON.stringify(incoming[i]))))
                    history = incoming;
            }
            prefs = (0, preferences_js_1.readPreferences)(local);
            delivery.cancel();
            scheduler.reset();
            tick();
            emit();
        };
        window.addEventListener('storage', sync);
        return () => { window.removeEventListener('storage', sync); preferenceListeners.clear(); };
    }, 'peaktempo: preferences');
    function Chip({ t: hostT }) {
        const now = React.useSyncExternalStore(clock.subscribe, clock.getSnapshot, clock.getSnapshot);
        const prefs = React.useSyncExternalStore(subscribePreferences, getPreferences, getPreferences);
        const lang = (0, locales_js_1.languageFor)(prefs.language, ctx.locale.getSnapshot().active);
        const t = prefs.language === 'host' && (lang === 'en' || lang === 'zh') && ctx.locale.getSnapshot().active === lang ? hostT : (key) => (0, locales_js_1.wordsFor)(lang, key);
        const [open, setOpen] = React.useState(false);
        const trigger = React.useRef(null);
        const panel = React.useRef(null);
        const closeButton = React.useRef(null);
        const id = React.useId();
        const close = () => { setOpen(false); trigger.current?.focus(); };
        React.useEffect(() => {
            if (!open || !panel.current || !trigger.current)
                return;
            const el = panel.current, anchor = trigger.current;
            const native = typeof el.showPopover === 'function' && typeof el.hidePopover === 'function';
            const position = () => {
                const rect = anchor.getBoundingClientRect();
                const width = Math.min(440, window.innerWidth - 24);
                el.style.left = `${Math.max(12, Math.min(rect.right - width, window.innerWidth - width - 12))}px`;
                const below = window.innerHeight - rect.bottom - 12;
                const above = rect.top - 12;
                if (below >= Math.min(365, window.innerHeight - 24)) {
                    el.style.top = `${rect.bottom + 4}px`;
                    el.style.bottom = 'auto';
                    el.style.maxHeight = `min(420px, ${Math.max(0, below - 4)}px)`;
                }
                else if (above >= 365) {
                    el.style.top = 'auto';
                    el.style.bottom = `${window.innerHeight - rect.top + 4}px`;
                    el.style.maxHeight = `min(420px, ${above - 4}px)`;
                }
                else {
                    el.style.top = '12px';
                    el.style.bottom = 'auto';
                    el.style.maxHeight = 'min(420px, calc(100vh - 24px))';
                }
            };
            const toggle = () => { if (!el.matches(':popover-open'))
                setOpen(false); };
            const outside = (event) => { if (event.target instanceof Node && !el.contains(event.target) && !anchor.contains(event.target))
                setOpen(false); };
            position();
            if (native) {
                el.addEventListener('toggle', toggle);
                if (!el.matches(':popover-open'))
                    el.showPopover();
            }
            else
                document.addEventListener('pointerdown', outside);
            window.addEventListener('resize', position);
            closeButton.current?.focus();
            return () => { window.removeEventListener('resize', position); if (native) {
                el.removeEventListener('toggle', toggle);
                if (el.matches(':popover-open'))
                    el.hidePopover();
            }
            else
                document.removeEventListener('pointerdown', outside); };
        }, [open]);
        // Unknown route is intentional: header props do not establish provider billing.
        const view = (0, policy_service_js_1.policyView)(history, now, prefs.staleDays);
        const policy = React.useMemo(() => view.policy, [view.active, prefs.staleDays]);
        const current = (0, engine_js_1.evaluate)(policy, now, { kind: 'unknown' });
        const next = React.useMemo(() => { const n = (0, engine_js_1.nextTransition)(policy, now); return n && n.at < view.until ? n : null; }, [policy, view.until, current.period, current.confidence, Math.floor(now / 60000)]);
        const period = t(current.period === 'off-peak' ? 'offPeak' : current.period);
        const uncertain = current.confidence !== 'verified';
        const percent = (0, presentation_js_1.discountPercent)(policy);
        const stagedAt = view.next && view.until <= now + 14 * 86400000 ? view.until : null;
        const locale = (0, locales_js_1.intlLocale)(lang);
        const zone = (0, preferences_js_1.displayZone)(prefs), date = (0, time_js_1.civilDate)(now, zone);
        const day = React.useMemo(() => (0, forecast_js_1.forecast)(policy, date, zone, 1, view.until)[0], [policy, date, zone, view.until]);
        const transition = next ? `${t(next.confidence === 'verified' ? 'to' : 'provisionalTransition')}: ${t(next.to === 'off-peak' ? 'offPeak' : next.to)} ${(0, presentation_js_1.shortTransition)(next.at, now, zone, locale, prefs.hour12, t)}` : stagedAt !== null ? `${t('stagedPolicy')}: ${(0, time_js_1.formatInstant)(stagedAt, zone, locale, prefs.hour12)}` : t('noTransition');
        const reduction = !uncertain && percent !== null && percent > 0 ? t('lowerRates').replace('{percent}', new Intl.NumberFormat(locale, { maximumFractionDigits: 2 }).format(percent)) : t('noUniformDiscount');
        const detail = [transition, reduction, `${t('reference')} · ${t('billing')}`, uncertain ? `${t('unverified')} (${current.reasons.map(reason => t(reason)).join(', ')})` : null].filter(Boolean).join('\n');
        const mini = h('span', { className: 'peaktempo-mini', 'aria-hidden': true }, day.spans.map(s => h('i', { key: s.start, 'data-tone': s.evaluation.confidence === 'verified' ? s.evaluation.period : 'unknown', style: { flexGrow: s.end - s.start } })), day.end > day.start ? h('span', { className: 'peaktempo-marker', style: { left: `${Math.max(0, Math.min(100, (now - day.start) / (day.end - day.start) * 100))}%` } }) : null);
        return h(React.Fragment, null, h('style', null, css + panel_style_js_1.panelCss), h('button', {
            type: 'button', lang: locale, className: 'peaktempo-chip', title: detail, 'aria-label': `${uncertain ? t('uncertain') : period}. ${detail}`, ref: trigger, 'aria-haspopup': 'dialog', 'aria-expanded': open, 'aria-controls': id,
            // Reference-only/unknown applicability stays neutral; no personal discount claim.
            'data-tone': current.applicability === 'official-api' && !uncertain ? current.period : 'unknown', 'data-palette': 'enterprise', 'data-patterns': String(prefs.schedulePatterns), 'data-appearance': 'host',
            onClick: () => setOpen(value => !value),
        }, mini, h('span', { className: 'peaktempo-label' }, uncertain ? t('uncertain') : period)), h('div', { id, ref: panel, lang: locale, popover: 'auto', role: 'dialog', 'aria-label': t('dashboard'), 'data-open': String(open), 'data-appearance': prefs.appearance, 'data-palette': 'enterprise', 'data-patterns': String(prefs.schedulePatterns), className: 'peaktempo-panel', onKeyDown: (event) => { if (event.key === 'Escape') {
                event.preventDefault();
                event.stopPropagation();
                close();
            } } }, open ? h(React.Fragment, null, h('div', { className: 'peaktempo-heading' }, h('h2', null, 'PeakTempo · ', t('dashboard')), h('button', { type: 'button', className: 'peaktempo-close', ref: closeButton, onClick: close, title: t('close'), 'aria-label': t('close') }, h('svg', { viewBox: '0 0 16 16', width: 14, height: 14, fill: 'none', stroke: 'currentColor', strokeWidth: 1.5, strokeLinecap: 'round', 'aria-hidden': true }, h('path', { d: 'M4 4l8 8M12 4l-8 8' })))), h(dashboard_js_1.Dashboard, { transition, now, current, locale, t, prefs, update, policy, policyUntil: view.until, staged: view.next, review, resetPolicies })) : null));
    }
    // Native owner/context lifetimes dispose and recreate the registration.
    ctx.slots.inject(slot, () => ctx.slots.register({ name: slot, id: 'peaktempo', order: 25, locale: namespace }, Chip));
}

},
"clock.js":function(module,exports,require){
"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.createClock = createClock;
exports.browserClockEnvironment = browserClockEnvironment;
/** Exactly one activation-owned timer; snapshots always come from the wall clock. */
function createClock(env) {
    let value = env.now(), disposed = false;
    const listeners = new Set();
    const tick = () => {
        if (disposed)
            return;
        const next = env.now();
        if (next !== value) {
            value = next;
            for (const listener of [...listeners])
                listener();
        }
    };
    const stopTimer = env.everySecond(tick);
    let stopWake;
    try {
        stopWake = env.onWake(tick);
    }
    catch (error) {
        stopTimer();
        throw error;
    }
    return {
        getSnapshot: () => value,
        subscribe(listener) {
            if (disposed)
                return () => { };
            listeners.add(listener);
            return () => { listeners.delete(listener); };
        },
        dispose() {
            if (disposed)
                return;
            disposed = true;
            stopTimer();
            stopWake();
            listeners.clear();
        },
    };
}
function browserClockEnvironment() {
    return {
        now: () => Date.now(),
        everySecond(tick) { const id = window.setInterval(tick, 1000); return () => window.clearInterval(id); },
        onWake(resync) {
            const visible = () => { if (document.visibilityState === 'visible')
                resync(); };
            window.addEventListener('focus', resync);
            window.addEventListener('pageshow', resync);
            document.addEventListener('visibilitychange', visible);
            return () => {
                window.removeEventListener('focus', resync);
                window.removeEventListener('pageshow', resync);
                document.removeEventListener('visibilitychange', visible);
            };
        },
    };
}

},
"core/bundled.js":function(module,exports,require){
"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.bundledPolicy = void 0;
const policy_js_1 = require("./policy.js");
// Independently transcribed facts, not scraped/executable remote data.
const ranges = [
    // 2026
    ['2026-01-01', '2026-01-03'],
    ['2026-02-15', '2026-02-23'],
    ['2026-04-04', '2026-04-06'],
    ['2026-05-01', '2026-05-05'],
    ['2026-06-19', '2026-06-21'],
    ['2026-09-25', '2026-09-27'],
    ['2026-10-01', '2026-10-07'],
    // 2027
    ['2027-01-01', '2027-01-03'],
    ['2027-02-05', '2027-02-13'],
    ['2027-04-03', '2027-04-05'],
    ['2027-05-01', '2027-05-05'],
    ['2027-06-09', '2027-06-09'],
    ['2027-09-15', '2027-09-15'],
    ['2027-10-01', '2027-10-07'],
];
const holidays = ranges.flatMap(([first, last]) => {
    const result = [];
    for (let day = Date.parse(`${first}T00:00:00Z`); day <= Date.parse(`${last}T00:00:00Z`); day += 86400000)
        result.push(new Date(day).toISOString().slice(0, 10));
    return result;
});
exports.bundledPolicy = (0, policy_js_1.validatePolicy)({
    schemaVersion: 1, policyVersion: 'deepseek-2026-11-26.2',
    // Conservative local activation date; not a claim about historical rates.
    effectiveAt: '2026-11-26T00:00:00.000Z', verifiedAt: '2026-11-26T00:00:00.000Z', reviewAfterDays: 30,
    sources: ['https://api-docs.deepseek.com/quick_start/pricing/'], currency: 'USD',
    schedule: { timezone: 'UTC', weekdays: [1, 2, 3, 4, 5], peakMinutes: [[60, 240], [360, 600]] },
    calendar: {
        version: 'CN-StateCouncil-2026-2027', jurisdiction: 'CN', timezone: 'Asia/Shanghai', interpretation: 'provisional',
        coverage: { from: '2026-01-01', until: '2028-01-01' }, holidayDates: holidays,
        makeUpWorkDates: ['2026-01-04', '2026-02-14', '2026-02-28', '2026-05-09', '2026-09-20', '2026-10-10', '2027-01-31', '2027-02-14', '2027-05-08', '2027-09-26', '2027-10-09'],
        sources: ['https://www.gov.cn/zhengce/zhengceku/202511/content_7047091.htm', 'https://www.beijing.gov.cn/zhengce/zhengcefagui/202511/t20251104_4258873.html', 'https://www.dxh.gov.cn/ZWGK/zc_zwgk/ZFWJ/TZGG/202611/t20261106_2875104.shtml', 'https://english.www.gov.cn/policies/latestreleases/202611/06/content_WS6aed74dcc6d00ca5f9a0e22e.html'],
    },
    models: [
        { id: 'deepseek-flash', aliases: ['deepseek-v4-flash', 'deepseek-v4-flash-vision-exp'],
            peak: { cacheHit: '0.006', cacheMiss: '0.30', output: '1.20' }, offPeak: { cacheHit: '0.003', cacheMiss: '0.15', output: '0.60' } },
        { id: 'deepseek-v4-pro', aliases: [],
            peak: { cacheHit: '0.044', cacheMiss: '1.32', output: '3.96' }, offPeak: { cacheHit: '0.022', cacheMiss: '0.66', output: '1.98' } },
    ],
});

},
"core/cost.js":function(module,exports,require){
"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.MAX_TOKENS = void 0;
exports.validWorkload = validWorkload;
exports.estimate = estimate;
const policy_js_1 = require("./policy.js");
exports.MAX_TOKENS = 1_000_000_000_000;
function validWorkload(w) {
    return [w.input, w.output].every(n => Number.isSafeInteger(n) && n >= 0 && n <= exports.MAX_TOKENS) && Number.isInteger(w.cacheBp) && w.cacheBp >= 0 && w.cacheBp <= 10000;
}
function scaled(rate) { const [whole, frac = ''] = rate.split('.'); return BigInt(whole) * 1000000n + BigInt(frac.padEnd(6, '0')); }
const denominator = 10n ** 16n;
function decimal(n) {
    const sign = n < 0n ? '-' : '';
    const a = n < 0n ? -n : n;
    const fraction = (a % denominator).toString().padStart(16, '0').replace(/0+$/, '');
    return sign + (a / denominator).toString() + (fraction ? '.' + fraction : '');
}
/** Exact decimal USD; expected hit/miss counts may be fractional. No billing inference. */
function estimate(policy, modelId, w) {
    if (!validWorkload(w))
        throw new RangeError('Invalid workload');
    const model = (0, policy_js_1.lookupModel)(policy, modelId);
    const input = BigInt(w.input), output = BigInt(w.output), bp = BigInt(w.cacheBp);
    const price = (r) => input * bp * scaled(r.cacheHit) + input * (10000n - bp) * scaled(r.cacheMiss) + output * 10000n * scaled(r.output);
    const peak = price(model.peak), offPeak = price(model.offPeak);
    return { peak: decimal(peak), offPeak: decimal(offPeak), difference: decimal(peak - offPeak) };
}

},
"core/engine.js":function(module,exports,require){
"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.evaluate = evaluate;
exports.intervals = intervals;
exports.dailyIntervals = dailyIntervals;
exports.weeklyIntervals = weeklyIntervals;
exports.nextTransition = nextTransition;
const policy_js_1 = require("./policy.js");
const time_js_1 = require("./time.js");
const reference = { kind: 'unknown' };
function evaluate(policy, at, provider = reference) {
    (0, time_js_1.timestamp)(at);
    const date = new Date(at);
    const calendarDate = (0, time_js_1.civilDate)(at, policy.calendar.timezone);
    const covered = policy.calendar.coverage !== null && calendarDate >= policy.calendar.coverage.from && calendarDate < policy.calendar.coverage.until;
    const freshness = at < Date.parse(policy.verifiedAt) ? 'not-yet-verified'
        : at >= Date.parse(policy.verifiedAt) + policy.reviewAfterDays * time_js_1.DAY ? 'stale' : 'current';
    const minute = date.getUTCHours() * 60 + date.getUTCMinutes() + (date.getUTCSeconds() * 1000 + date.getUTCMilliseconds()) / 60000;
    const candidatePeak = policy.schedule.weekdays.includes(date.getUTCDay()) && policy.schedule.peakMinutes.some(([a, b]) => minute >= a && minute < b);
    const holiday = covered && policy.calendar.holidayDates.includes(calendarDate);
    const active = at >= Date.parse(policy.effectiveAt);
    const period = !active ? 'unknown' : !candidatePeak || holiday ? 'off-peak' : covered ? 'peak' : 'unknown';
    const reasons = [];
    if (!active)
        reasons.push('policy-not-effective');
    if (!covered)
        reasons.push('calendar-out-of-coverage');
    if (freshness !== 'current')
        reasons.push(`policy-${freshness}`);
    if (candidatePeak && holiday && policy.calendar.interpretation === 'provisional')
        reasons.push('holiday-interpretation-unconfirmed');
    let applicability = provider.kind === 'other' ? 'unsupported' : provider.kind === 'official-deepseek-api' ? 'official-api' : 'reference-only';
    let model = null;
    if (provider.modelId !== undefined) {
        try {
            model = (0, policy_js_1.lookupModel)(policy, provider.modelId);
        }
        catch {
            if (provider.kind === 'official-deepseek-api')
                applicability = 'unknown-model';
        }
    }
    else if (provider.kind === 'official-deepseek-api')
        applicability = 'unknown-model';
    const confidence = period === 'unknown' || !covered ? 'unknown' : reasons.length ? 'provisional' : 'verified';
    return {
        period, confidence, reasons, applicability, calendar: covered ? 'covered' : 'missing', freshness,
        modelId: model?.id ?? null,
        rates: confidence === 'verified' && applicability === 'official-api' && model !== null && period !== 'unknown'
            ? period === 'peak' ? model.peak : model.offPeak : null,
    };
}
function signature(e) {
    return JSON.stringify([e.period, e.confidence, e.reasons, e.calendar, e.freshness, e.applicability, e.modelId]);
}
/** Returns all evaluation boundaries, including midnight/coverage/freshness changes. */
function boundaries(policy, start, end) {
    const values = new Set([start, end]);
    const add = (n) => { if (n > start && n < end)
        values.add(n); };
    for (let day = Math.floor(start / time_js_1.DAY) * time_js_1.DAY; day <= end; day += time_js_1.DAY) {
        add(day);
        for (const [a, b] of policy.schedule.peakMinutes) {
            add(day + a * 60000);
            add(day + b * 60000);
        }
        // China civil midnight from Intl-derived date; no fixed local offset.
        let lo = day, hi = Math.min(day + time_js_1.DAY, 8_640_000_000_000_000);
        const first = (0, time_js_1.civilDate)(lo, policy.calendar.timezone);
        while (lo < hi) {
            const mid = lo + Math.floor((hi - lo) / 2);
            if ((0, time_js_1.civilDate)(mid, policy.calendar.timezone) === first)
                lo = mid + 1;
            else
                hi = mid;
        }
        add(lo);
    }
    add(Date.parse(policy.effectiveAt));
    add(Date.parse(policy.verifiedAt));
    add(Date.parse(policy.verifiedAt) + policy.reviewAfterDays * time_js_1.DAY);
    return [...values].sort((a, b) => a - b);
}
function intervals(policy, start, end, provider = reference) {
    (0, time_js_1.timestamp)(start);
    (0, time_js_1.timestamp)(end);
    if (end <= start || end - start > 366 * time_js_1.DAY)
        throw new RangeError('Interval range must be positive and <=366 days');
    const points = boundaries(policy, start, end);
    const result = [];
    for (let i = 0; i < points.length - 1; i++) {
        const from = points[i], until = points[i + 1];
        const value = evaluate(policy, from, provider), prior = result.at(-1);
        if (prior && signature(prior.evaluation) === signature(value))
            result[result.length - 1] = { ...prior, end: until };
        else
            result.push({ start: from, end: until, evaluation: value });
    }
    return result;
}
function dailyIntervals(policy, utcDate) {
    // Explicit UTC days. Display conversions never change schedule membership.
    const start = Date.parse(utcDate + 'T00:00:00Z');
    if (!/^\d{4}-\d{2}-\d{2}$/.test(utcDate) || !Number.isFinite(start) || new Date(start).toISOString().slice(0, 10) !== utcDate)
        throw new RangeError('Invalid UTC date');
    return intervals(policy, start, start + time_js_1.DAY);
}
function weeklyIntervals(policy, utcStartDate) {
    const start = dailyIntervals(policy, utcStartDate)[0].start;
    return intervals(policy, start, start + 7 * time_js_1.DAY);
}
/** Null means no period transition within this explicit bounded horizon, not forever. */
function nextTransition(policy, now, horizonDays = 14) {
    (0, time_js_1.timestamp)(now);
    if (!Number.isInteger(horizonDays) || horizonDays < 1 || horizonDays > 366)
        throw new RangeError('Invalid transition horizon');
    const all = intervals(policy, now, now + horizonDays * time_js_1.DAY);
    let from = all[0].evaluation.period;
    for (const span of all.slice(1)) {
        if (span.evaluation.period !== from)
            return { at: span.start, from, to: span.evaluation.period, confidence: span.evaluation.confidence };
        from = span.evaluation.period;
    }
    return null;
}

},
"core/forecast.js":function(module,exports,require){
"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.validZone = validZone;
exports.civilStart = civilStart;
exports.forecast = forecast;
const engine_js_1 = require("./engine.js");
const time_js_1 = require("./time.js");
function validZone(zone) {
    if (!zone || zone.length > 100 || /^[+-]/.test(zone))
        return false;
    try {
        new Intl.DateTimeFormat('en', { timeZone: zone });
        return true;
    }
    catch {
        return false;
    }
}
/** Find the first instant of a civil day, including short/long DST days. */
function civilStart(date, zone) {
    const target = Date.parse(date + 'T00:00:00Z');
    if (!Number.isFinite(target) || new Date(target).toISOString().slice(0, 10) !== date || !validZone(zone))
        throw new RangeError('Invalid civil day/zone');
    let lo = target - 2 * time_js_1.DAY, hi = target + 2 * time_js_1.DAY;
    while (lo < hi) {
        const mid = lo + Math.floor((hi - lo) / 2);
        if ((0, time_js_1.civilDate)(mid, zone) < date)
            lo = mid + 1;
        else
            hi = mid;
    }
    return lo;
}
function forecast(policy, date, zone, days = 7, policyUntil = Infinity) {
    if (!Number.isInteger(days) || days < 1 || days > 7)
        throw new RangeError('Forecast days');
    const first = civilStart(date, zone);
    const utc = Date.parse(date + 'T00:00:00Z');
    const starts = [first, ...Array.from({ length: days }, (_, i) => civilStart(new Date(utc + (i + 1) * time_js_1.DAY).toISOString().slice(0, 10), zone))];
    const from = starts[0], end = starts.at(-1);
    const all = from < Math.min(end, policyUntil) ? (0, engine_js_1.intervals)(policy, from, Math.min(end, policyUntil)) : [];
    if (policyUntil < end)
        all.push({ start: Math.max(from, policyUntil), end, evaluation: { ...(0, engine_js_1.evaluate)(policy, Math.max(from, policyUntil)), period: 'unknown', confidence: 'unknown', rates: null, reasons: ['policy-staged'] } });
    return starts.slice(0, -1).map((start, i) => {
        const end = starts[i + 1];
        const spans = all.filter(s => s.start < end && s.end > start).map(s => ({ ...s, start: Math.max(s.start, start), end: Math.min(s.end, end) }));
        return { date: new Date(utc + i * time_js_1.DAY).toISOString().slice(0, 10), start, end, spans,
            verifiedOffPeakMs: spans.filter(s => s.evaluation.period === 'off-peak' && s.evaluation.confidence === 'verified').reduce((sum, s) => sum + s.end - s.start, 0) };
    });
}

},
"core/planner.js":function(module,exports,require){
"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.MAX_PLAN_MINUTES = exports.MINUTE = void 0;
exports.planningDates = planningDates;
exports.validPlanMinutes = validPlanMinutes;
exports.plan = plan;
exports.singlePeriod = singlePeriod;
exports.planCosts = planCosts;
const engine_js_1 = require("./engine.js");
const cost_js_1 = require("./cost.js");
const time_js_1 = require("./time.js");
// The pricing schedule uses UTC weekdays; only holiday dates use the China calendar.
function planningDates(policy, now) {
    return { weekend: [0, 6].includes(new Date(now).getUTCDay()), holiday: policy.calendar.holidayDates.includes((0, time_js_1.civilDate)(now, policy.calendar.timezone)) };
}
exports.MINUTE = 60000;
exports.MAX_PLAN_MINUTES = 7 * 24 * 60;
function validPlanMinutes(n, minimum = 0) { return Number.isInteger(n) && n >= minimum && n <= exports.MAX_PLAN_MINUTES; }
function plan(policy, r, policyUntil = Infinity) {
    if (![r.now, r.earliest, ...(r.deadline === null ? [] : [r.deadline])].every(Number.isSafeInteger) || !validPlanMinutes(r.durationMinutes, 1) || !validPlanMinutes(r.marginMinutes))
        throw new RangeError('Invalid plan');
    (0, time_js_1.timestamp)(r.now);
    (0, time_js_1.timestamp)(r.earliest);
    if (r.deadline !== null)
        (0, time_js_1.timestamp)(r.deadline);
    const start = Math.max(r.now, r.earliest), horizon = Math.min(r.now + 7 * time_js_1.DAY, policyUntil, r.deadline ?? Infinity);
    const length = (r.durationMinutes + r.marginMinutes) * exports.MINUTE;
    const windows = [];
    for (const s of start < horizon ? (0, engine_js_1.intervals)(policy, start, horizon) : []) {
        if (s.evaluation.confidence !== 'verified' || s.evaluation.period !== 'off-peak')
            continue;
        const last = windows.at(-1);
        if (last?.end === s.start)
            last.end = s.end;
        else
            windows.push({ start: s.start, end: s.end });
    }
    const fit = windows.find(w => w.end - w.start >= length);
    const longest = windows.reduce((best, w) => !best || w.end - w.start > best.end - best.start ? w : best, null);
    return { horizon, slot: fit ? { start: fit.start, end: fit.start + r.durationMinutes * exports.MINUTE, reservedUntil: fit.start + length, waitMs: fit.start - r.now } : null, longest };
}
// Never assume how tokens are distributed across a transition. Only a single
// verified rate period for the entire task permits a run-now estimate.
function singlePeriod(spans) {
    const first = spans[0]?.evaluation.period;
    return (first === 'peak' || first === 'off-peak') && spans.every(s => s.evaluation.confidence === 'verified' && s.evaluation.period === first) ? first : null;
}
function planCosts(policy, model, w, r, policyUntil = Infinity) {
    const result = plan(policy, r, policyUntil), cost = (0, cost_js_1.estimate)(policy, model, w), end = r.now + r.durationMinutes * exports.MINUTE;
    const period = end <= policyUntil ? singlePeriod((0, engine_js_1.intervals)(policy, r.now, end)) : null;
    const nowAllowed = r.earliest <= r.now && (r.deadline === null || end + r.marginMinutes * exports.MINUTE <= r.deadline);
    return { ...result, runNow: period && nowAllowed ? (period === 'peak' ? cost.peak : cost.offPeak) : null, wait: result.slot ? cost.offPeak : null, savings: period && nowAllowed && result.slot ? (period === 'peak' ? cost.difference : '0') : null };
}

},
"core/policy-service.js":function(module,exports,require){
"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.MAX_POLICIES = exports.MAX_POLICY_TEXT = exports.policyKey = void 0;
exports.importPolicy = importPolicy;
exports.decodeHistory = decodeHistory;
exports.readHistory = readHistory;
exports.saveHistory = saveHistory;
exports.policyView = policyView;
exports.resetHistory = resetHistory;
const bundled_js_1 = require("./bundled.js");
const policy_js_1 = require("./policy.js");
exports.policyKey = 'peaktempo.policies.v1';
exports.MAX_POLICY_TEXT = 256_000;
exports.MAX_POLICIES = 32;
const baseline = Object.freeze([bundled_js_1.bundledPolicy]);
function importPolicy(history, text, now) {
    const fail = (error) => ({ history, error });
    if (text.length > exports.MAX_POLICY_TEXT || history.length >= exports.MAX_POLICIES)
        return fail('policyLimit');
    try {
        const reviewed = (0, policy_js_1.reviewPolicy)(history, JSON.parse(text));
        if (reviewed.error)
            return fail('policyInvalid');
        const candidate = reviewed.history.find(p => !history.includes(p));
        const last = history.at(-1);
        // Versions are opaque identifiers, not semver. Monotonic effective and
        // review instants plus unique versions prevent accidental rollback.
        if (Date.parse(candidate.verifiedAt) > now)
            return fail('policyFutureReview');
        if (candidate.effectiveAt <= last.effectiveAt || candidate.verifiedAt < last.verifiedAt)
            return fail('policyDowngrade');
        return { history: reviewed.history, error: null };
    }
    catch {
        return fail('policyInvalid');
    }
}
function decodeHistory(text, now) {
    try {
        if (text === null)
            return baseline;
        if (text.length > exports.MAX_POLICY_TEXT * exports.MAX_POLICIES)
            return null;
        const raw = JSON.parse(text);
        if (!Array.isArray(raw) || raw.length >= exports.MAX_POLICIES)
            return null;
        let history = baseline;
        for (const p of raw) {
            const r = importPolicy(history, JSON.stringify(p), now);
            if (r.error)
                return null;
            history = r.history;
        }
        return history;
    }
    catch {
        return null;
    }
}
function readHistory(storage, now) {
    try {
        return decodeHistory(storage?.getItem(exports.policyKey) ?? null, now) ?? baseline;
    }
    catch {
        return baseline;
    }
}
function saveHistory(storage, history) {
    try {
        if (!storage)
            return false;
        storage.setItem(exports.policyKey, JSON.stringify(history.slice(1)));
        return true;
    }
    catch {
        return false;
    }
}
function policyView(history, now, staleDays) {
    const active = (0, policy_js_1.applicablePolicy)(history, now) ?? bundled_js_1.bundledPolicy;
    const next = history.find(p => p.effectiveAt > active.effectiveAt);
    return { active, policy: Object.freeze({ ...active, reviewAfterDays: Math.min(active.reviewAfterDays, staleDays) }), until: next ? Date.parse(next.effectiveAt) : Infinity, next };
}
function resetHistory() { return baseline; }

},
"core/policy.js":function(module,exports,require){
"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.isCivilDate = isCivilDate;
exports.validatePolicy = validatePolicy;
exports.lookupModel = lookupModel;
exports.reviewPolicy = reviewPolicy;
exports.applicablePolicy = applicablePolicy;
function assert(ok, message) {
    if (!ok)
        throw new Error(`Invalid policy: ${message}`);
}
function record(value) {
    assert(value !== null && typeof value === 'object' && !Array.isArray(value), 'object required');
    return value;
}
function keys(value, expected) {
    assert(Object.keys(value).length === expected.length && expected.every(k => Object.hasOwn(value, k)), 'unexpected or missing fields');
}
function isCivilDate(value) {
    return typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value)
        && Number.isFinite(Date.parse(value + 'T00:00:00Z'))
        && new Date(value + 'T00:00:00Z').toISOString().slice(0, 10) === value;
}
function instant(value) {
    return typeof value === 'string' && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/.test(value)
        && Number.isFinite(Date.parse(value)) && new Date(value).toISOString() === value;
}
function strings(value) {
    return Array.isArray(value) && value.every(v => typeof v === 'string' && v.length > 0 && v.length <= 250);
}
function sources(value) {
    assert(strings(value) && value.length > 0, 'sources');
    for (const source of value) {
        const url = new URL(source);
        assert(url.protocol === 'https:' && !url.username && !url.password, 'HTTPS source required');
    }
}
function dates(value) {
    assert(Array.isArray(value) && value.every(isCivilDate) && new Set(value).size === value.length, 'unique real civil dates required');
}
function rates(value) {
    const r = record(value);
    keys(r, ['cacheHit', 'cacheMiss', 'output']);
    for (const rate of Object.values(r))
        assert(typeof rate === 'string' && /^(0|[1-9]\d{0,5})(\.\d{1,6})?$/.test(rate), 'nonnegative decimal token rate');
}
function freeze(value) {
    if (value && typeof value === 'object') {
        Object.values(value).forEach(freeze);
        Object.freeze(value);
    }
    return value;
}
/** Validates untrusted JSON data. Only this schema's UTC schedule is supported. */
function validatePolicy(input) {
    const p = record(input);
    keys(p, ['schemaVersion', 'policyVersion', 'effectiveAt', 'verifiedAt', 'reviewAfterDays', 'sources', 'currency', 'schedule', 'calendar', 'models']);
    assert(p.schemaVersion === 1 && typeof p.policyVersion === 'string' && /^[\w.-]{1,100}$/.test(p.policyVersion), 'version');
    assert(instant(p.effectiveAt) && instant(p.verifiedAt), 'ISO UTC instants');
    assert(Number.isInteger(p.reviewAfterDays) && Number(p.reviewAfterDays) >= 1 && Number(p.reviewAfterDays) <= 366, 'review interval');
    assert(p.currency === 'USD', 'currency');
    sources(p.sources);
    const s = record(p.schedule);
    keys(s, ['timezone', 'weekdays', 'peakMinutes']);
    assert(s.timezone === 'UTC', 'unsupported schedule timezone');
    assert(Array.isArray(s.weekdays) && s.weekdays.every(v => Number.isInteger(v) && v >= 0 && v <= 6)
        && new Set(s.weekdays).size === s.weekdays.length, 'weekdays');
    assert(Array.isArray(s.peakMinutes), 'peak intervals');
    let end = -1;
    for (const pair of s.peakMinutes) {
        assert(Array.isArray(pair) && pair.length === 2, 'interval pair');
        const [a, b] = pair;
        assert(Number.isInteger(a) && Number.isInteger(b) && a >= 0 && b <= 1440 && a < b && a >= end, 'sorted disjoint minute intervals');
        end = b;
    }
    const c = record(p.calendar);
    keys(c, ['version', 'jurisdiction', 'timezone', 'interpretation', 'coverage', 'holidayDates', 'makeUpWorkDates', 'sources']);
    assert(typeof c.version === 'string' && c.version.length > 0 && c.jurisdiction === 'CN' && c.timezone === 'Asia/Shanghai', 'calendar identity');
    assert(c.interpretation === 'provisional' || c.interpretation === 'confirmed', 'calendar interpretation');
    sources(c.sources);
    dates(c.holidayDates);
    dates(c.makeUpWorkDates);
    const makeUpWorkDates = c.makeUpWorkDates;
    assert(!c.holidayDates.some(d => makeUpWorkDates.includes(d)), 'holiday/workday conflict');
    if (c.coverage !== null) {
        const coverage = record(c.coverage);
        keys(coverage, ['from', 'until']);
        assert(isCivilDate(coverage.from) && isCivilDate(coverage.until) && coverage.from < coverage.until, 'calendar coverage');
        for (const d of [...c.holidayDates, ...c.makeUpWorkDates])
            assert(d >= coverage.from && d < coverage.until, 'date outside coverage');
    }
    else
        assert(c.holidayDates.length === 0 && c.makeUpWorkDates.length === 0, 'dates require coverage');
    assert(Array.isArray(p.models) && p.models.length > 0, 'models');
    const ids = new Set();
    for (const value of p.models) {
        const m = record(value);
        keys(m, ['id', 'aliases', 'peak', 'offPeak']);
        assert(typeof m.id === 'string' && strings(m.aliases), 'model identity');
        for (const id of [m.id, ...m.aliases]) {
            assert(/^[a-z0-9][a-z0-9-]{0,99}$/.test(id) && !ids.has(id), 'duplicate/invalid model id or alias');
            ids.add(id);
        }
        rates(m.peak);
        rates(m.offPeak);
        for (const key of ['cacheHit', 'cacheMiss', 'output']) {
            assert(Number(m.offPeak[key]) <= Number(m.peak[key]), 'off-peak rate exceeds peak rate');
        }
    }
    return freeze(structuredClone(input));
}
function lookupModel(policy, id) {
    const model = policy.models.find(m => m.id === id || m.aliases.includes(id));
    if (!model)
        throw new Error(`Unknown model: ${id}`);
    return model;
}
/** Pure manual-update state: invalid candidates preserve the immutable known-good set. */
function reviewPolicy(history, candidate) {
    try {
        const next = validatePolicy(candidate);
        if (history.some(p => p.policyVersion === next.policyVersion || p.effectiveAt === next.effectiveAt))
            throw new Error('Duplicate policy version/effective instant');
        return Object.freeze({ history: Object.freeze([...history, next].sort((a, b) => a.effectiveAt.localeCompare(b.effectiveAt))), error: null });
    }
    catch (error) {
        return Object.freeze({ history, error: error instanceof Error ? error.message : 'Invalid policy' });
    }
}
function applicablePolicy(history, at) {
    if (!Number.isFinite(at))
        throw new RangeError('Invalid timestamp');
    return history.filter(p => Date.parse(p.effectiveAt) <= at).sort((a, b) => b.effectiveAt.localeCompare(a.effectiveAt))[0] ?? null;
}

},
"core/time.js":function(module,exports,require){
"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.DAY = void 0;
exports.timestamp = timestamp;
exports.civilDate = civilDate;
exports.formatInstant = formatInstant;
exports.formatInterval = formatInterval;
exports.countdown = countdown;
exports.DAY = 86_400_000;
const civilFormatters = new Map();
function timestamp(at) {
    if (!Number.isSafeInteger(at) || Math.abs(at) > 8_640_000_000_000_000)
        throw new RangeError('Invalid millisecond timestamp');
}
function civilDate(at, timezone) {
    timestamp(at);
    let formatter = civilFormatters.get(timezone);
    if (!formatter) {
        formatter = new Intl.DateTimeFormat('en-US', { timeZone: timezone, year: 'numeric', month: '2-digit', day: '2-digit' });
        if (civilFormatters.size < 32)
            civilFormatters.set(timezone, formatter);
    }
    const parts = formatter.formatToParts(at);
    const part = (type) => parts.find(p => p.type === type).value;
    return `${part('year')}-${part('month')}-${part('day')}`;
}
const instantFormatters = new Map();
function formatInstant(at, timezone, locale = 'en', hour12 = false) {
    timestamp(at);
    const key = JSON.stringify([locale, timezone, hour12]);
    let formatter = instantFormatters.get(key);
    if (!formatter) {
        formatter = new Intl.DateTimeFormat(locale, { timeZone: timezone, year: 'numeric', month: 'short', day: '2-digit', weekday: 'short', hour: '2-digit', minute: '2-digit', second: '2-digit', timeZoneName: 'short', hourCycle: hour12 ? 'h12' : 'h23' });
        if (instantFormatters.size < 32)
            instantFormatters.set(key, formatter);
    }
    return formatter.format(at);
}
function formatInterval(start, end, timezone, locale = 'en', hour12 = false) {
    if (start >= end)
        throw new RangeError('Invalid interval');
    // Both dates stay visible across midnight, month/year changes, and DST folds.
    return `${formatInstant(start, timezone, locale, hour12)} – ${formatInstant(end, timezone, locale, hour12)}`;
}
function countdown(next, now) {
    timestamp(now);
    if (next === null)
        return null;
    timestamp(next);
    return Math.max(0, next - now);
}

},
"dashboard.js":function(module,exports,require){
"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.Dashboard = Dashboard;
const locales_js_1 = require("./locales.js");
const React = require("react");
const planner_ui_js_1 = require("./planner-ui.js");
const settings_ui_js_1 = require("./settings-ui.js");
const forecast_js_1 = require("./core/forecast.js");
const time_js_1 = require("./core/time.js");
const cost_js_1 = require("./core/cost.js");
const preferences_js_1 = require("./preferences.js");
const h = React.createElement;
const periodKey = (period) => period === 'off-peak' ? 'offPeak' : period;
const tone = (e) => e.confidence === 'verified' ? e.period : 'unknown';
const describe = (e, t) => [t(periodKey(e.period)), ...(e.confidence === 'verified' ? [] : [t('uncertain'), ...e.reasons.map(t)])].join(' · ');
const modelName = (id, t) => id === 'deepseek-flash' ? t('flash') : id === 'deepseek-v4-pro' ? t('pro') : id;
function select(label, value, options, onChange) {
    return h('label', { className: 'peaktempo-field' }, label, h('select', { value, 'aria-label': label, onChange: (e) => onChange(e.target.value) }, options.map(([v, l]) => h('option', { key: v, value: v }, l))));
}
function field(label, value, change, extra = {}) {
    return h('label', { className: 'peaktempo-field' }, label, h('input', { value, 'aria-label': label, onChange: (e) => change(e.target.value), ...extra }));
}
function Settings(props) {
    const { prefs, update, t } = props;
    const zoneErrorId = 'peaktempo-zone-error';
    const [zoneDraft, setZoneDraft] = React.useState(prefs.customZone);
    React.useEffect(() => setZoneDraft(prefs.customZone), [prefs.customZone]);
    return h('section', { className: 'peaktempo-section' }, h('h3', null, t('preferences')), h('div', { className: 'peaktempo-grid' }, select(t('language'), prefs.language, [['host', t('hostLanguage')], ...locales_js_1.languageOptions], v => update({ ...prefs, language: v })), select(t('timezone'), prefs.zone, ['local', 'utc', 'beijing', 'custom'].map(v => [v, t(v)]), v => update({ ...prefs, zone: v })), select(t('hourFormat'), String(prefs.hour12), [['false', t('hour24')], ['true', t('hour12')]], v => update({ ...prefs, hour12: v === 'true' })), select(t('appearance'), prefs.appearance, ['host', 'light', 'dark'].map(v => [v, t(v)]), v => update({ ...prefs, appearance: v }))), h('label', { className: 'peaktempo-check' }, h('input', { type: 'checkbox', checked: prefs.schedulePatterns, onChange: (e) => update({ ...prefs, schedulePatterns: e.target.checked }) }), t('schedulePatterns')), h('p', { className: 'peaktempo-muted' }, t('patternsHelp')), prefs.zone === 'custom' ? h('div', { className: 'peaktempo-grid' }, field(t('zoneName'), zoneDraft, setZoneDraft, { maxLength: 100, 'aria-invalid': !(0, forecast_js_1.validZone)(zoneDraft), 'aria-describedby': !(0, forecast_js_1.validZone)(zoneDraft) ? zoneErrorId : undefined }), h('button', { type: 'button', disabled: !(0, forecast_js_1.validZone)(zoneDraft), onClick: () => update({ ...prefs, customZone: zoneDraft }) }, t('apply')), !(0, forecast_js_1.validZone)(zoneDraft) ? h('small', { id: zoneErrorId }, t('invalidZone')) : null) : null, h('p', { className: 'peaktempo-muted' }, t('description')), h(settings_ui_js_1.ExtraSettings, props), h('p', { className: 'peaktempo-muted' }, t('localStorage')));
}
function Timeline({ day, zone, locale, t, hour12, now }) {
    const [selected, setSelected] = React.useState(null);
    const range = (s) => `${(0, time_js_1.formatInterval)(s.start, s.end, zone, locale, hour12)} · ${describe(s.evaluation, t)}`;
    const active = day.spans.find(s => s.start === selected) ?? day.spans.find(s => s.start <= now && now < s.end) ?? day.spans[0];
    const length = day.end - day.start;
    const ticks = React.useMemo(() => { const fmt = new Intl.DateTimeFormat(locale, { timeZone: zone, hour: '2-digit', minute: '2-digit', hourCycle: hour12 ? 'h12' : 'h23' }); return [day.start, day.start + Math.floor(length / 2), day.end].map(at => fmt.format(at)); }, [day.start, day.end, locale, zone, hour12]);
    return h('div', { className: 'peaktempo-day' }, h('div', { className: 'peaktempo-day-head' }, h('strong', null, new Intl.DateTimeFormat(locale, { timeZone: 'UTC', weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' }).format(Date.parse(day.date + 'T00:00:00Z'))), h('small', null, `${new Intl.NumberFormat(locale, { maximumFractionDigits: 2 }).format(day.verifiedOffPeakMs / 3600000)} ${t('offHours')}`)), length > 0 ? h('div', { className: 'peaktempo-track', role: 'group', 'aria-label': t('inspect') }, day.spans.map(s => h('button', { key: s.start, type: 'button', className: 'peaktempo-segment', 'data-tone': tone(s.evaluation), style: { flexGrow: s.end - s.start }, title: range(s), 'aria-label': range(s), 'aria-pressed': active === s, onFocus: () => setSelected(s.start), onMouseEnter: () => setSelected(s.start), onClick: () => setSelected(s.start) })), now >= day.start && now < day.end ? h('span', { className: 'peaktempo-marker', style: { left: `${(now - day.start) / length * 100}%` }, title: t('now'), 'aria-hidden': true }) : null) : null, length > 0 ? h('div', { className: 'peaktempo-axis', 'aria-hidden': true }, ...ticks.map((tick, i) => h('span', { key: i }, tick))) : null, active ? h('small', { className: 'peaktempo-interval' }, range(active)) : null);
}
function RateTables({ current, t, policy }) {
    const row = (model, period) => h('tr', { key: model.id + period }, h('th', { scope: 'row' }, `${modelName(model.id, t)} · ${t(period)}`), ...['cacheHit', 'cacheMiss', 'output'].map(k => h('td', { key: k }, model[period][k])));
    const table = (rows) => h('table', null, h('caption', null, t('usdUnit')), h('thead', null, h('tr', null, ...['model', 'cacheHit', 'cacheMiss', 'output'].map(k => h('th', { key: k, scope: 'col' }, t(k))))), h('tbody', null, rows));
    return h('section', { className: 'peaktempo-section' }, h('h3', null, t('currentRates')), h('p', { className: 'peaktempo-muted' }, t('activeModel')), current.confidence === 'verified' && current.period !== 'unknown' ? table(policy.models.map(m => row(m, current.period === 'peak' ? 'peak' : 'offPeak'))) : h('p', null, t('noCurrentRates')), h('h3', null, t('rateTable')), table(policy.models.flatMap(m => [row(m, 'peak'), row(m, 'offPeak')])));
}
function parseWorkload(input, output, cache) {
    if (!/^\d+$/.test(input) || !/^\d+$/.test(output) || !/^\d+(\.\d{1,2})?$/.test(cache))
        return null;
    const [whole, frac = ''] = cache.split('.');
    const w = { input: Number(input), output: Number(output), cacheBp: Number(whole) * 100 + Number(frac.padEnd(2, '0')) };
    return (0, cost_js_1.validWorkload)(w) ? w : null;
}
function Calculator(props) {
    const { prefs, update, t, locale, current, policy } = props;
    const [modelChoice, setModel] = React.useState(policy.models[0].id);
    const model = policy.models.some(m => m.id === modelChoice) ? modelChoice : policy.models[0].id;
    const [input, setInput] = React.useState(String(prefs.presets[1].input));
    const [output, setOutput] = React.useState(String(prefs.presets[1].output));
    const [cache, setCache] = React.useState(String(prefs.presets[1].cacheBp / 100));
    const [preset, setPreset] = React.useState(1);
    const nameOf = (i) => prefs.presets[i].name || t(`preset${i + 1}`);
    const [name, setName] = React.useState(prefs.presets[1].name);
    const w = parseWorkload(input, output, cache), result = w ? (0, cost_js_1.estimate)(policy, model, w) : null;
    const money = (s) => new Intl.NumberFormat(locale, { style: 'currency', currency: 'USD', maximumFractionDigits: 16 }).format(Number(s));
    const cost = (label, value) => h('div', { key: label, className: 'peaktempo-cost' }, h('small', null, label), h('strong', null, money(value)));
    const load = () => { const p = prefs.presets[preset]; setInput(String(p.input)); setOutput(String(p.output)); setCache(String(p.cacheBp / 100)); setName(p.name); };
    return h(React.Fragment, null, h('section', { id: sectionIds.calculator, className: 'peaktempo-section', hidden: props.section !== 'calculator' }, h('h3', null, t('calculator')), h('div', { className: 'peaktempo-grid' }, select(t('model'), model, policy.models.map(m => [m.id, modelName(m.id, t)]), setModel), field(t('inputTokens'), input, setInput, { inputMode: 'numeric', maxLength: 13 }), field(t('outputTokens'), output, setOutput, { inputMode: 'numeric', maxLength: 13 }), field(t('cacheRatio'), cache, setCache, { inputMode: 'decimal', maxLength: 6 })), result ? h(React.Fragment, null, h('div', { className: 'peaktempo-grid' }, cost(t('peakCost'), result.peak), cost(t('offCost'), result.offPeak), cost(t('savings'), result.difference)), current.confidence === 'verified' && current.period !== 'unknown' ? h('div', { className: 'peaktempo-grid' }, cost(t('currentPeriodEstimate'), current.period === 'peak' ? result.peak : result.offPeak), current.period === 'peak' ? cost(t('singlePeriodWait'), result.offPeak) : h('small', null, t('alreadyOff'))) : h('p', null, t('noComparison'))) : h('p', { role: 'status' }, t('invalidWorkload')), h('p', { className: 'peaktempo-muted' }, t('estimate')), h('div', { className: 'peaktempo-grid' }, select(t('preset'), String(preset), prefs.presets.map((_, i) => [String(i), nameOf(i)]), v => { setPreset(Number(v)); setName(prefs.presets[Number(v)].name); }), h('button', { type: 'button', onClick: load }, t('load')), field(t('presetName'), name, setName, { maxLength: 40, placeholder: nameOf(preset) }), h('button', { type: 'button', disabled: !w, onClick: () => { if (w)
            update({ ...prefs, presets: prefs.presets.map((p, i) => i === preset ? { ...w, name: name.trim() } : p) }); } }, t('savePreset'))), h('button', { type: 'button', onClick: () => props.navigate('planner') }, t('plannerNav'))), h('div', { id: sectionIds.planner, hidden: props.section !== 'planner' }, h('p', { className: 'peaktempo-muted' }, t('workloadFromCalculator'), ': ', w ? `${modelName(model, t)} · ${t('inputTokens')}: ${input} · ${t('outputTokens')}: ${output} · ${t('cacheRatio')}: ${cache}%` : t('invalidSharedWorkload')), h('button', { type: 'button', onClick: () => props.navigate('calculator') }, t('backToCalculator')), h(planner_ui_js_1.Planner, { ...props, model, workload: w })));
}
const sections = ['overview', 'rates', 'forecast', 'calculator', 'planner', 'preferences'];
const sectionIds = { overview: 'peaktempo-section-overview', rates: 'peaktempo-section-rates', forecast: 'peaktempo-section-forecast', calculator: 'peaktempo-section-calculator', planner: 'peaktempo-section-planner', preferences: 'peaktempo-section-preferences' };
const navPaths = { overview: 'M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z', rates: 'M3 5h18v14H3z M3 10h18 M3 15h18 M10 5v14', forecast: 'M3 5h18v16H3z M7 3v4 M17 3v4 M3 10h18 M7 14h2 M12 14h2 M17 14h2', calculator: 'M5 3h14v18H5z M8 7h8 M8 12h2 M14 12h2 M8 16h2 M14 16h2', planner: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18 M12 7v5l4 2', preferences: 'M4 6h16 M4 12h16 M4 18h16 M9 4v4 M15 10v4 M8 16v4' };
const sectionLabels = { overview: 'overview', rates: 'rates', forecast: 'forecastNav', calculator: 'calculatorNav', planner: 'plannerNav', preferences: 'preferencesNav' };
function Dashboard(props) {
    const [section, setSection] = React.useState('overview');
    const [resetRevision, setResetRevision] = React.useState(0);
    const content = React.useRef(null), previousSection = React.useRef(section);
    React.useEffect(() => { if (previousSection.current !== section) {
        previousSection.current = section;
        if (content.current)
            content.current.scrollTop = 0;
        content.current?.focus({ preventScroll: true });
    } }, [section]);
    const { now, current, locale, t, prefs, policy, policyUntil } = props, zone = (0, preferences_js_1.displayZone)(prefs), date = (0, time_js_1.civilDate)(now, zone);
    const days = React.useMemo(() => (0, forecast_js_1.forecast)(policy, date, zone, 7, policyUntil), [policy, date, zone, policyUntil]);
    const clocks = [['local', Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC'], ['utc', 'UTC'], ['beijing', 'Asia/Shanghai']];
    if (prefs.zone === 'custom')
        clocks.push(['custom', zone]);
    const dayProps = { zone, locale, t, hour12: prefs.hour12, now };
    return h('div', { className: 'peaktempo-layout' }, h('nav', { className: 'peaktempo-nav', 'aria-label': t('sectionNav') }, sections.map(s => h('button', { key: s, type: 'button', 'aria-pressed': section === s, 'aria-controls': sectionIds[s], onClick: () => setSection(s) }, h('svg', { viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 1.6, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true }, h('path', { d: navPaths[s] })), t(sectionLabels[s])))), h('div', { className: 'peaktempo-content', ref: content, tabIndex: -1, role: 'region', 'aria-label': t(sectionLabels[section]) }, h('div', { id: sectionIds.overview, hidden: section !== 'overview' }, h('p', { className: 'peaktempo-muted' }, props.transition), h('p', { className: 'peaktempo-reference' }, t('reference'), ' · ', describe(current, t)), h('p', { className: 'peaktempo-muted' }, t('billing')), h('section', { className: 'peaktempo-section' }, h('h3', null, t('clocks')), h('div', { className: 'peaktempo-clocks' }, clocks.map(([label, z]) => h('div', { className: 'peaktempo-clock', key: label }, h('small', { title: z }, t(label)), h('strong', { title: (0, time_js_1.formatInstant)(now, z, locale, prefs.hour12) }, new Intl.DateTimeFormat(locale, { timeZone: z, hour: '2-digit', minute: '2-digit', hourCycle: prefs.hour12 ? 'h12' : 'h23' }).format(now)), h('small', null, (0, time_js_1.civilDate)(now, z)))))), h('section', { className: 'peaktempo-section' }, h('h3', null, t('today'), ' · ', zone), h(Timeline, { ...dayProps, day: days[0] }), h('div', { className: 'peaktempo-legend' }, ...['off-peak', 'peak', 'unknown'].map(p => h('span', { key: p }, h('i', { 'data-tone': p }), t(p === 'unknown' ? 'uncertain' : periodKey(p))))), h('p', { className: 'peaktempo-muted' }, t('scheduleReference'))), h('footer', { className: 'peaktempo-section peaktempo-muted' }, h('div', null, t('policyVersion'), ': ', policy.policyVersion), h('div', null, t('verified'), ': ', policy.verifiedAt.slice(0, 10)), h('div', null, t('coverage'), ': ', policy.calendar.coverage?.from, ' – ', policy.calendar.coverage?.until, ' (', policy.calendar.timezone, ')'), h('div', null, t('verificationAge'), ': ', Math.max(0, Math.floor((now - Date.parse(policy.verifiedAt)) / 86400000)), ' ', t('days'), ' · ', t(current.freshness === 'stale' ? 'policy-stale' : current.freshness === 'not-yet-verified' ? 'policy-not-yet-verified' : 'policyCurrent')), props.staged ? h('div', null, t('stagedPolicy'), ': ', props.staged.policyVersion, ' · ', (0, time_js_1.formatInstant)(Date.parse(props.staged.effectiveAt), zone, locale, prefs.hour12)) : null, policy.calendar.interpretation === 'provisional' ? h('p', null, t('provisionalCalendar')) : null, h('a', { href: policy.sources[0], target: '_blank', rel: 'noopener noreferrer' }, t('source')), ' · ', h('a', { href: policy.calendar.sources[0], target: '_blank', rel: 'noopener noreferrer' }, t('calendarSource')))), h('div', { id: sectionIds.rates, hidden: section !== 'rates' }, section === 'rates' ? h(RateTables, props) : null), h('div', { id: sectionIds.forecast, hidden: section !== 'forecast' }, section === 'forecast' ? h('section', { className: 'peaktempo-section' }, h('h3', null, t('forecast')), days.map(day => h(Timeline, { ...dayProps, key: day.date, day }))) : null), h(Calculator, { ...props, key: resetRevision, section, navigate: setSection }), h('div', { id: sectionIds.preferences, hidden: section !== 'preferences' }, h(Settings, { ...props, resetPreferences: () => { props.update((0, preferences_js_1.readPreferences)(null)); setResetRevision(n => n + 1); } }))));
}

},
"extra-locales.js":function(module,exports,require){
"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.extraDictionaries = void 0;
// Bundled offline translations. No translation service or runtime dependency.
exports.extraDictionaries = {
    "es": {
        "reference": "Solo referencia oficial",
        "peak": "Punta",
        "offPeak": "Valle",
        "unknown": "Desconocido",
        "unverified": "Política/calendario inciertos",
        "billing": "Facturación del proveedor activo no verificada",
        "to": "Siguiente",
        "noTransition": "No hay cambio en los próximos 14 días",
        "source": "Fuente",
        "verified": "Verificado",
        "policy-not-effective": "No hay política aplicable en esta fecha",
        "calendar-out-of-coverage": "Fecha fuera del calendario verificado",
        "policy-stale": "La referencia de precios requiere revisión",
        "policy-not-yet-verified": "Precios no verificados para esta fecha",
        "holiday-interpretation-unconfirmed": "Interpretación provisional de facturación festiva",
        "provisionalTransition": "Cambio estimado",
        "close": "Cerrar",
        "dashboard": "Resumen de precios",
        "clocks": "Relojes",
        "local": "Local",
        "utc": "UTC",
        "beijing": "Pekín",
        "custom": "Personalizado",
        "timezone": "Zona horaria de pantalla",
        "zoneName": "Zona IANA (p. ej. Europe/Paris)",
        "invalidZone": "Introduce una zona IANA válida",
        "apply": "Aplicar",
        "hourFormat": "Formato de hora",
        "hour24": "24 horas",
        "hour12": "12 horas",
        "appearance": "Aspecto",
        "host": "Automático",
        "light": "Claro",
        "dark": "Oscuro",
        "preferences": "Preferencias",
        "localStorage": "Las preferencias y ajustes preestablecidos se guardan localmente si el navegador lo permite.",
        "today": "Cronograma diario de precios",
        "forecast": "Previsión de siete días",
        "offHours": "horas valle verificadas",
        "now": "Ahora",
        "inspect": "Ver intervalo",
        "uncertain": "Incierto",
        "scheduleReference": "Horario de referencia, no facturación de la ruta activa. Los intervalos inciertos son neutros.",
        "currentRates": "Tarifas de referencia actuales",
        "rateTable": "Tarifas punta y valle",
        "model": "Modelo",
        "cacheHit": "Entrada en caché",
        "cacheMiss": "Entrada sin caché",
        "output": "Salida",
        "usdUnit": "USD / millón de tokens",
        "noCurrentRates": "No se pueden confirmar las tarifas con esta política/calendario.",
        "coverage": "Cobertura del calendario",
        "calendarSource": "Aviso de festivos",
        "provisionalCalendar": "La interpretación de fechas de facturación festiva sigue siendo provisional.",
        "policyVersion": "Versión de política",
        "activeModel": "Modelo/proveedor activo: no verificado",
        "flash": "Flash",
        "pro": "Pro",
        "calculator": "Calculadora de costes",
        "inputTokens": "Tokens de entrada",
        "outputTokens": "Tokens de salida",
        "cacheRatio": "Aciertos de caché de entrada (%)",
        "invalidWorkload": "Introduce tokens enteros de 0 a 10¹² y un porcentaje de caché de 0 a 100 (hasta dos decimales).",
        "estimate": "Solo estimación, no factura. Supone igual uso en un solo periodo tarifario. Facturación entre periodos no verificada.",
        "peakCost": "Estimación punta",
        "offCost": "Estimación valle",
        "savings": "Punta menos valle",
        "runNow": "Ejecutar ahora (referencia)",
        "wait": "Esperar a valle (referencia)",
        "alreadyOff": "Ya es periodo valle en el horario de referencia; esperar no reduce más la tarifa.",
        "noComparison": "No se puede comparar ejecutar ahora: política/calendario inciertos.",
        "preset": "Preajuste",
        "load": "Cargar",
        "savePreset": "Guardar uso actual como preajuste",
        "presetName": "Nombre del preajuste",
        "preset1": "Tarea rápida",
        "preset2": "Carga estándar",
        "preset3": "Carga grande",
        "currentPeriodEstimate": "Estimación del periodo actual",
        "singlePeriodWait": "Estimación de tarifa valle",
        "planner": "Planificador inteligente de tareas",
        "plannerIntro": "Usa la carga de la calculadora. Busca hasta siete días de intervalos valle continuos verificados; solo planificación, sin ejecución.",
        "duration": "Duración de tarea (min)",
        "margin": "Margen de seguridad (min)",
        "earliest": "Inicio más temprano (UTC; vacío = ahora)",
        "deadline": "Fecha límite (UTC; opcional)",
        "invalidPlan": "Introduce fechas UTC válidas, duración de 1–10080 min y margen de 0–10080 min.",
        "recommended": "Siguiente ventana de referencia adecuada",
        "start": "Inicio",
        "finish": "Fin",
        "reservedUntil": "Reservado hasta (incluye margen)",
        "waitTime": "Espera",
        "hours": "h",
        "minutes": "min",
        "noFit": "No hay ventana verificada adecuada dentro de los límites",
        "longest": "Intervalo verificado disponible más largo",
        "noAlternative": "No hay intervalo verificado disponible.",
        "adjustPlan": "Prueba una tarea más corta, menor margen o plazo posterior; no presupongas cobertura no verificada.",
        "unavailable": "No disponible",
        "planCostLimit": "Mismo modelo y supuestos de tokens. Se omite el coste inmediato si la tarea cruza un límite tarifario o de política, incumple el plazo o inicio mínimo, o hay incertidumbre.",
        "providerAdvice": "El contrato verificado de cabecera no expone el proveedor, endpoint ni modelo actuales. Tarifas oficiales solo de referencia; rutas de terceros, personalizadas y proxy pueden diferir.",
        "approaching": "Próximo cambio de tarifa de referencia",
        "weekendAdvice": "Fin de semana UTC: revisa horario y confianza de la política antes de planificar.",
        "holidayAdvice": "Festivo chino: revisa la interpretación de festivos y la confianza de la política.",
        "plannerDefaults": "Valores del planificador y vigencia",
        "staleDays": "Umbral de revisión (días)",
        "staleLimit": "Un umbral menor puede marcar los datos como obsoletos antes; no amplía el intervalo revisado de la política. Los valores se aplican al reabrir el planificador.",
        "policyUpdates": "Actualizaciones de política de precios",
        "updateMode": "Modo de actualización",
        "offline": "Sin conexión (incluida / última válida)",
        "manual": "JSON revisado manualmente",
        "automatic": "Automático (no disponible)",
        "updateLimit": "No hay fuente automática de confianza configurada. Importa solo JSON revisado de forma independiente y de fuentes fiables; validar el esquema no verifica autenticidad. Sin solicitudes de red.",
        "policyJson": "JSON de política revisado (esquema v1)",
        "reviewPolicy": "Validar y guardar política",
        "policyInvalid": "Política inválida o duplicada; se conservan los datos anteriores.",
        "policyLimit": "Límite de tamaño o historial alcanzado; se conservan los datos anteriores.",
        "policyFutureReview": "Fecha de verificación futura; rechazada.",
        "policyDowngrade": "Fecha de vigencia o verificación anterior; rechazada.",
        "policyManualRequired": "Selecciona primero el modo manual.",
        "policySaved": "Política validada guardada; versiones futuras se activan solo en su fecha de vigencia.",
        "policyMemory": "Cambio aplicado solo en esta activación; almacenamiento local no disponible.",
        "policyResetDone": "Política incluida restaurada; historial importado borrado.",
        "resetPolicies": "Restaurar política incluida",
        "confirmPolicyReset": "Confirmar: descartar políticas importadas",
        "cancel": "Cancelar",
        "stagedPolicy": "Próxima política programada",
        "policy-staged": "Hay una política futura preparada; la referencia actual no se proyecta después de su activación.",
        "verificationAge": "Antigüedad de verificación",
        "days": "días",
        "policyCurrent": "Dentro del intervalo de revisión",
        "notifications": "Recordatorios del horario de referencia",
        "notificationLimit": "Notificaciones opcionales del navegador solo con la aplicación en ejecución. Requieren permiso y soporte de plataforma; horas de silencio en la zona de pantalla. Sin avalancha tras suspensión. La deduplicación entre ventanas usa Web Locks y almacenamiento local si están disponibles; si no, es de mejor esfuerzo.",
        "permission": "Permiso del navegador",
        "permission-default": "No solicitado",
        "permission-granted": "Concedido",
        "permission-denied": "Denegado",
        "permission-unsupported": "No disponible",
        "requestPermission": "Solicitar permiso del navegador",
        "enableReminders": "Activar recordatorios",
        "notifyStart": "Comienza valle",
        "notifyEnd": "Termina valle",
        "notifyLead": "Aviso previo (ambos cambios)",
        "quietHours": "Horas de silencio",
        "leadMinutes": "Aviso previo (min)",
        "quietFrom": "Silencio desde",
        "quietTo": "Silencio hasta",
        "reminderStart": "Comienza valle de referencia",
        "reminderEnd": "Termina valle de referencia",
        "reminderLead": "Se acerca un cambio de tarifa de referencia",
        "resetSettings": "Restablecer preferencias y preajustes",
        "confirmReset": "Confirmar restablecimiento de preferencias y preajustes",
        "overview": "Resumen",
        "rates": "Tarifas",
        "forecastNav": "Previsión",
        "calculatorNav": "Calculadora",
        "plannerNav": "Planificador",
        "preferencesNav": "Ajustes",
        "enterprise": "Profesional (rojo / azul)",
        "schedulePatterns": "Usar patrones en el horario",
        "patternsHelp": "Punta: rayas verticales; valle: sólido; incierto: diagonales. Los colores forzados del sistema siempre usan patrones.",
        "language": "Idioma",
        "hostLanguage": "Seguir idioma del anfitrión",
        "lowerRates": "valle = tarifas por token un {percent}% menores",
        "noUniformDiscount": "La reducción valle varía o no está verificada",
        "todayRelative": "hoy",
        "tomorrowRelative": "mañana",
        "transitionAt": "a las",
        "transitionOn": "el",
        "workloadFromCalculator": "Carga de la calculadora",
        "invalidSharedWorkload": "Carga de calculadora inválida; estimaciones no disponibles.",
        "backToCalculator": "Editar carga en la calculadora",
        "sectionNav": "Secciones de PeakTempo",
        "description": "Precios de referencia de DeepSeek, estimación de costes y planificación en horas valle. Local y sin conexión; facturación de la ruta activa sin verificar."
    },
    "fr": {
        "reference": "Référence officielle uniquement",
        "peak": "Pleine",
        "offPeak": "Creuse",
        "unknown": "Inconnu",
        "unverified": "Politique/calendrier incertains",
        "billing": "Facturation du fournisseur actif non vérifiée",
        "to": "Prochain",
        "noTransition": "Aucun changement trouvé sous 14 jours",
        "source": "Source",
        "verified": "Vérifié",
        "policy-not-effective": "Aucune politique applicable à cette date",
        "calendar-out-of-coverage": "Date hors calendrier vérifié",
        "policy-stale": "Référence tarifaire à réviser",
        "policy-not-yet-verified": "Tarifs non vérifiés à cette date",
        "holiday-interpretation-unconfirmed": "Interprétation provisoire de la facturation des jours fériés",
        "provisionalTransition": "Changement estimé",
        "close": "Fermer",
        "dashboard": "Aperçu des tarifs",
        "clocks": "Horloges",
        "local": "Locale",
        "utc": "UTC",
        "beijing": "Pékin",
        "custom": "Personnalisé",
        "timezone": "Fuseau horaire affiché",
        "zoneName": "Fuseau IANA (ex. Europe/Paris)",
        "invalidZone": "Saisir un fuseau IANA valide",
        "apply": "Appliquer",
        "hourFormat": "Format horaire",
        "hour24": "24 heures",
        "hour12": "12 heures",
        "appearance": "Apparence",
        "host": "Automatique",
        "light": "Clair",
        "dark": "Sombre",
        "preferences": "Préférences",
        "localStorage": "Les préférences et préréglages sont conservés localement si le navigateur le permet.",
        "today": "Chronologie tarifaire quotidienne",
        "forecast": "Prévision sur sept jours",
        "offHours": "heures creuses vérifiées",
        "now": "Maintenant",
        "inspect": "Examiner l’intervalle",
        "uncertain": "Incertain",
        "scheduleReference": "Calendrier de référence, pas la facturation de la route active. Les intervalles incertains sont neutres.",
        "currentRates": "Tarifs de référence actuels",
        "rateTable": "Tarifs heures pleines et creuses",
        "model": "Modèle",
        "cacheHit": "Entrée en cache",
        "cacheMiss": "Entrée hors cache",
        "output": "Sortie",
        "usdUnit": "USD / million de tokens",
        "noCurrentRates": "Tarifs actuels non confirmables avec cette politique ou ce calendrier.",
        "coverage": "Couverture du calendrier",
        "calendarSource": "Avis des jours fériés",
        "provisionalCalendar": "L’interprétation des dates de facturation des jours fériés reste provisoire.",
        "policyVersion": "Version de la politique",
        "activeModel": "Modèle/fournisseur actif : non vérifié",
        "flash": "Flash",
        "pro": "Pro",
        "calculator": "Calculateur de coûts",
        "inputTokens": "Tokens d’entrée",
        "outputTokens": "Tokens de sortie",
        "cacheRatio": "Taux de cache en entrée (%)",
        "invalidWorkload": "Saisir des nombres entiers de tokens de 0 à 10¹² et un pourcentage de cache de 0 à 100 (deux décimales max.).",
        "estimate": "Estimation uniquement, pas une facture. Suppose un usage identique sur une seule période tarifaire. Facturation lors d’un changement non vérifiée.",
        "peakCost": "Estimation heures pleines",
        "offCost": "Estimation heures creuses",
        "savings": "Heures pleines moins creuses",
        "runNow": "Exécuter maintenant (référence)",
        "wait": "Attendre les heures creuses (référence)",
        "alreadyOff": "Déjà en heures creuses selon la référence ; attendre ne réduit pas davantage le tarif.",
        "noComparison": "Comparaison immédiate indisponible : politique/calendrier incertains.",
        "preset": "Préréglage",
        "load": "Charger",
        "savePreset": "Enregistrer la charge actuelle comme préréglage",
        "presetName": "Nom du préréglage",
        "preset1": "Tâche rapide",
        "preset2": "Charge standard",
        "preset3": "Charge importante",
        "currentPeriodEstimate": "Estimation de la période actuelle",
        "singlePeriodWait": "Estimation en heures creuses",
        "planner": "Planificateur intelligent de tâches",
        "plannerIntro": "Utilise la charge du calculateur. Recherche sur sept jours au plus une période creuse vérifiée et ininterrompue ; planification uniquement, aucune exécution.",
        "duration": "Durée de tâche (min)",
        "margin": "Marge de sécurité (min)",
        "earliest": "Début au plus tôt (UTC ; vide = maintenant)",
        "deadline": "Échéance (UTC ; facultatif)",
        "invalidPlan": "Saisir des dates UTC valides, une durée de 1–10080 min et une marge de 0–10080 min.",
        "recommended": "Prochain créneau de référence adapté",
        "start": "Début",
        "finish": "Fin",
        "reservedUntil": "Réservé jusqu’à (marge incluse)",
        "waitTime": "Attente",
        "hours": "h",
        "minutes": "min",
        "noFit": "Aucun créneau vérifié adapté dans les limites",
        "longest": "Plus long intervalle vérifié disponible",
        "noAlternative": "Aucun intervalle vérifié disponible.",
        "adjustPlan": "Essayer une tâche plus courte, une marge réduite ou une échéance plus tardive ; ne jamais supposer une couverture non vérifiée.",
        "unavailable": "Indisponible",
        "planCostLimit": "Mêmes hypothèses de modèle et de tokens. Le coût immédiat est masqué si la tâche traverse une limite de tarif/politique, ne respecte pas l’échéance ou le début au plus tôt, ou si la confiance est incertaine.",
        "providerAdvice": "Le contrat vérifié de l’en-tête n’expose pas le fournisseur, le point d’accès ni le modèle actifs. Tarifs officiels à titre indicatif ; routes tierces, personnalisées ou proxy potentiellement différentes.",
        "approaching": "Changement de tarif de référence imminent",
        "weekendAdvice": "Week-end UTC : vérifier le calendrier affiché et la confiance dans la politique avant de planifier.",
        "holidayAdvice": "Jour férié chinois : vérifier l’interprétation et la confiance de la politique.",
        "plannerDefaults": "Valeurs par défaut et fraîcheur du planificateur",
        "staleDays": "Seuil de révision (jours)",
        "staleLimit": "Un seuil plus court peut signaler plus tôt des données périmées ; il ne prolonge pas l’intervalle révisé de la politique. Les valeurs s’appliquent à la réouverture du planificateur.",
        "policyUpdates": "Mises à jour de la politique tarifaire",
        "updateMode": "Mode de mise à jour",
        "offline": "Hors ligne (intégrée / dernière valide)",
        "manual": "JSON révisé manuellement",
        "automatic": "Automatique (indisponible)",
        "updateLimit": "Aucun flux automatique fiable configuré. Importer uniquement du JSON revu indépendamment de sources fiables ; valider le schéma ne prouve pas l’authenticité. Aucune requête réseau.",
        "policyJson": "JSON de politique révisé (schéma v1)",
        "reviewPolicy": "Valider et enregistrer la politique",
        "policyInvalid": "Politique invalide ou en double ; données précédentes conservées.",
        "policyLimit": "Limite de taille ou d’historique atteinte ; données précédentes conservées.",
        "policyFutureReview": "Date de vérification future ; rejetée.",
        "policyDowngrade": "Date d’effet ou de vérification plus ancienne ; rejetée.",
        "policyManualRequired": "Sélectionner d’abord le mode manuel.",
        "policySaved": "Politique validée enregistrée ; les versions futures ne s’activent qu’à leur date d’effet.",
        "policyMemory": "Modification valable pour cette activation uniquement ; stockage local indisponible.",
        "policyResetDone": "Politique intégrée restaurée ; historique importé effacé.",
        "resetPolicies": "Restaurer la politique intégrée",
        "confirmPolicyReset": "Confirmer : supprimer les politiques importées",
        "cancel": "Annuler",
        "stagedPolicy": "Prochaine politique programmée",
        "policy-staged": "Une politique future est préparée ; la référence actuelle ne se prolonge pas au-delà de son activation.",
        "verificationAge": "Âge de la vérification",
        "days": "jours",
        "policyCurrent": "Dans l’intervalle de révision",
        "notifications": "Rappels du calendrier de référence",
        "notificationLimit": "Notifications facultatives du navigateur uniquement lorsque l’application fonctionne. Autorisation et prise en charge requises ; heures silencieuses selon le fuseau affiché. Pas de rattrapage massif après veille. Déduplication entre fenêtres via Web Locks et stockage local si disponibles, sinon au mieux.",
        "permission": "Autorisation du navigateur",
        "permission-default": "Non demandée",
        "permission-granted": "Accordée",
        "permission-denied": "Refusée",
        "permission-unsupported": "Indisponible",
        "requestPermission": "Demander l’autorisation du navigateur",
        "enableReminders": "Activer les rappels",
        "notifyStart": "Début des heures creuses",
        "notifyEnd": "Fin des heures creuses",
        "notifyLead": "Préavis (deux transitions)",
        "quietHours": "Heures silencieuses",
        "leadMinutes": "Préavis (min)",
        "quietFrom": "Silence à partir de",
        "quietTo": "Silence jusqu’à",
        "reminderStart": "Début des heures creuses de référence",
        "reminderEnd": "Fin des heures creuses de référence",
        "reminderLead": "Changement de tarif de référence imminent",
        "resetSettings": "Réinitialiser préférences et préréglages",
        "confirmReset": "Confirmer la réinitialisation des préférences et préréglages",
        "overview": "Aperçu",
        "rates": "Tarifs",
        "forecastNav": "Prévision",
        "calculatorNav": "Calculateur",
        "plannerNav": "Planificateur",
        "preferencesNav": "Réglages",
        "enterprise": "Professionnel (rouge / bleu)",
        "schedulePatterns": "Utiliser des motifs",
        "patternsHelp": "Heures pleines : rayures verticales ; creuses : uni ; incertain : diagonales. Les couleurs forcées du système utilisent toujours des motifs.",
        "language": "Langue",
        "hostLanguage": "Suivre la langue de l’hôte",
        "lowerRates": "heures creuses = tarifs par token inférieurs de {percent} %",
        "noUniformDiscount": "Réduction en heures creuses variable ou non vérifiée",
        "todayRelative": "aujourd’hui",
        "tomorrowRelative": "demain",
        "transitionAt": "à",
        "transitionOn": "le",
        "workloadFromCalculator": "Charge du calculateur",
        "invalidSharedWorkload": "Charge du calculateur invalide ; estimations indisponibles.",
        "backToCalculator": "Modifier la charge dans le calculateur",
        "sectionNav": "Sections de PeakTempo",
        "description": "Tarifs de référence DeepSeek, estimations de coûts et planification en heures creuses. Local et hors ligne ; facturation de la route active non vérifiée."
    },
    "de": {
        "reference": "Nur offizielle Referenz",
        "peak": "Spitzenzeit",
        "offPeak": "Nebenzeit",
        "unknown": "Unbekannt",
        "unverified": "Richtlinie/Kalender unsicher",
        "billing": "Abrechnung des aktiven Anbieters nicht verifiziert",
        "to": "Nächster Wechsel",
        "noTransition": "Kein Wechsel innerhalb von 14 Tagen gefunden",
        "source": "Quelle",
        "verified": "Verifiziert",
        "policy-not-effective": "Keine gültige Richtlinie für dieses Datum",
        "calendar-out-of-coverage": "Datum außerhalb des verifizierten Kalenders",
        "policy-stale": "Preisreferenz muss überprüft werden",
        "policy-not-yet-verified": "Preise für dieses Datum nicht verifiziert",
        "holiday-interpretation-unconfirmed": "Auslegung der Feiertagsabrechnung vorläufig",
        "provisionalTransition": "Geschätzter Wechsel",
        "close": "Schließen",
        "dashboard": "Preisübersicht",
        "clocks": "Uhren",
        "local": "Lokal",
        "utc": "UTC",
        "beijing": "Peking",
        "custom": "Benutzerdefiniert",
        "timezone": "Anzeigezeitzone",
        "zoneName": "IANA-Zeitzone (z. B. Europe/Paris)",
        "invalidZone": "Gültige IANA-Zeitzone eingeben",
        "apply": "Anwenden",
        "hourFormat": "Zeitformat",
        "hour24": "24 Stunden",
        "hour12": "12 Stunden",
        "appearance": "Darstellung",
        "host": "Automatisch",
        "light": "Hell",
        "dark": "Dunkel",
        "preferences": "Einstellungen",
        "localStorage": "Einstellungen und Vorlagen werden, sofern verfügbar, lokal im Browser gespeichert.",
        "today": "Tagespreisverlauf",
        "forecast": "Sieben-Tage-Vorschau",
        "offHours": "verifizierte Nebenzeitstunden",
        "now": "Jetzt",
        "inspect": "Intervall prüfen",
        "uncertain": "Unsicher",
        "scheduleReference": "Referenzzeitplan, keine Abrechnung der aktiven Route. Unsichere Intervalle sind neutral.",
        "currentRates": "Aktuelle Referenztarife",
        "rateTable": "Spitzen- und Nebenzeittarife",
        "model": "Modell",
        "cacheHit": "Eingabe Cache-Treffer",
        "cacheMiss": "Eingabe Cache-Fehltreffer",
        "output": "Ausgabe",
        "usdUnit": "USD / Mio. Token",
        "noCurrentRates": "Aktuelle Tarife sind anhand dieser Richtlinie/dieses Kalenders nicht bestätigbar.",
        "coverage": "Kalenderabdeckung",
        "calendarSource": "Feiertagsmitteilung",
        "provisionalCalendar": "Die Auslegung der Abrechnungstage an Feiertagen bleibt vorläufig.",
        "policyVersion": "Richtlinienversion",
        "activeModel": "Aktives Modell/Anbieter: nicht verifiziert",
        "flash": "Flash",
        "pro": "Pro",
        "calculator": "Kostenrechner",
        "inputTokens": "Eingabetoken",
        "outputTokens": "Ausgabetoken",
        "cacheRatio": "Cache-Trefferrate der Eingabe (%)",
        "invalidWorkload": "Ganze Tokenzahlen von 0 bis 10¹² und Cache-Anteil von 0 bis 100 (max. zwei Dezimalstellen) eingeben.",
        "estimate": "Nur Schätzung, keine Rechnung. Gleiche Nutzung in einem Tarifzeitraum angenommen. Abrechnung über Tarifwechsel hinweg nicht verifiziert.",
        "peakCost": "Schätzung Spitzenzeit",
        "offCost": "Schätzung Nebenzeit",
        "savings": "Spitzenzeit minus Nebenzeit",
        "runNow": "Jetzt ausführen (Referenz)",
        "wait": "Auf Nebenzeit warten (Referenz)",
        "alreadyOff": "Laut Referenz bereits Nebenzeit; Warten senkt den Tarif nicht weiter.",
        "noComparison": "Sofortvergleich nicht möglich: Richtlinie/Kalender unsicher.",
        "preset": "Vorlage",
        "load": "Laden",
        "savePreset": "Aktuelle Last als Vorlage speichern",
        "presetName": "Vorlagenname",
        "preset1": "Schnelle Aufgabe",
        "preset2": "Standardlast",
        "preset3": "Große Last",
        "currentPeriodEstimate": "Schätzung für aktuellen Zeitraum",
        "singlePeriodWait": "Nebenzeitkostenschätzung",
        "planner": "Intelligenter Aufgabenplaner",
        "plannerIntro": "Verwendet die Rechnerlast. Sucht bis zu sieben Tage nach verifizierter durchgehender Nebenzeit; nur Planung, keine Ausführung.",
        "duration": "Aufgabendauer (Min.)",
        "margin": "Sicherheitspuffer (Min.)",
        "earliest": "Frühester Start (UTC; leer = jetzt)",
        "deadline": "Frist (UTC; optional)",
        "invalidPlan": "Gültige UTC-Daten, Dauer 1–10080 Min. und Puffer 0–10080 Min. eingeben.",
        "recommended": "Nächstes geeignetes Referenzfenster",
        "start": "Start",
        "finish": "Ende",
        "reservedUntil": "Reserviert bis (inkl. Puffer)",
        "waitTime": "Wartezeit",
        "hours": "Std.",
        "minutes": "Min.",
        "noFit": "Kein geeignetes verifiziertes Zeitfenster innerhalb der Grenzen",
        "longest": "Längstes verfügbares verifiziertes Intervall",
        "noAlternative": "Kein verifiziertes Intervall verfügbar.",
        "adjustPlan": "Kürzere Aufgabe, kleineren Puffer oder spätere Frist versuchen; nie unverifizierte Abdeckung annehmen.",
        "unavailable": "Nicht verfügbar",
        "planCostLimit": "Gleiche Modell- und Tokenannahmen. Sofortkosten entfallen bei Tarif-/Richtlinienwechsel, Verletzung der Frist oder des frühesten Starts oder unsicherer Datenlage.",
        "providerAdvice": "Der verifizierte Header-Vertrag stellt aktuellen Anbieter, Endpunkt und Modell nicht bereit. Offizielle Tarife dienen nur als Referenz; Drittanbieter-, benutzerdefinierte und Proxy-Routen können abweichen.",
        "approaching": "Bevorstehender Referenztarifwechsel",
        "weekendAdvice": "UTC-Wochenende: vor Planung angezeigten Zeitplan und Richtlinienvertrauen prüfen.",
        "holidayAdvice": "Chinesischer Feiertag: Feiertagsauslegung und Richtlinienvertrauen prüfen.",
        "plannerDefaults": "Planer-Standardwerte und Aktualität",
        "staleDays": "Prüfschwelle (Tage)",
        "staleLimit": "Eine kürzere Prüfschwelle kann Daten früher als veraltet markieren, verlängert aber nicht das geprüfte Richtlinienintervall. Standardwerte gelten beim erneuten Öffnen des Planers.",
        "policyUpdates": "Aktualisierung der Preisrichtlinie",
        "updateMode": "Aktualisierungsmodus",
        "offline": "Offline (mitgeliefert / zuletzt gültig)",
        "manual": "Manuell geprüftes JSON",
        "automatic": "Automatisch (nicht verfügbar)",
        "updateLimit": "Keine vertrauenswürdige automatische Quelle konfiguriert. Nur unabhängig geprüftes JSON aus vertrauenswürdigen Quellen importieren; Schema-Prüfung ist keine Echtheitsprüfung. Keine Netzwerkanfragen.",
        "policyJson": "Geprüftes Richtlinien-JSON (Schema v1)",
        "reviewPolicy": "Richtlinie prüfen und speichern",
        "policyInvalid": "Ungültige oder doppelte Richtlinie; bisherige Daten bleiben erhalten.",
        "policyLimit": "Größen- oder Verlaufslimit erreicht; bisherige Daten bleiben erhalten.",
        "policyFutureReview": "Prüfdatum liegt in der Zukunft; abgelehnt.",
        "policyDowngrade": "Älteres Gültigkeits- oder Prüfdatum; abgelehnt.",
        "policyManualRequired": "Zuerst manuellen Modus wählen.",
        "policySaved": "Geprüfte Richtlinie gespeichert; künftige Versionen werden erst zum Gültigkeitszeitpunkt aktiv.",
        "policyMemory": "Änderung gilt nur für diese Aktivierung; lokaler Speicher nicht verfügbar.",
        "policyResetDone": "Mitgelieferte Richtlinie wiederhergestellt; importierter Verlauf gelöscht.",
        "resetPolicies": "Mitgelieferte Richtlinie wiederherstellen",
        "confirmPolicyReset": "Bestätigen: importierte Richtlinien verwerfen",
        "cancel": "Abbrechen",
        "stagedPolicy": "Nächste vorgemerkte Richtlinie",
        "policy-staged": "Künftige Richtlinie vorgemerkt; die aktuelle Referenz wird nicht über ihre Aktivierung hinaus projiziert.",
        "verificationAge": "Alter der Verifizierung",
        "days": "Tage",
        "policyCurrent": "Innerhalb des Prüfintervalls",
        "notifications": "Erinnerungen zum Referenzzeitplan",
        "notificationLimit": "Optionale Browserbenachrichtigungen nur bei laufender App. Berechtigung und Plattformunterstützung nötig; Ruhezeiten in Anzeigezeitzone. Keine Benachrichtigungsflut nach Ruhezustand. Fensterübergreifende Deduplizierung mit Web Locks und lokalem Speicher, sofern unterstützt; sonst nach Möglichkeit.",
        "permission": "Browserberechtigung",
        "permission-default": "Nicht angefordert",
        "permission-granted": "Erteilt",
        "permission-denied": "Verweigert",
        "permission-unsupported": "Nicht verfügbar",
        "requestPermission": "Browserberechtigung anfordern",
        "enableReminders": "Erinnerungen aktivieren",
        "notifyStart": "Nebenzeit beginnt",
        "notifyEnd": "Nebenzeit endet",
        "notifyLead": "Vorwarnung (beide Wechsel)",
        "quietHours": "Ruhezeiten",
        "leadMinutes": "Vorwarnung (Min.)",
        "quietFrom": "Ruhe ab",
        "quietTo": "Ruhe bis",
        "reminderStart": "Referenz-Nebenzeit beginnt",
        "reminderEnd": "Referenz-Nebenzeit endet",
        "reminderLead": "Referenztarifwechsel steht bevor",
        "resetSettings": "Einstellungen und Vorlagen zurücksetzen",
        "confirmReset": "Zurücksetzen von Einstellungen und Vorlagen bestätigen",
        "overview": "Übersicht",
        "rates": "Tarife",
        "forecastNav": "Vorschau",
        "calculatorNav": "Rechner",
        "plannerNav": "Planer",
        "preferencesNav": "Einstellungen",
        "enterprise": "Enterprise (Rot / Blau)",
        "schedulePatterns": "Zeitplanmuster verwenden",
        "patternsHelp": "Spitzenzeit: vertikale Streifen; Nebenzeit: Vollfarbe; unsicher: diagonal. Erzwungene Systemfarben verwenden immer Muster.",
        "language": "Sprache",
        "hostLanguage": "Host-Sprache übernehmen",
        "lowerRates": "Nebenzeit = {percent}% niedrigere Tokenpreise",
        "noUniformDiscount": "Nebenzeit-Rabatt variiert oder ist nicht verifiziert",
        "todayRelative": "heute",
        "tomorrowRelative": "morgen",
        "transitionAt": "um",
        "transitionOn": "am",
        "workloadFromCalculator": "Last aus Rechner",
        "invalidSharedWorkload": "Ungültige Rechnerlast; Kostenschätzungen nicht verfügbar.",
        "backToCalculator": "Last im Rechner bearbeiten",
        "sectionNav": "PeakTempo-Bereiche",
        "description": "DeepSeek-Referenzpreise, Kostenschätzungen und Planung außerhalb der Spitzenzeiten. Lokal und offline; Abrechnung der aktiven Route nicht verifiziert."
    },
    "pt": {
        "reference": "Apenas referência oficial",
        "peak": "Pico",
        "offPeak": "Fora de pico",
        "unknown": "Desconhecido",
        "unverified": "Política/calendário incertos",
        "billing": "Cobrança do provedor ativo não verificada",
        "to": "Próximo",
        "noTransition": "Nenhuma transição encontrada em 14 dias",
        "source": "Fonte",
        "verified": "Verificado",
        "policy-not-effective": "Sem política aplicável nesta data",
        "calendar-out-of-coverage": "Data fora do calendário verificado",
        "policy-stale": "Referência de preços requer revisão",
        "policy-not-yet-verified": "Preços não verificados nesta data",
        "holiday-interpretation-unconfirmed": "Interpretação provisória da cobrança em feriados",
        "provisionalTransition": "Transição estimada",
        "close": "Fechar",
        "dashboard": "Visão geral de preços",
        "clocks": "Relógios",
        "local": "Local",
        "utc": "UTC",
        "beijing": "Pequim",
        "custom": "Personalizado",
        "timezone": "Fuso horário exibido",
        "zoneName": "Fuso IANA (ex. Europe/Paris)",
        "invalidZone": "Insira um fuso IANA válido",
        "apply": "Aplicar",
        "hourFormat": "Formato de hora",
        "hour24": "24 horas",
        "hour12": "12 horas",
        "appearance": "Aparência",
        "host": "Automático",
        "light": "Claro",
        "dark": "Escuro",
        "preferences": "Preferências",
        "localStorage": "Preferências e predefinições são armazenadas localmente quando o navegador permite.",
        "today": "Linha do tempo diária de preços",
        "forecast": "Previsão de sete dias",
        "offHours": "horas fora de pico verificadas",
        "now": "Agora",
        "inspect": "Examinar intervalo",
        "uncertain": "Incerto",
        "scheduleReference": "Horário de referência, não a cobrança da rota ativa. Intervalos incertos são neutros.",
        "currentRates": "Tarifas de referência atuais",
        "rateTable": "Tarifas de pico e fora de pico",
        "model": "Modelo",
        "cacheHit": "Entrada em cache",
        "cacheMiss": "Entrada sem cache",
        "output": "Saída",
        "usdUnit": "USD / milhão de tokens",
        "noCurrentRates": "Não é possível confirmar as tarifas atuais com esta política/calendário.",
        "coverage": "Cobertura do calendário",
        "calendarSource": "Aviso de feriados",
        "provisionalCalendar": "A interpretação das datas de cobrança em feriados permanece provisória.",
        "policyVersion": "Versão da política",
        "activeModel": "Modelo/provedor ativo: não verificado",
        "flash": "Flash",
        "pro": "Pro",
        "calculator": "Calculadora de custos",
        "inputTokens": "Tokens de entrada",
        "outputTokens": "Tokens de saída",
        "cacheRatio": "Acertos de cache de entrada (%)",
        "invalidWorkload": "Insira tokens inteiros de 0 a 10¹² e porcentagem de cache de 0 a 100 (até duas casas decimais).",
        "estimate": "Apenas estimativa, não fatura. Assume uso idêntico em um período tarifário. Cobrança entre períodos não verificada.",
        "peakCost": "Estimativa de pico",
        "offCost": "Estimativa fora de pico",
        "savings": "Pico menos fora de pico",
        "runNow": "Executar agora (referência)",
        "wait": "Aguardar fora de pico (referência)",
        "alreadyOff": "Já está fora de pico no horário de referência; esperar não reduz mais a tarifa.",
        "noComparison": "Comparação imediata indisponível: política/calendário incertos.",
        "preset": "Predefinição",
        "load": "Carregar",
        "savePreset": "Salvar carga atual na predefinição",
        "presetName": "Nome da predefinição",
        "preset1": "Tarefa rápida",
        "preset2": "Carga padrão",
        "preset3": "Carga grande",
        "currentPeriodEstimate": "Estimativa do período atual",
        "singlePeriodWait": "Estimativa fora de pico",
        "planner": "Planejador inteligente de tarefas",
        "plannerIntro": "Usa a carga da calculadora. Busca até sete dias por tempo fora de pico contínuo e verificado; apenas planejamento, sem execução.",
        "duration": "Duração da tarefa (min)",
        "margin": "Margem de segurança (min)",
        "earliest": "Início mais cedo (UTC; vazio = agora)",
        "deadline": "Prazo (UTC; opcional)",
        "invalidPlan": "Insira datas UTC válidas, duração de 1–10080 min e margem de 0–10080 min.",
        "recommended": "Próxima janela de referência adequada",
        "start": "Início",
        "finish": "Fim",
        "reservedUntil": "Reservado até (com margem)",
        "waitTime": "Espera",
        "hours": "h",
        "minutes": "min",
        "noFit": "Nenhuma janela verificada adequada dentro dos limites",
        "longest": "Maior intervalo verificado disponível",
        "noAlternative": "Nenhum intervalo verificado disponível.",
        "adjustPlan": "Tente tarefa mais curta, margem menor ou prazo posterior; nunca suponha cobertura não verificada.",
        "unavailable": "Indisponível",
        "planCostLimit": "Mesmas premissas de modelo e tokens. O custo imediato é omitido se a tarefa cruzar limite tarifário/de política, violar prazo/início mínimo ou houver incerteza.",
        "providerAdvice": "O contrato verificado do cabeçalho não expõe provedor, endpoint ou modelo atual. Tarifas oficiais são apenas referência; rotas de terceiros, personalizadas e proxy podem diferir.",
        "approaching": "Próxima mudança de tarifa de referência",
        "weekendAdvice": "Fim de semana UTC: confira o horário exibido e a confiança na política antes de planejar.",
        "holidayAdvice": "Feriado chinês: confira a interpretação de feriados e a confiança na política.",
        "plannerDefaults": "Padrões e atualidade do planejador",
        "staleDays": "Limite de revisão (dias)",
        "staleLimit": "Um limite menor pode marcar dados desatualizados antes; não amplia o intervalo revisado da política. Os padrões se aplicam ao reabrir o planejador.",
        "policyUpdates": "Atualizações da política de preços",
        "updateMode": "Modo de atualização",
        "offline": "Offline (incluída / última válida)",
        "manual": "JSON revisado manualmente",
        "automatic": "Automático (indisponível)",
        "updateLimit": "Nenhuma fonte automática confiável configurada. Importe apenas JSON revisado independentemente de fontes confiáveis; validação de esquema não verifica autenticidade. Sem requisições de rede.",
        "policyJson": "JSON de política revisado (esquema v1)",
        "reviewPolicy": "Validar e salvar política",
        "policyInvalid": "Política inválida ou duplicada; dados anteriores mantidos.",
        "policyLimit": "Limite de tamanho ou histórico atingido; dados anteriores mantidos.",
        "policyFutureReview": "Data de verificação futura; rejeitada.",
        "policyDowngrade": "Data de vigência ou verificação mais antiga; rejeitada.",
        "policyManualRequired": "Selecione primeiro o modo manual.",
        "policySaved": "Política validada salva; versões futuras só são ativadas no instante de vigência.",
        "policyMemory": "Alteração válida apenas nesta ativação; armazenamento local indisponível.",
        "policyResetDone": "Política incluída restaurada; histórico importado limpo.",
        "resetPolicies": "Restaurar política incluída",
        "confirmPolicyReset": "Confirmar: descartar políticas importadas",
        "cancel": "Cancelar",
        "stagedPolicy": "Próxima política agendada",
        "policy-staged": "Há uma política futura preparada; a referência atual não é projetada além da ativação.",
        "verificationAge": "Tempo desde verificação",
        "days": "dias",
        "policyCurrent": "Dentro do intervalo de revisão",
        "notifications": "Lembretes do horário de referência",
        "notificationLimit": "Notificações opcionais do navegador apenas com o aplicativo em execução. Exigem permissão e suporte; horas silenciosas usam fuso exibido. Sem enxurrada após suspensão. Deduplicação entre janelas usa Web Locks e armazenamento local quando disponíveis; caso contrário, melhor esforço.",
        "permission": "Permissão do navegador",
        "permission-default": "Não solicitada",
        "permission-granted": "Concedida",
        "permission-denied": "Negada",
        "permission-unsupported": "Indisponível",
        "requestPermission": "Solicitar permissão do navegador",
        "enableReminders": "Ativar lembretes",
        "notifyStart": "Início fora de pico",
        "notifyEnd": "Fim fora de pico",
        "notifyLead": "Aviso antecipado (ambas transições)",
        "quietHours": "Horas silenciosas",
        "leadMinutes": "Aviso antecipado (min)",
        "quietFrom": "Silêncio desde",
        "quietTo": "Silêncio até",
        "reminderStart": "Início fora de pico de referência",
        "reminderEnd": "Fim fora de pico de referência",
        "reminderLead": "Mudança de tarifa de referência próxima",
        "resetSettings": "Redefinir preferências e predefinições",
        "confirmReset": "Confirmar redefinição de preferências e predefinições",
        "overview": "Visão geral",
        "rates": "Tarifas",
        "forecastNav": "Previsão",
        "calculatorNav": "Calculadora",
        "plannerNav": "Planejador",
        "preferencesNav": "Configurações",
        "enterprise": "Profissional (vermelho / azul)",
        "schedulePatterns": "Usar padrões no horário",
        "patternsHelp": "Pico: listras verticais; fora de pico: sólido; incerto: diagonais. Cores forçadas do sistema sempre usam padrões.",
        "language": "Idioma",
        "hostLanguage": "Seguir idioma do aplicativo",
        "lowerRates": "fora de pico = tarifas por token {percent}% menores",
        "noUniformDiscount": "Redução fora de pico varia ou não foi verificada",
        "todayRelative": "hoje",
        "tomorrowRelative": "amanhã",
        "transitionAt": "às",
        "transitionOn": "em",
        "workloadFromCalculator": "Carga da calculadora",
        "invalidSharedWorkload": "Carga da calculadora inválida; estimativas indisponíveis.",
        "backToCalculator": "Editar carga na calculadora",
        "sectionNav": "Seções do PeakTempo",
        "description": "Preços de referência da DeepSeek, estimativas de custos e planejamento fora do horário de pico. Local e offline; cobrança da rota ativa não verificada."
    },
    "ru": {
        "reference": "Только официальные справочные цены",
        "peak": "Пик",
        "offPeak": "Вне пика",
        "unknown": "Неизвестно",
        "unverified": "Политика или календарь не подтверждены",
        "billing": "Тарификация активного провайдера не проверена",
        "to": "Далее",
        "noTransition": "Переход не найден в пределах 14 дней",
        "source": "Источник",
        "verified": "Проверено",
        "policy-not-effective": "На эту дату нет применимой политики",
        "calendar-out-of-coverage": "Дата вне проверенного календаря",
        "policy-stale": "Цены требуют повторной проверки",
        "policy-not-yet-verified": "Цены на эту дату не проверены",
        "holiday-interpretation-unconfirmed": "Трактовка тарификации в праздники предварительная",
        "provisionalTransition": "Ожидаемый переход",
        "close": "Закрыть",
        "dashboard": "Обзор цен",
        "clocks": "Часы",
        "local": "Местное",
        "utc": "UTC",
        "beijing": "Пекин",
        "custom": "Другой",
        "timezone": "Часовой пояс отображения",
        "zoneName": "Зона IANA (например, Europe/Paris)",
        "invalidZone": "Введите допустимую зону IANA",
        "apply": "Применить",
        "hourFormat": "Формат времени",
        "hour24": "24 часа",
        "hour12": "12 часов",
        "appearance": "Оформление",
        "host": "Автоматически",
        "light": "Светлая",
        "dark": "Тёмная",
        "preferences": "Настройки",
        "localStorage": "Настройки и шаблоны сохраняются локально в браузере, если доступно.",
        "today": "Суточный график цен",
        "forecast": "Прогноз на семь дней",
        "offHours": "проверенных часов вне пика",
        "now": "Сейчас",
        "inspect": "Просмотреть интервал",
        "uncertain": "Неопределённо",
        "scheduleReference": "Справочный график, не тарификация активного маршрута. Неопределённые интервалы нейтральны.",
        "currentRates": "Текущие справочные тарифы",
        "rateTable": "Тарифы в пик и вне пика",
        "model": "Модель",
        "cacheHit": "Ввод из кэша",
        "cacheMiss": "Ввод без кэша",
        "output": "Вывод",
        "usdUnit": "USD / млн токенов",
        "noCurrentRates": "Текущие тарифы нельзя подтвердить по этой политике или календарю.",
        "coverage": "Охват календаря",
        "calendarSource": "Уведомление о праздниках",
        "provisionalCalendar": "Трактовка дат тарификации в праздники остаётся предварительной.",
        "policyVersion": "Версия политики",
        "activeModel": "Активная модель/провайдер: не проверены",
        "flash": "Flash",
        "pro": "Pro",
        "calculator": "Калькулятор стоимости",
        "inputTokens": "Входные токены",
        "outputTokens": "Выходные токены",
        "cacheRatio": "Попадания в кэш ввода (%)",
        "invalidWorkload": "Введите целые числа токенов от 0 до 10¹² и долю кэша от 0 до 100 (до двух знаков после запятой).",
        "estimate": "Только оценка, не счёт. Предполагается одинаковое потребление в одном тарифном периоде. Тарификация при переходе не проверена.",
        "peakCost": "Оценка в пик",
        "offCost": "Оценка вне пика",
        "savings": "Пик минус вне пика",
        "runNow": "Запуск сейчас (справочно)",
        "wait": "Ждать вне пика (справочно)",
        "alreadyOff": "По справочному графику уже вне пика; ожидание не снизит тариф дополнительно.",
        "noComparison": "Сравнение запуска сейчас недоступно: политика или календарь не подтверждены.",
        "preset": "Шаблон",
        "load": "Загрузить",
        "savePreset": "Сохранить нагрузку в шаблон",
        "presetName": "Имя шаблона",
        "preset1": "Быстрая задача",
        "preset2": "Стандартная нагрузка",
        "preset3": "Большая нагрузка",
        "currentPeriodEstimate": "Оценка текущего периода",
        "singlePeriodWait": "Оценка по тарифу вне пика",
        "planner": "Умный планировщик задач",
        "plannerIntro": "Использует нагрузку калькулятора. Ищет до семи дней непрерывное проверенное время вне пика; только планирование, без выполнения задач.",
        "duration": "Длительность задачи (мин)",
        "margin": "Запас времени (мин)",
        "earliest": "Самое раннее начало (UTC; пусто = сейчас)",
        "deadline": "Крайний срок (UTC; необязательно)",
        "invalidPlan": "Введите допустимые даты UTC, длительность 1–10080 мин и запас 0–10080 мин.",
        "recommended": "Следующее подходящее справочное окно",
        "start": "Начало",
        "finish": "Окончание",
        "reservedUntil": "Зарезервировано до (с запасом)",
        "waitTime": "Ожидание",
        "hours": "ч",
        "minutes": "мин",
        "noFit": "Нет подходящего проверенного окна в заданных пределах",
        "longest": "Самый длинный доступный проверенный интервал",
        "noAlternative": "Нет доступных проверенных интервалов.",
        "adjustPlan": "Попробуйте сократить задачу или запас либо перенести срок; не предполагайте непроверенный охват.",
        "unavailable": "Недоступно",
        "planCostLimit": "Те же допущения о модели и токенах. Стоимость запуска сейчас скрыта при пересечении границы тарифа/политики, нарушении срока или раннего старта либо неопределённости.",
        "providerAdvice": "Проверенный контракт заголовка не раскрывает текущие провайдер, конечную точку и модель. Официальные тарифы только справочные; сторонние, пользовательские и прокси-маршруты могут отличаться.",
        "approaching": "Скорый переход справочного тарифа",
        "weekendAdvice": "Выходные UTC: перед планированием проверьте график и достоверность политики.",
        "holidayAdvice": "Китайский праздник: проверьте трактовку праздников и достоверность политики.",
        "plannerDefaults": "Настройки планировщика и актуальность",
        "staleDays": "Порог пересмотра (дни)",
        "staleLimit": "Меньший порог позволяет раньше считать данные устаревшими, но не продлевает проверенный интервал политики. Значения применяются при повторном открытии планировщика.",
        "policyUpdates": "Обновления ценовой политики",
        "updateMode": "Режим обновления",
        "offline": "Офлайн (встроенная / последняя действительная)",
        "manual": "Проверенный вручную JSON",
        "automatic": "Автоматически (недоступно)",
        "updateLimit": "Доверенный автоматический источник не настроен. Импортируйте только независимо проверенный JSON из доверенных источников; проверка схемы не подтверждает подлинность. Без сетевых запросов.",
        "policyJson": "Проверенный JSON политики (схема v1)",
        "reviewPolicy": "Проверить и сохранить политику",
        "policyInvalid": "Недействительная или повторная политика; прежние данные сохранены.",
        "policyLimit": "Достигнут предел размера или истории; прежние данные сохранены.",
        "policyFutureReview": "Дата проверки в будущем; отклонено.",
        "policyDowngrade": "Более ранняя дата действия или проверки; отклонено.",
        "policyManualRequired": "Сначала выберите ручной режим.",
        "policySaved": "Проверенная политика сохранена; будущие версии вступают в силу только в установленный момент.",
        "policyMemory": "Изменение только для текущей активации; локальное хранилище недоступно.",
        "policyResetDone": "Встроенная политика восстановлена; импортированная история очищена.",
        "resetPolicies": "Восстановить встроенную политику",
        "confirmPolicyReset": "Подтвердить: удалить импортированные политики",
        "cancel": "Отмена",
        "stagedPolicy": "Следующая подготовленная политика",
        "policy-staged": "Подготовлена будущая политика; текущая справочная информация не прогнозируется после её вступления в силу.",
        "verificationAge": "Давность проверки",
        "days": "дн.",
        "policyCurrent": "В пределах интервала проверки",
        "notifications": "Напоминания справочного графика",
        "notificationLimit": "Добровольные уведомления браузера только при работающем приложении. Нужны разрешение и поддержка платформы; тихие часы по отображаемому поясу. Без потока пропущенных уведомлений после сна. Устранение дублей между окнами через Web Locks и локальное хранилище при поддержке, иначе по возможности.",
        "permission": "Разрешение браузера",
        "permission-default": "Не запрошено",
        "permission-granted": "Разрешено",
        "permission-denied": "Отклонено",
        "permission-unsupported": "Недоступно",
        "requestPermission": "Запросить разрешение браузера",
        "enableReminders": "Включить напоминания",
        "notifyStart": "Начало вне пика",
        "notifyEnd": "Конец вне пика",
        "notifyLead": "Предупреждение (оба перехода)",
        "quietHours": "Тихие часы",
        "leadMinutes": "Предупреждение (мин)",
        "quietFrom": "Тишина с",
        "quietTo": "Тишина до",
        "reminderStart": "Начинается справочное время вне пика",
        "reminderEnd": "Заканчивается справочное время вне пика",
        "reminderLead": "Приближается смена справочного тарифа",
        "resetSettings": "Сбросить настройки и шаблоны",
        "confirmReset": "Подтвердить сброс настроек и шаблонов",
        "overview": "Обзор",
        "rates": "Тарифы",
        "forecastNav": "Прогноз",
        "calculatorNav": "Калькулятор",
        "plannerNav": "Планировщик",
        "preferencesNav": "Настройки",
        "enterprise": "Деловая (красный / синий)",
        "schedulePatterns": "Использовать узоры графика",
        "patternsHelp": "Пик: вертикальные полосы; вне пика: сплошной цвет; неопределённость: диагонали. Принудительные системные цвета всегда используют узоры.",
        "language": "Язык",
        "hostLanguage": "Язык приложения",
        "lowerRates": "вне пика = тарифы за токены ниже на {percent}%",
        "noUniformDiscount": "Снижение вне пика различается или не проверено",
        "todayRelative": "сегодня",
        "tomorrowRelative": "завтра",
        "transitionAt": "в",
        "transitionOn": "в",
        "workloadFromCalculator": "Нагрузка из калькулятора",
        "invalidSharedWorkload": "Недействительная нагрузка калькулятора; оценки недоступны.",
        "backToCalculator": "Изменить нагрузку в калькуляторе",
        "sectionNav": "Разделы PeakTempo",
        "description": "Справочные цены DeepSeek, оценка затрат и планирование вне часов пик. Локально и офлайн; тарификация активного маршрута не проверена."
    },
    "ja": {
        "reference": "公式参考料金のみ",
        "peak": "ピーク",
        "offPeak": "オフピーク",
        "unknown": "不明",
        "unverified": "ポリシー・カレンダーが不確実",
        "billing": "利用中のプロバイダーの課金は未確認",
        "to": "次回",
        "noTransition": "14日以内に切り替えが見つかりません",
        "source": "出典",
        "verified": "確認日",
        "policy-not-effective": "この日に適用されるポリシーはありません",
        "calendar-out-of-coverage": "確認済みカレンダーの範囲外",
        "policy-stale": "参考料金の再確認が必要",
        "policy-not-yet-verified": "この日の料金は未確認",
        "holiday-interpretation-unconfirmed": "祝日の課金解釈は暫定的です",
        "provisionalTransition": "推定切り替え",
        "close": "閉じる",
        "dashboard": "料金概要",
        "clocks": "時計",
        "local": "現地",
        "utc": "UTC",
        "beijing": "北京",
        "custom": "カスタム",
        "timezone": "表示タイムゾーン",
        "zoneName": "IANAタイムゾーン（例：Europe/Paris）",
        "invalidZone": "有効なIANAタイムゾーンを入力",
        "apply": "適用",
        "hourFormat": "時刻形式",
        "hour24": "24時間",
        "hour12": "12時間",
        "appearance": "外観",
        "host": "自動",
        "light": "ライト",
        "dark": "ダーク",
        "preferences": "設定",
        "localStorage": "設定とプリセットは利用可能な場合、ブラウザー内に保存されます。",
        "today": "日別料金タイムライン",
        "forecast": "7日間予測",
        "offHours": "確認済みオフピーク時間",
        "now": "現在",
        "inspect": "時間帯を確認",
        "uncertain": "不確実",
        "scheduleReference": "参考スケジュールであり、利用中の経路の課金ではありません。不確実な時間帯は中立色です。",
        "currentRates": "現在の参考料金",
        "rateTable": "ピーク・オフピーク料金",
        "model": "モデル",
        "cacheHit": "入力キャッシュヒット",
        "cacheMiss": "入力キャッシュミス",
        "output": "出力",
        "usdUnit": "USD / 100万トークン",
        "noCurrentRates": "このポリシー・カレンダーでは現在の料金を確認できません。",
        "coverage": "カレンダー対象期間",
        "calendarSource": "祝日通知",
        "provisionalCalendar": "祝日の課金日解釈は引き続き暫定的です。",
        "policyVersion": "ポリシーバージョン",
        "activeModel": "現在のモデル・プロバイダー：未確認",
        "flash": "Flash",
        "pro": "Pro",
        "calculator": "費用計算機",
        "inputTokens": "入力トークン",
        "outputTokens": "出力トークン",
        "cacheRatio": "入力キャッシュヒット率 (%)",
        "invalidWorkload": "トークン数は0〜1兆の整数、キャッシュ率は0〜100（小数点以下2桁まで）で入力してください。",
        "estimate": "見積もりのみで請求書ではありません。同じ使用量を単一料金期間で仮定します。期間をまたぐ課金は未確認です。",
        "peakCost": "ピーク見積もり",
        "offCost": "オフピーク見積もり",
        "savings": "ピークとオフピークの差",
        "runNow": "今すぐ実行（参考）",
        "wait": "オフピークまで待つ（参考）",
        "alreadyOff": "参考スケジュールでは既にオフピークです。待っても料金はさらに下がりません。",
        "noComparison": "ポリシー・カレンダーが不確実なため今すぐ実行との比較はできません。",
        "preset": "プリセット",
        "load": "読み込む",
        "savePreset": "現在の使用量をプリセットに保存",
        "presetName": "プリセット名",
        "preset1": "短いタスク",
        "preset2": "標準作業量",
        "preset3": "大きな作業量",
        "currentPeriodEstimate": "現在の時間帯の見積もり",
        "singlePeriodWait": "オフピーク料金見積もり",
        "planner": "スマートタスクプランナー",
        "plannerIntro": "計算機の使用量を利用し、最大7日間の確認済み連続オフピーク時間を検索します。計画のみでタスクは実行しません。",
        "duration": "タスク時間（分）",
        "margin": "安全余裕（分）",
        "earliest": "最早開始（UTC、空欄＝現在）",
        "deadline": "期限（UTC、任意）",
        "invalidPlan": "有効なUTC日時、1〜10080分の所要時間、0〜10080分の余裕を入力してください。",
        "recommended": "次の適切な参考時間帯",
        "start": "開始",
        "finish": "終了",
        "reservedUntil": "確保終了（余裕込み）",
        "waitTime": "待ち時間",
        "hours": "時間",
        "minutes": "分",
        "noFit": "条件内に適切な確認済み時間帯がありません",
        "longest": "最長の確認済み利用可能時間",
        "noAlternative": "確認済みの時間帯がありません。",
        "adjustPlan": "タスクや余裕を短くするか期限を遅らせてください。未確認の対象期間を仮定しないでください。",
        "unavailable": "利用不可",
        "planCostLimit": "同じモデル・トークンの前提です。料金・ポリシーの境界をまたぐ場合、期限や最早開始条件を満たさない場合、確実性が不足する場合、即時実行費用は表示しません。",
        "providerAdvice": "確認済みヘッダー契約では現在のプロバイダー・エンドポイント・モデルは公開されません。公式料金は参考のみで、第三者・カスタム・プロキシ経路は異なる場合があります。",
        "approaching": "参考料金の切り替えが近づいています",
        "weekendAdvice": "UTCの週末：計画前に表示スケジュールとポリシーの確実性を確認してください。",
        "holidayAdvice": "中国の祝日：ポリシーの祝日解釈と確実性を確認してください。",
        "plannerDefaults": "プランナーの初期値と鮮度",
        "staleDays": "再確認しきい値（日）",
        "staleLimit": "短いしきい値で早期に古いデータと判定できますが、ポリシーの確認済み間隔は延長できません。初期値はプランナーを開き直すと適用されます。",
        "policyUpdates": "料金ポリシーの更新",
        "updateMode": "更新モード",
        "offline": "オフライン（同梱・最終有効版）",
        "manual": "手動確認済みJSON",
        "automatic": "自動（利用不可）",
        "updateLimit": "信頼できる自動配信元は未設定です。信頼できる情報源から独立に確認したJSONのみを取り込んでください。スキーマ検証は真正性の確認ではありません。ネットワーク要求なし。",
        "policyJson": "確認済みポリシーJSON（スキーマv1）",
        "reviewPolicy": "ポリシーを検証して保存",
        "policyInvalid": "無効または重複したポリシーです。以前のデータを保持します。",
        "policyLimit": "サイズまたは履歴の上限に達しました。以前のデータを保持します。",
        "policyFutureReview": "確認日が未来のため拒否しました。",
        "policyDowngrade": "発効日または確認日が古いため拒否しました。",
        "policyManualRequired": "先に手動更新モードを選択してください。",
        "policySaved": "検証済みポリシーを保存しました。将来の版は発効時点でのみ有効になります。",
        "policyMemory": "この有効化中のみ変更を適用しました。ローカル保存は利用できません。",
        "policyResetDone": "同梱ポリシーに戻し、取り込み履歴を消去しました。",
        "resetPolicies": "同梱ポリシーを復元",
        "confirmPolicyReset": "確認：取り込んだポリシーを破棄",
        "cancel": "キャンセル",
        "stagedPolicy": "次の適用予定ポリシー",
        "policy-staged": "将来のポリシーが準備されています。現在の参考情報は発効後まで予測しません。",
        "verificationAge": "確認からの経過",
        "days": "日",
        "policyCurrent": "再確認間隔内",
        "notifications": "参考スケジュールの通知",
        "notificationLimit": "アプリ実行中のみの任意のブラウザー通知です。権限とプラットフォーム対応が必要です。通知抑制時間は表示タイムゾーンに従います。スリープ後に一括通知しません。ウィンドウ間の重複排除は対応時にWeb Locksとローカル保存を使い、非対応時はベストエフォートです。",
        "permission": "ブラウザー権限",
        "permission-default": "未要求",
        "permission-granted": "許可済み",
        "permission-denied": "拒否済み",
        "permission-unsupported": "利用不可",
        "requestPermission": "ブラウザー権限を要求",
        "enableReminders": "通知を有効にする",
        "notifyStart": "オフピーク開始",
        "notifyEnd": "オフピーク終了",
        "notifyLead": "事前通知（両方の切り替え）",
        "quietHours": "通知抑制時間",
        "leadMinutes": "事前通知（分）",
        "quietFrom": "抑制開始",
        "quietTo": "抑制終了",
        "reminderStart": "参考オフピーク開始",
        "reminderEnd": "参考オフピーク終了",
        "reminderLead": "参考料金の変更が近づいています",
        "resetSettings": "設定とプリセットをリセット",
        "confirmReset": "設定とプリセットのリセットを確認",
        "overview": "概要",
        "rates": "料金",
        "forecastNav": "予測",
        "calculatorNav": "計算機",
        "plannerNav": "プランナー",
        "preferencesNav": "設定",
        "enterprise": "エンタープライズ（赤 / 青）",
        "schedulePatterns": "時間帯の模様を使用",
        "patternsHelp": "ピークは縦縞、オフピークは単色、不確実は斜線です。システム強制色では常に模様を使います。",
        "language": "言語",
        "hostLanguage": "ホストの言語に従う",
        "lowerRates": "オフピーク = トークン単価が{percent}%低い",
        "noUniformDiscount": "オフピークの値下げ幅は異なるか未確認です",
        "todayRelative": "今日",
        "tomorrowRelative": "明日",
        "transitionAt": "に",
        "transitionOn": "に",
        "workloadFromCalculator": "計算機の使用量",
        "invalidSharedWorkload": "計算機の使用量が無効です。費用見積もりは利用できません。",
        "backToCalculator": "計算機で使用量を編集",
        "sectionNav": "PeakTempoのセクション",
        "description": "DeepSeekの参考料金、費用見積もり、オフピーク計画。ローカル優先・オフライン。利用中の経路の課金は未確認です。"
    },
    "ko": {
        "reference": "공식 참고 요금만",
        "peak": "피크",
        "offPeak": "오프피크",
        "unknown": "알 수 없음",
        "unverified": "정책/달력 불확실",
        "billing": "현재 공급자 과금 미확인",
        "to": "다음",
        "noTransition": "14일 이내 전환 없음",
        "source": "출처",
        "verified": "검증일",
        "policy-not-effective": "이 날짜에 적용되는 정책 없음",
        "calendar-out-of-coverage": "검증된 달력 범위 밖",
        "policy-stale": "참고 요금 재검토 필요",
        "policy-not-yet-verified": "이 날짜 요금 미검증",
        "holiday-interpretation-unconfirmed": "공휴일 과금 해석은 잠정적임",
        "provisionalTransition": "예상 전환",
        "close": "닫기",
        "dashboard": "요금 개요",
        "clocks": "시계",
        "local": "현지",
        "utc": "UTC",
        "beijing": "베이징",
        "custom": "사용자 지정",
        "timezone": "표시 시간대",
        "zoneName": "IANA 시간대(예: Europe/Paris)",
        "invalidZone": "유효한 IANA 시간대를 입력하세요",
        "apply": "적용",
        "hourFormat": "시간 형식",
        "hour24": "24시간",
        "hour12": "12시간",
        "appearance": "모양",
        "host": "자동",
        "light": "밝게",
        "dark": "어둡게",
        "preferences": "환경설정",
        "localStorage": "가능한 경우 환경설정과 프리셋을 브라우저에 로컬 저장합니다.",
        "today": "일일 요금 타임라인",
        "forecast": "7일 예측",
        "offHours": "검증된 오프피크 시간",
        "now": "현재",
        "inspect": "구간 확인",
        "uncertain": "불확실",
        "scheduleReference": "참고 일정이며 현재 경로의 과금이 아닙니다. 불확실한 구간은 중립 표시합니다.",
        "currentRates": "현재 참고 요금",
        "rateTable": "피크 및 오프피크 요금",
        "model": "모델",
        "cacheHit": "입력 캐시 적중",
        "cacheMiss": "입력 캐시 미스",
        "output": "출력",
        "usdUnit": "USD / 100만 토큰",
        "noCurrentRates": "이 정책/달력으로 현재 요금을 확인할 수 없습니다.",
        "coverage": "달력 적용 범위",
        "calendarSource": "공휴일 공지",
        "provisionalCalendar": "공휴일 과금 날짜 해석은 여전히 잠정적입니다.",
        "policyVersion": "정책 버전",
        "activeModel": "현재 모델/공급자: 미확인",
        "flash": "Flash",
        "pro": "Pro",
        "calculator": "비용 계산기",
        "inputTokens": "입력 토큰",
        "outputTokens": "출력 토큰",
        "cacheRatio": "입력 캐시 적중률 (%)",
        "invalidWorkload": "토큰 수는 0~1조의 정수, 캐시 비율은 0~100(소수점 둘째 자리까지)으로 입력하세요.",
        "estimate": "예상 비용이며 청구서가 아닙니다. 동일 사용량과 단일 요금 구간을 가정합니다. 구간 전환 과금은 미확인입니다.",
        "peakCost": "피크 예상 비용",
        "offCost": "오프피크 예상 비용",
        "savings": "피크 비용 − 오프피크 비용",
        "runNow": "지금 실행(참고)",
        "wait": "오프피크까지 대기(참고)",
        "alreadyOff": "참고 일정상 이미 오프피크이며 대기해도 추가 인하되지 않습니다.",
        "noComparison": "정책/달력이 불확실해 즉시 실행 비교 불가.",
        "preset": "프리셋",
        "load": "불러오기",
        "savePreset": "현재 작업량을 프리셋에 저장",
        "presetName": "프리셋 이름",
        "preset1": "빠른 작업",
        "preset2": "표준 작업량",
        "preset3": "대규모 작업량",
        "currentPeriodEstimate": "현재 구간 예상 비용",
        "singlePeriodWait": "오프피크 요금 예상 비용",
        "planner": "스마트 작업 계획기",
        "plannerIntro": "계산기 작업량을 사용해 최대 7일간 검증된 연속 오프피크 시간을 찾습니다. 계획만 제공하며 작업은 실행하지 않습니다.",
        "duration": "작업 시간(분)",
        "margin": "안전 여유(분)",
        "earliest": "가장 빠른 시작(UTC, 빈칸 = 지금)",
        "deadline": "마감(UTC, 선택)",
        "invalidPlan": "유효한 UTC 날짜, 1~10080분의 작업 시간 및 0~10080분의 여유를 입력하세요.",
        "recommended": "다음 적합한 참고 시간대",
        "start": "시작",
        "finish": "종료",
        "reservedUntil": "예약 종료(여유 포함)",
        "waitTime": "대기",
        "hours": "시간",
        "minutes": "분",
        "noFit": "범위 내 적합한 검증 시간대 없음",
        "longest": "가장 긴 검증된 가용 구간",
        "noAlternative": "검증된 가용 구간이 없습니다.",
        "adjustPlan": "작업 시간이나 여유를 줄이거나 마감을 늦추세요. 검증되지 않은 범위를 가정하지 마세요.",
        "unavailable": "사용 불가",
        "planCostLimit": "같은 모델과 토큰 가정을 사용합니다. 요금/정책 경계를 넘거나 마감/최소 시작 조건을 어기거나 불확실하면 즉시 실행 비용을 표시하지 않습니다.",
        "providerAdvice": "검증된 헤더 계약은 현재 공급자/엔드포인트/모델을 제공하지 않습니다. 공식 요금은 참고용이며 타사, 사용자 지정 및 프록시 경로는 다를 수 있습니다.",
        "approaching": "참고 요금 전환 예정",
        "weekendAdvice": "UTC 주말: 계획 전 표시 일정 및 정책 신뢰도를 확인하세요.",
        "holidayAdvice": "중국 공휴일: 정책의 공휴일 해석 및 신뢰도를 확인하세요.",
        "plannerDefaults": "계획기 기본값 및 최신성",
        "staleDays": "검토 기준(일)",
        "staleLimit": "더 짧은 기준은 데이터를 일찍 만료 처리할 수 있지만 정책의 검토 간격을 연장할 수 없습니다. 기본값은 계획기를 다시 열 때 적용됩니다.",
        "policyUpdates": "요금 정책 업데이트",
        "updateMode": "업데이트 모드",
        "offline": "오프라인(내장/마지막 유효 버전)",
        "manual": "수동 검토 JSON",
        "automatic": "자동(사용 불가)",
        "updateLimit": "신뢰할 자동 피드가 구성되지 않았습니다. 신뢰할 출처에서 독립 검토한 JSON만 가져오세요. 스키마 검증은 진위 확인이 아닙니다. 네트워크 요청 없음.",
        "policyJson": "검토된 정책 JSON(스키마 v1)",
        "reviewPolicy": "정책 검증 및 저장",
        "policyInvalid": "잘못되거나 중복된 정책이며 이전 데이터를 유지합니다.",
        "policyLimit": "크기 또는 기록 한도에 도달해 이전 데이터를 유지합니다.",
        "policyFutureReview": "검증일이 미래여서 거부했습니다.",
        "policyDowngrade": "효력일 또는 검증일이 더 오래되어 거부했습니다.",
        "policyManualRequired": "먼저 수동 업데이트 모드를 선택하세요.",
        "policySaved": "검증된 정책을 저장했습니다. 미래 버전은 효력 발생 시에만 활성화됩니다.",
        "policyMemory": "현재 활성화 동안만 변경을 적용합니다. 로컬 저장소 사용 불가.",
        "policyResetDone": "내장 정책을 복원하고 가져온 기록을 지웠습니다.",
        "resetPolicies": "내장 정책 복원",
        "confirmPolicyReset": "확인: 가져온 정책 삭제",
        "cancel": "취소",
        "stagedPolicy": "다음 대기 정책",
        "policy-staged": "미래 정책이 대기 중이며 현재 참고 정보는 활성화 이후까지 예측하지 않습니다.",
        "verificationAge": "검증 경과",
        "days": "일",
        "policyCurrent": "검토 기간 이내",
        "notifications": "참고 일정 알림",
        "notificationLimit": "앱 실행 중에만 선택적 브라우저 알림을 제공합니다. 권한과 플랫폼 지원이 필요하며 방해 금지 시간은 표시 시간대를 사용합니다. 절전 후 몰아서 알리지 않습니다. 창 간 중복 방지는 지원 시 Web Locks와 로컬 저장소를 사용하며 아니면 최선의 노력으로 처리합니다.",
        "permission": "브라우저 권한",
        "permission-default": "요청 안 함",
        "permission-granted": "허용됨",
        "permission-denied": "거부됨",
        "permission-unsupported": "사용 불가",
        "requestPermission": "브라우저 권한 요청",
        "enableReminders": "알림 활성화",
        "notifyStart": "오프피크 시작",
        "notifyEnd": "오프피크 종료",
        "notifyLead": "사전 알림(양쪽 전환)",
        "quietHours": "방해 금지 시간",
        "leadMinutes": "사전 알림(분)",
        "quietFrom": "방해 금지 시작",
        "quietTo": "방해 금지 종료",
        "reminderStart": "참고 오프피크 시작",
        "reminderEnd": "참고 오프피크 종료",
        "reminderLead": "참고 요금 변경 임박",
        "resetSettings": "환경설정 및 프리셋 초기화",
        "confirmReset": "환경설정 및 프리셋 초기화 확인",
        "overview": "개요",
        "rates": "요금",
        "forecastNav": "예측",
        "calculatorNav": "계산기",
        "plannerNav": "계획기",
        "preferencesNav": "설정",
        "enterprise": "엔터프라이즈(빨강 / 파랑)",
        "schedulePatterns": "일정 패턴 사용",
        "patternsHelp": "피크: 세로 줄무늬, 오프피크: 단색, 불확실: 사선. 시스템 강제 색상은 항상 패턴을 사용합니다.",
        "language": "언어",
        "hostLanguage": "호스트 언어 따르기",
        "lowerRates": "오프피크 = 토큰 요금 {percent}% 인하",
        "noUniformDiscount": "오프피크 인하율이 다르거나 미확인",
        "todayRelative": "오늘",
        "tomorrowRelative": "내일",
        "transitionAt": "에",
        "transitionOn": "에",
        "workloadFromCalculator": "계산기 작업량",
        "invalidSharedWorkload": "계산기 작업량이 유효하지 않아 비용 추정 불가.",
        "backToCalculator": "계산기에서 작업량 편집",
        "sectionNav": "PeakTempo 섹션",
        "description": "DeepSeek 참고 요금, 비용 추정 및 비혼잡 시간 계획. 로컬 우선·오프라인 방식이며 현재 경로의 과금은 미확인입니다."
    },
    "id": {
        "reference": "Hanya referensi resmi",
        "peak": "Puncak",
        "offPeak": "Luar puncak",
        "unknown": "Tidak diketahui",
        "unverified": "Kebijakan/kalender tidak pasti",
        "billing": "Penagihan penyedia aktif belum terverifikasi",
        "to": "Berikutnya",
        "noTransition": "Tidak ada peralihan dalam 14 hari",
        "source": "Sumber",
        "verified": "Diverifikasi",
        "policy-not-effective": "Tidak ada kebijakan yang berlaku pada tanggal ini",
        "calendar-out-of-coverage": "Tanggal di luar cakupan kalender terverifikasi",
        "policy-stale": "Referensi harga perlu ditinjau",
        "policy-not-yet-verified": "Harga belum terverifikasi untuk tanggal ini",
        "holiday-interpretation-unconfirmed": "Penafsiran penagihan hari libur masih sementara",
        "provisionalTransition": "Perkiraan peralihan",
        "close": "Tutup",
        "dashboard": "Ikhtisar harga",
        "clocks": "Jam",
        "local": "Lokal",
        "utc": "UTC",
        "beijing": "Beijing",
        "custom": "Kustom",
        "timezone": "Zona waktu tampilan",
        "zoneName": "Zona waktu IANA (mis. Europe/Paris)",
        "invalidZone": "Masukkan zona waktu IANA yang valid",
        "apply": "Terapkan",
        "hourFormat": "Format waktu",
        "hour24": "24 jam",
        "hour12": "12 jam",
        "appearance": "Tampilan",
        "host": "Otomatis",
        "light": "Terang",
        "dark": "Gelap",
        "preferences": "Preferensi",
        "localStorage": "Preferensi dan preset disimpan secara lokal jika browser mendukungnya.",
        "today": "Linimasa harga harian",
        "forecast": "Prakiraan tujuh hari",
        "offHours": "jam luar puncak terverifikasi",
        "now": "Sekarang",
        "inspect": "Periksa interval",
        "uncertain": "Tidak pasti",
        "scheduleReference": "Jadwal referensi, bukan penagihan rute aktif. Interval tidak pasti berwarna netral.",
        "currentRates": "Tarif referensi saat ini",
        "rateTable": "Tarif puncak dan luar puncak",
        "model": "Model",
        "cacheHit": "Input cache hit",
        "cacheMiss": "Input cache miss",
        "output": "Output",
        "usdUnit": "USD / juta token",
        "noCurrentRates": "Tarif saat ini tidak dapat dikonfirmasi dari kebijakan/kalender ini.",
        "coverage": "Cakupan kalender",
        "calendarSource": "Pemberitahuan hari libur",
        "provisionalCalendar": "Penafsiran tanggal penagihan hari libur masih sementara.",
        "policyVersion": "Versi kebijakan",
        "activeModel": "Model/penyedia aktif: belum terverifikasi",
        "flash": "Flash",
        "pro": "Pro",
        "calculator": "Kalkulator biaya",
        "inputTokens": "Token input",
        "outputTokens": "Token output",
        "cacheRatio": "Rasio cache hit input (%)",
        "invalidWorkload": "Masukkan jumlah token bulat 0 hingga 10¹² dan persentase cache 0 hingga 100 (maks. dua desimal).",
        "estimate": "Hanya estimasi, bukan tagihan. Mengasumsikan penggunaan sama dalam satu periode tarif. Penagihan lintas peralihan belum terverifikasi.",
        "peakCost": "Estimasi puncak",
        "offCost": "Estimasi luar puncak",
        "savings": "Puncak dikurangi luar puncak",
        "runNow": "Jalankan sekarang (referensi)",
        "wait": "Tunggu luar puncak (referensi)",
        "alreadyOff": "Jadwal referensi sudah luar puncak; menunggu tidak menurunkan tarif lagi.",
        "noComparison": "Perbandingan sekarang tidak tersedia: kebijakan/kalender tidak pasti.",
        "preset": "Preset",
        "load": "Muat",
        "savePreset": "Simpan beban saat ini ke preset",
        "presetName": "Nama preset",
        "preset1": "Tugas cepat",
        "preset2": "Beban standar",
        "preset3": "Beban besar",
        "currentPeriodEstimate": "Estimasi periode saat ini",
        "singlePeriodWait": "Estimasi tarif luar puncak",
        "planner": "Perencana tugas pintar",
        "plannerIntro": "Menggunakan beban kalkulator. Mencari hingga tujuh hari waktu luar puncak terverifikasi tanpa jeda; hanya perencanaan, tanpa eksekusi tugas.",
        "duration": "Durasi tugas (mnt)",
        "margin": "Margin pengaman (mnt)",
        "earliest": "Mulai paling awal (UTC; kosong = sekarang)",
        "deadline": "Tenggat (UTC; opsional)",
        "invalidPlan": "Masukkan tanggal UTC valid, durasi 1–10080 menit dan margin 0–10080 menit.",
        "recommended": "Jendela referensi sesuai berikutnya",
        "start": "Mulai",
        "finish": "Selesai",
        "reservedUntil": "Dicadangkan hingga (termasuk margin)",
        "waitTime": "Tunggu",
        "hours": "jam",
        "minutes": "mnt",
        "noFit": "Tidak ada jendela terverifikasi yang sesuai dalam batas",
        "longest": "Interval terverifikasi tersedia terpanjang",
        "noAlternative": "Tidak ada interval terverifikasi tersedia.",
        "adjustPlan": "Coba tugas lebih singkat, margin lebih kecil atau tenggat lebih lambat; jangan mengasumsikan cakupan belum terverifikasi.",
        "unavailable": "Tidak tersedia",
        "planCostLimit": "Asumsi model dan token sama. Biaya sekarang tidak ditampilkan jika tugas melintasi batas tarif/kebijakan, melanggar tenggat atau waktu mulai, atau kepastian kurang.",
        "providerAdvice": "Kontrak header terverifikasi tidak menyediakan penyedia/endpoint/model saat ini. Tarif resmi hanya referensi; rute pihak ketiga, kustom dan proksi dapat berbeda.",
        "approaching": "Peralihan tarif referensi mendatang",
        "weekendAdvice": "Akhir pekan UTC: periksa jadwal dan kepastian kebijakan sebelum merencanakan.",
        "holidayAdvice": "Hari libur Tiongkok: periksa penafsiran libur dan kepastian kebijakan.",
        "plannerDefaults": "Default perencana dan kebaruan",
        "staleDays": "Ambang tinjau (hari)",
        "staleLimit": "Ambang lebih pendek dapat menandai data usang lebih awal, tetapi tidak memperpanjang interval tinjau kebijakan. Default berlaku saat perencana dibuka kembali.",
        "policyUpdates": "Pembaruan kebijakan harga",
        "updateMode": "Mode pembaruan",
        "offline": "Offline (bawaan / terakhir valid)",
        "manual": "JSON ditinjau manual",
        "automatic": "Otomatis (tidak tersedia)",
        "updateLimit": "Tidak ada umpan otomatis tepercaya. Impor hanya JSON yang ditinjau independen dari sumber tepercaya; validasi skema bukan verifikasi keaslian. Tanpa permintaan jaringan.",
        "policyJson": "JSON kebijakan ditinjau (skema v1)",
        "reviewPolicy": "Validasi dan simpan kebijakan",
        "policyInvalid": "Kebijakan tidak valid atau duplikat; data lama dipertahankan.",
        "policyLimit": "Batas ukuran atau riwayat tercapai; data lama dipertahankan.",
        "policyFutureReview": "Tanggal verifikasi di masa depan; ditolak.",
        "policyDowngrade": "Tanggal berlaku atau verifikasi lebih lama; ditolak.",
        "policyManualRequired": "Pilih mode manual terlebih dahulu.",
        "policySaved": "Kebijakan tervalidasi disimpan; versi mendatang aktif hanya saat mulai berlaku.",
        "policyMemory": "Perubahan berlaku hanya pada aktivasi ini; penyimpanan lokal tidak tersedia.",
        "policyResetDone": "Kebijakan bawaan dipulihkan; riwayat impor dihapus.",
        "resetPolicies": "Pulihkan kebijakan bawaan",
        "confirmPolicyReset": "Konfirmasi: buang kebijakan impor",
        "cancel": "Batal",
        "stagedPolicy": "Kebijakan terjadwal berikutnya",
        "policy-staged": "Kebijakan mendatang disiapkan; referensi saat ini tidak diproyeksikan melewati aktivasi.",
        "verificationAge": "Usia verifikasi",
        "days": "hari",
        "policyCurrent": "Dalam interval tinjau",
        "notifications": "Pengingat jadwal referensi",
        "notificationLimit": "Notifikasi browser opsional hanya saat aplikasi berjalan. Memerlukan izin dan dukungan platform; jam tenang menggunakan zona tampilan. Tidak membanjiri notifikasi setelah tidur. Deduplikasi antarjendela memakai Web Locks dan penyimpanan lokal jika didukung; jika tidak, upaya terbaik.",
        "permission": "Izin browser",
        "permission-default": "Belum diminta",
        "permission-granted": "Diizinkan",
        "permission-denied": "Ditolak",
        "permission-unsupported": "Tidak tersedia",
        "requestPermission": "Minta izin browser",
        "enableReminders": "Aktifkan pengingat",
        "notifyStart": "Luar puncak mulai",
        "notifyEnd": "Luar puncak berakhir",
        "notifyLead": "Peringatan awal (kedua peralihan)",
        "quietHours": "Jam tenang",
        "leadMinutes": "Peringatan awal (mnt)",
        "quietFrom": "Tenang mulai",
        "quietTo": "Tenang hingga",
        "reminderStart": "Referensi luar puncak mulai",
        "reminderEnd": "Referensi luar puncak berakhir",
        "reminderLead": "Perubahan tarif referensi mendekat",
        "resetSettings": "Reset preferensi dan preset",
        "confirmReset": "Konfirmasi reset preferensi dan preset",
        "overview": "Ikhtisar",
        "rates": "Tarif",
        "forecastNav": "Prakiraan",
        "calculatorNav": "Kalkulator",
        "plannerNav": "Perencana",
        "preferencesNav": "Pengaturan",
        "enterprise": "Enterprise (merah / biru)",
        "schedulePatterns": "Gunakan pola jadwal",
        "patternsHelp": "Puncak: garis vertikal; luar puncak: solid; tidak pasti: diagonal. Warna paksa sistem selalu memakai pola.",
        "language": "Bahasa",
        "hostLanguage": "Ikuti bahasa aplikasi",
        "lowerRates": "luar puncak = tarif token {percent}% lebih rendah",
        "noUniformDiscount": "Penurunan luar puncak bervariasi atau belum terverifikasi",
        "todayRelative": "hari ini",
        "tomorrowRelative": "besok",
        "transitionAt": "pukul",
        "transitionOn": "pada",
        "workloadFromCalculator": "Beban dari kalkulator",
        "invalidSharedWorkload": "Beban kalkulator tidak valid; estimasi biaya tidak tersedia.",
        "backToCalculator": "Edit beban di kalkulator",
        "sectionNav": "Bagian PeakTempo",
        "description": "Harga referensi DeepSeek, estimasi biaya, dan perencanaan di luar jam sibuk. Lokal dan offline; penagihan rute aktif belum terverifikasi."
    }
};

},
"host-contract.js":function(module,exports,require){
"use strict";
Object.defineProperty(exports, "__esModule", { value: true });

},
"locales.js":function(module,exports,require){
"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.dictionaries = exports.languageOptions = void 0;
exports.isLocale = isLocale;
exports.languageFor = languageFor;
exports.intlLocale = intlLocale;
exports.wordsFor = wordsFor;
const extra_locales_js_1 = require("./extra-locales.js");
const baseDictionaries = {
    en: {
        reference: 'Official reference only', peak: 'Peak', offPeak: 'Off-peak', unknown: 'Unknown',
        unverified: 'Uncertain policy/calendar', billing: 'Active provider billing is unverified',
        to: 'Next', noTransition: 'No transition found within 14 days', source: 'Source', verified: 'Verified',
        'policy-not-effective': 'No applicable policy for this date', 'calendar-out-of-coverage': 'Date outside verified calendar coverage',
        'policy-stale': 'Pricing reference needs review', 'policy-not-yet-verified': 'Pricing not verified for this date',
        'holiday-interpretation-unconfirmed': 'Holiday billing interpretation is provisional', provisionalTransition: 'Estimated transition',
    },
    zh: {
        reference: '仅供官方价格参考', peak: '高峰', offPeak: '非高峰', unknown: '未知',
        unverified: '政策或日历尚不确定', billing: '当前服务商的计费适用性未经核实',
        to: '下次切换', noTransition: '未来14天内未找到切换时间', source: '来源', verified: '核实日期',
        'policy-not-effective': '该日期无适用政策', 'calendar-out-of-coverage': '日期超出已核实日历范围',
        'policy-stale': '价格参考需要复核', 'policy-not-yet-verified': '该日期的价格尚未核实',
        'holiday-interpretation-unconfirmed': '节假日计费解释为暂定', provisionalTransition: '预计切换',
    },
};
const additions = {
    en: {
        close: 'Close', dashboard: 'Pricing overview', clocks: 'Clocks', local: 'Local', utc: 'UTC', beijing: 'Beijing', custom: 'Custom', timezone: 'Display timezone', zoneName: 'IANA timezone (e.g. Europe/Paris)', invalidZone: 'Enter a valid IANA timezone', apply: 'Apply', hourFormat: 'Clock format', hour24: '24-hour', hour12: '12-hour', appearance: 'Appearance', host: 'Automatic', light: 'Light', dark: 'Dark', preferences: 'Preferences', localStorage: 'Preferences and presets are stored locally in this browser when available.',
        today: 'Daily pricing timeline', forecast: 'Seven-day forecast', offHours: 'verified off-peak hours', now: 'Now', inspect: 'Inspect interval', uncertain: 'Uncertain', scheduleReference: 'Reference schedule, not active-route billing. Uncertain intervals are neutral.', currentRates: 'Reference rates now', rateTable: 'Peak and off-peak rates', model: 'Model', cacheHit: 'Input hit', cacheMiss: 'Input miss', output: 'Output', usdUnit: 'USD / 1M tokens', noCurrentRates: 'Current rates cannot be confirmed from this policy/calendar.', coverage: 'Calendar coverage', calendarSource: 'Holiday notice', provisionalCalendar: 'Holiday billing date interpretation remains provisional.', policyVersion: 'Policy version', activeModel: 'Active model / provider: unverified', flash: 'Flash', pro: 'Pro',
        calculator: 'Cost calculator', inputTokens: 'Input tokens', outputTokens: 'Output tokens', cacheRatio: 'Input cache hit (%)', invalidWorkload: 'Enter whole token counts from 0 to 1 trillion and a cache percentage from 0 to 100 (up to two decimals).', estimate: 'Estimate only; not an invoice. Assumes identical usage in one rate period. Cross-transition billing is unverified.', peakCost: 'Peak estimate', offCost: 'Off-peak estimate', savings: 'Peak minus off-peak', runNow: 'Run now (reference)', wait: 'Wait for off-peak (reference)', alreadyOff: 'Already off-peak in reference schedule; waiting offers no additional rate reduction.', noComparison: 'Run-now comparison unavailable: policy/calendar uncertain.', preset: 'Preset', load: 'Load', savePreset: 'Save current workload to preset', presetName: 'Preset name', preset1: 'Quick task', preset2: 'Standard workload', preset3: 'Large workload',
    },
    zh: {
        close: '关闭', dashboard: '价格概览', clocks: '时钟', local: '本地', utc: 'UTC', beijing: '北京时间', custom: '自定义', timezone: '显示时区', zoneName: 'IANA 时区（例如 Europe/Paris）', invalidZone: '请输入有效的 IANA 时区', apply: '应用', hourFormat: '时钟格式', hour24: '24 小时制', hour12: '12 小时制', appearance: '外观', host: '自动', light: '浅色', dark: '深色', preferences: '偏好设置', localStorage: '偏好和预设在浏览器支持时保存在本地。',
        today: '今日价格时间轴', forecast: '七天价格预测', offHours: '已核实的非高峰小时', now: '现在', inspect: '查看时间段', uncertain: '不确定', scheduleReference: '仅供价格时段参考，并非当前渠道计费。不确定时段以中性色显示。', currentRates: '当前参考费率', rateTable: '高峰与非高峰费率', model: '模型', cacheHit: '输入命中', cacheMiss: '输入未命中', output: '输出', usdUnit: '美元 / 百万令牌', noCurrentRates: '无法根据当前政策或日历确认费率。', coverage: '日历覆盖范围', calendarSource: '节假日通知', provisionalCalendar: '节假日计费日期的解释仍为暂定。', policyVersion: '政策版本', activeModel: '当前模型及服务商：未经核实', flash: 'Flash', pro: 'Pro',
        calculator: '费用计算器', inputTokens: '输入令牌数', outputTokens: '输出令牌数', cacheRatio: '输入缓存命中率 (%)', invalidWorkload: '请输入 0 至 1 万亿的整数令牌数，以及 0 至 100 的缓存命中率（最多两位小数）。', estimate: '仅为估算，并非账单。假设用量相同且处于单一费率时段。跨时段计费未经核实。', peakCost: '高峰估算', offCost: '非高峰估算', savings: '高峰减非高峰', runNow: '立即运行（参考）', wait: '等待非高峰（参考）', alreadyOff: '参考时段已为非高峰；等待不会进一步降低费率。', noComparison: '无法比较立即运行费用：政策或日历不确定。', preset: '预设', load: '载入', savePreset: '将当前用量保存到预设', presetName: '预设名称', preset1: '快速任务', preset2: '标准任务', preset3: '大型任务',
    }
};
Object.assign(baseDictionaries.en, additions.en);
Object.assign(baseDictionaries.zh, additions.zh);
Object.assign(baseDictionaries.en, {
    currentPeriodEstimate: 'Current-period estimate', singlePeriodWait: 'Off-peak rate estimate', planner: 'Smart task planner', plannerIntro: 'Uses the calculator workload. Searches up to seven days for verified uninterrupted off-peak time; planning only, no task execution.', duration: 'Task duration (min)', margin: 'Safety margin (min)', earliest: 'Earliest start (UTC; blank = now)', deadline: 'Deadline (UTC; optional)', invalidPlan: 'Enter valid UTC dates, a duration of 1–10080 minutes and a margin of 0–10080 minutes.', recommended: 'Next suitable reference window', start: 'Start', finish: 'Finish', reservedUntil: 'Reserved through (margin included)', waitTime: 'Wait', hours: 'h', minutes: 'min', noFit: 'No suitable verified window within the limits', longest: 'Longest available verified interval', noAlternative: 'No verified interval available.', adjustPlan: 'Try a shorter task, smaller margin or later deadline; never assume unverified coverage.', unavailable: 'Unavailable', planCostLimit: 'Same model and token assumptions. Run-now costs are withheld if the task crosses a rate/policy boundary, the deadline or earliest start prevents it, or confidence is uncertain.', providerAdvice: 'Current provider/endpoint/model is not exposed by the verified header contract. Official rates are reference only; third-party, custom and proxy routes may differ.', approaching: 'Upcoming reference rate transition', weekendAdvice: 'UTC weekend: check the displayed schedule and policy confidence before planning.', holidayAdvice: 'Chinese holiday date: check the policy’s holiday interpretation and confidence.',
    plannerDefaults: 'Planner defaults and freshness', staleDays: 'Review threshold (days)', staleLimit: 'A shorter review threshold can mark data stale earlier; it cannot extend the policy’s reviewed interval. Defaults apply when reopening the planner.', policyUpdates: 'Pricing policy updates', updateMode: 'Update mode', offline: 'Offline (bundled / last known good)', manual: 'Manual reviewed JSON', automatic: 'Automatic (unavailable)', updateLimit: 'No trusted automatic feed is configured. Only import independently reviewed JSON from trusted sources; schema validation is not authenticity verification. No network requests.', policyJson: 'Reviewed policy JSON (schema v1)', reviewPolicy: 'Validate and save policy', policyInvalid: 'Invalid or duplicate policy; previous data retained.', policyLimit: 'Policy size or history limit reached; previous data retained.', policyFutureReview: 'Verification date is in the future; rejected.', policyDowngrade: 'Older effective or verification date; rejected.', policyManualRequired: 'Select manual update mode first.', policySaved: 'Validated policy saved; future versions activate only at their effective instant.', policyMemory: 'Change applied for this activation only; local storage unavailable.', policyResetDone: 'Restored bundled policy; imported history cleared.', resetPolicies: 'Restore bundled policy', confirmPolicyReset: 'Confirm: discard imported policies', cancel: 'Cancel', stagedPolicy: 'Next staged policy', 'policy-staged': 'A future policy is staged; current reference is not projected beyond activation.', verificationAge: 'Verification age', days: 'days', policyCurrent: 'Within review interval',
    notifications: 'Reference schedule reminders', notificationLimit: 'Opt-in browser notifications only while the app is running. Permission and platform support required; quiet hours use the display timezone. No catch-up flood after sleep. Cross-window deduplication uses Web Locks and local storage when supported; otherwise best effort.', permission: 'Browser permission', 'permission-default': 'Not requested', 'permission-granted': 'Granted', 'permission-denied': 'Denied', 'permission-unsupported': 'Unavailable', requestPermission: 'Request browser permission', enableReminders: 'Enable reminders', notifyStart: 'Off-peak starts', notifyEnd: 'Off-peak ends', notifyLead: 'Advance warning (both transitions)', quietHours: 'Quiet hours', leadMinutes: 'Advance warning (min)', quietFrom: 'Quiet from', quietTo: 'Quiet until', reminderStart: 'Reference off-peak starts', reminderEnd: 'Reference off-peak ends', reminderLead: 'Reference rate change approaching', resetSettings: 'Reset preferences and presets', confirmReset: 'Confirm reset preferences and presets',
});
Object.assign(baseDictionaries.zh, {
    currentPeriodEstimate: '当前时段费用估算', singlePeriodWait: '非高峰费率估算', planner: '智能任务规划', plannerIntro: '使用计算器中的用量，在未来七天内寻找已核实的连续非高峰时段；仅提供规划，不执行任务。', duration: '任务时长（分钟）', margin: '安全余量（分钟）', earliest: '最早开始（UTC；留空为现在）', deadline: '截止时间（UTC；可选）', invalidPlan: '请输入有效的 UTC 日期、1–10080 分钟的时长及 0–10080 分钟的余量。', recommended: '下一个合适的参考时段', start: '开始', finish: '结束', reservedUntil: '预留至（含余量）', waitTime: '等待', hours: '小时', minutes: '分钟', noFit: '限制范围内没有合适的已核实时段', longest: '最长已核实可用时段', noAlternative: '没有已核实的时段。', adjustPlan: '可缩短任务或余量，或延后截止时间；不要假设未经核实的覆盖范围。', unavailable: '不可用', planCostLimit: '使用相同模型和令牌用量。若任务跨越费率或政策边界、违反时间限制或可信度不足，则不显示立即运行费用。', providerAdvice: '已核实的标题栏接口不提供当前服务商、端点或模型信息。官方费率仅供参考；第三方、自定义和代理渠道可能不同。', approaching: '即将发生的参考费率切换', weekendAdvice: 'UTC 周末：规划前请查看显示的时段及政策可信度。', holidayAdvice: '中国节假日：请查看政策的节假日解释及可信度。',
    plannerDefaults: '规划默认值及核实期限', staleDays: '复核期限（天）', staleLimit: '可缩短复核期限以提前标记过期，但不能延长政策自身的复核期限。重新打开规划器后应用默认值。', policyUpdates: '价格政策更新', updateMode: '更新模式', offline: '离线（内置或上次有效版本）', manual: '手动导入已审阅 JSON', automatic: '自动（不可用）', updateLimit: '尚未配置可信自动更新源。仅导入独立审阅过的可信 JSON；结构校验不等于真实性认证。不会发起网络请求。', policyJson: '已审阅政策 JSON（结构版本 1）', reviewPolicy: '校验并保存政策', policyInvalid: '政策无效或重复；保留原数据。', policyLimit: '政策大小或历史数量达到上限；保留原数据。', policyFutureReview: '核实日期在未来；已拒绝。', policyDowngrade: '生效或核实日期过旧；已拒绝。', policyManualRequired: '请先选择手动更新模式。', policySaved: '已保存有效政策；未来版本仅在生效时刻启用。', policyMemory: '仅在本次启用期间生效；本地存储不可用。', policyResetDone: '已恢复内置政策并清除导入历史。', resetPolicies: '恢复内置政策', confirmPolicyReset: '确认：丢弃导入政策', cancel: '取消', stagedPolicy: '下一个待生效政策', 'policy-staged': '已有待生效政策；当前参考不会预测至其生效之后。', verificationAge: '距上次核实', days: '天', policyCurrent: '在复核期限内',
    notifications: '参考时段提醒', notificationLimit: '仅在应用运行时提供自愿启用的浏览器通知，需要权限及平台支持。免打扰时段使用显示时区。休眠恢复后不会批量补发。跨窗口去重依赖 Web Locks 和本地存储，否则仅尽力去重。', permission: '浏览器权限', 'permission-default': '未请求', 'permission-granted': '已授权', 'permission-denied': '已拒绝', 'permission-unsupported': '不可用', requestPermission: '请求浏览器通知权限', enableReminders: '启用提醒', notifyStart: '非高峰开始', notifyEnd: '非高峰结束', notifyLead: '提前提醒（两种切换）', quietHours: '免打扰时段', leadMinutes: '提前提醒（分钟）', quietFrom: '免打扰开始', quietTo: '免打扰结束', reminderStart: '参考非高峰开始', reminderEnd: '参考非高峰结束', reminderLead: '参考费率即将切换', resetSettings: '重置偏好及预设', confirmReset: '确认重置偏好及预设',
});
Object.assign(baseDictionaries.en, { overview: 'Overview', rates: 'Rates', forecastNav: 'Forecast', calculatorNav: 'Calculator', plannerNav: 'Planner', preferencesNav: 'Settings', enterprise: 'Enterprise (red / blue)', schedulePatterns: 'Use schedule patterns', patternsHelp: 'Peak: vertical stripes; off-peak: solid brand blue; uncertain: diagonal stripes. System forced colors always use patterns.', language: 'Language', hostLanguage: 'Follow host language', lowerRates: 'off-peak = {percent}% lower token rates', noUniformDiscount: 'Off-peak reduction varies or is unverified', todayRelative: 'today', tomorrowRelative: 'tomorrow', transitionAt: 'at', transitionOn: 'on', workloadFromCalculator: 'Workload from Calculator', invalidSharedWorkload: 'Calculator workload is invalid; cost estimates unavailable.', backToCalculator: 'Edit workload in Calculator', sectionNav: 'PeakTempo sections' });
Object.assign(baseDictionaries.zh, { overview: '概览', rates: '费率', forecastNav: '预测', calculatorNav: '计算器', plannerNav: '规划', preferencesNav: '设置', enterprise: '专业配色（红 / 蓝）', schedulePatterns: '使用时段纹理', patternsHelp: '高峰：竖纹；非高峰：纯色品牌蓝；不确定：斜纹。系统强制颜色模式始终使用纹理。', language: '语言', hostLanguage: '跟随宿主语言', lowerRates: '非高峰 = 令牌费率降低 {percent}%', noUniformDiscount: '非高峰降幅不同或未经核实', todayRelative: '今天', tomorrowRelative: '明天', transitionAt: '于', transitionOn: '于', workloadFromCalculator: '来自计算器的用量', invalidSharedWorkload: '计算器用量无效；无法估算费用。', backToCalculator: '在计算器中编辑用量', sectionNav: 'PeakTempo 导航' });
Object.assign(baseDictionaries.en, { description: "DeepSeek reference pricing, cost estimates and off-peak planning. Local-first and offline; active-route billing unverified." });
Object.assign(baseDictionaries.zh, { description: "DeepSeek 参考价格、费用估算和非高峰规划。本地优先、离线运行；当前渠道计费未经核实。" });
exports.languageOptions = [['en', 'English'], ['zh', '简体中文'], ['es', 'Español'], ['de', 'Deutsch'], ['fr', 'Français'], ['ja', '日本語'], ['ko', '한국어'], ['pt', 'Português'], ['ru', 'Русский'], ['id', 'Bahasa Indonesia']];
exports.dictionaries = { ...baseDictionaries, ...extra_locales_js_1.extraDictionaries };
function isLocale(value) { return exports.languageOptions.some(([code]) => code === value); }
function languageFor(preference, active) {
    if (preference !== 'host')
        return preference;
    const code = active.toLowerCase().split(/[-_]/)[0];
    return isLocale(code) ? code : 'en';
}
function intlLocale(lang) { return lang === 'zh' ? 'zh-CN' : lang; }
function wordsFor(lang, key) { return exports.dictionaries[lang][key] ?? exports.dictionaries.en[key] ?? key; }

},
"notifications.js":function(module,exports,require){
"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.reminderKey = exports.reminderDefaults = void 0;
exports.reminders = reminders;
exports.quietAt = quietAt;
exports.createReminderScheduler = createReminderScheduler;
exports.claimReminder = claimReminder;
exports.notificationPermission = notificationPermission;
exports.requestReminderPermission = requestReminderPermission;
exports.browserReminderDelivery = browserReminderDelivery;
const engine_js_1 = require("./core/engine.js");
const time_js_1 = require("./core/time.js");
const planner_js_1 = require("./core/planner.js");
exports.reminderDefaults = { enabled: false, start: true, end: false, lead: false, leadMinutes: 10, quiet: false, quietFrom: '22:00', quietTo: '07:00' };
function reminders(policy, from, until, p) {
    if (!p.enabled || until <= from)
        return [];
    const spans = (0, engine_js_1.intervals)(policy, from - 1, until), result = [];
    for (let i = 1; i < spans.length; i++) {
        const a = spans[i - 1], b = spans[i], to = b.evaluation.period;
        if (a.evaluation.confidence !== 'verified' || b.evaluation.confidence !== 'verified' || a.evaluation.period === to || to === 'unknown')
            continue;
        const push = (kind, at) => { if (at >= from)
            result.push({ key: `${policy.policyVersion}:${b.start}:${kind}`, at, transition: b.start, kind, to }); };
        if (to === 'off-peak' ? p.start : p.end)
            push(to === 'off-peak' ? 'start' : 'end', b.start);
        if (p.lead)
            push('lead', b.start - p.leadMinutes * planner_js_1.MINUTE);
    }
    return result.sort((a, b) => a.at - b.at);
}
function quietAt(at, zone, p) {
    if (!p.quiet)
        return false;
    const time = new Intl.DateTimeFormat('en-GB', { timeZone: zone, hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(at);
    return p.quietFrom === p.quietTo || (p.quietFrom < p.quietTo ? time >= p.quietFrom && time < p.quietTo : time >= p.quietFrom || time < p.quietTo);
}
// One subscriber of the activation clock. A long resume or reverse clock jump
// reschedules without replay; settings/policy changes invalidate queued delivery.
function createReminderScheduler(deliver, onReschedule = () => { }) {
    let last = null, queue = [], signature = '', refresh = 0, disposed = false;
    return { tick(now, policy, until, p, zone) {
            if (disposed)
                return;
            const key = JSON.stringify([policy.policyVersion, policy.reviewAfterDays, until, p, zone]);
            if (last === null || now < last || now - last > 15000 || key !== signature) {
                onReschedule();
                signature = key;
                refresh = now + time_js_1.DAY;
                queue = reminders(policy, now, Math.min(until, now + 2 * time_js_1.DAY), p);
                last = now;
                return;
            }
            const due = queue.filter(e => e.at > last && e.at <= now);
            queue = queue.filter(e => e.at > now);
            last = now;
            const event = due.at(-1);
            if (event && !quietAt(now, zone, p))
                deliver(event);
            if (now >= refresh) {
                refresh = now + time_js_1.DAY;
                queue = reminders(policy, now + 1, Math.min(until, now + 2 * time_js_1.DAY), p);
            }
        }, reset() { last = null; queue = []; signature = ''; }, dispose() { disposed = true; queue = []; } };
}
exports.reminderKey = 'peaktempo.reminder-dedup.v1';
// Called under Web Locks when available. Without locks localStorage is best
// effort across windows, plus activation memory; storage failure is harmless.
function claimReminder(store, seen, event, now) {
    if (seen.has(event.key))
        return false;
    if (seen.size >= 256)
        seen.clear();
    seen.add(event.key);
    try {
        const raw = JSON.parse(store?.getItem(exports.reminderKey) ?? '{}');
        const entries = raw && typeof raw === 'object' && !Array.isArray(raw) ? Object.entries(raw).filter(([, at]) => typeof at === 'number' && at > now - 14 * time_js_1.DAY && at <= now + time_js_1.DAY) : [];
        const data = Object.fromEntries(entries.slice(-255));
        if (Object.hasOwn(data, event.key))
            return false;
        data[event.key] = now;
        store?.setItem(exports.reminderKey, JSON.stringify(data));
    }
    catch { }
    return true;
}
function notificationPermission() {
    try {
        return typeof Notification === 'undefined' ? 'unsupported' : Notification.permission;
    }
    catch {
        return 'unsupported';
    }
}
async function requestReminderPermission() {
    try {
        return typeof Notification === 'undefined' ? 'unsupported' : await Notification.requestPermission();
    }
    catch {
        return 'denied';
    }
}
function browserReminderDelivery(storage, translate) {
    const seen = new Set(), opened = new Set();
    let generation = 0, disposed = false;
    const cancel = () => { generation++; for (const n of opened)
        try {
            n.close();
        }
        catch { } opened.clear(); };
    return { deliver(event) {
            if (disposed || notificationPermission() !== 'granted')
                return;
            const current = generation;
            const send = () => {
                if (disposed || generation !== current || notificationPermission() !== 'granted' || Date.now() - event.at > 15000 || Date.now() < event.at)
                    return;
                if (!claimReminder(storage(), seen, event, Date.now()))
                    return;
                try {
                    for (const prior of opened)
                        prior.close();
                    opened.clear();
                    const n = new Notification('PeakTempo', { body: translate(event), tag: event.key });
                    opened.add(n);
                    n.onclose = () => opened.delete(n);
                }
                catch { }
            };
            try {
                if (typeof navigator !== 'undefined' && navigator.locks) {
                    void navigator.locks.request(exports.reminderKey, { ifAvailable: true }, lock => { if (lock)
                        send(); }).catch(() => { });
                }
                else
                    send();
            }
            catch { }
        }, cancel, dispose() { disposed = true; cancel(); seen.clear(); } };
}

},
"panel-style.js":function(module,exports,require){
"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.panelCss = void 0;
// All rules are scoped to the registered slot component. Canvas colors are browser
// semantic surfaces; no undocumented DSH theme token is assumed.
exports.panelCss = `
.peaktempo-panel{--pt-nav-active:Canvas;--pt-bg:Canvas;--pt-surface:Canvas;--pt-text:CanvasText;--pt-muted:CanvasText;--pt-border:GrayText;--pt-divider:var(--pt-border);--pt-control-border:GrayText;--pt-link:LinkText;position:fixed;inset:auto;margin:0;box-sizing:border-box;width:min(440px,calc(100vw - 24px));max-height:min(420px,calc(100vh - 24px));display:flex;flex-direction:column;gap:8px;overflow:hidden;overscroll-behavior:contain;padding:12px;border:1px solid var(--pt-border);border-radius:14px;background:var(--pt-bg);color:var(--pt-text);font:inherit;font-size:13px;line-height:1.45;box-shadow:0 12px 40px #0004;z-index:1000;-webkit-app-region:no-drag;white-space:normal;text-align:start;container-type:inline-size}
.peaktempo-panel[data-open="false"]{display:none}.peaktempo-panel[data-appearance="light"]{color-scheme:light;--pt-nav-active:#EAEAEA;--pt-bg:#F7F7F7;--pt-surface:#FFFFFF;--pt-text:#333333;--pt-muted:#666666;--pt-border:#E1E1E1;--pt-divider:#E5E5E5;--pt-control-border:#858585;--pt-link:#315F99}.peaktempo-panel[data-appearance="dark"]{color-scheme:dark;--pt-nav-active:#252525;--pt-bg:#141414;--pt-surface:#1C1C1C;--pt-text:#CCCCCC;--pt-muted:#999999;--pt-border:#282828;--pt-divider:#242424;--pt-control-border:#676767;--pt-link:#85A6CE}.peaktempo-panel[data-appearance="host"],.peaktempo-chip[data-appearance="host"]{color-scheme:inherit}
@supports(color:light-dark(black,white)){.peaktempo-panel[data-appearance="host"]{--pt-nav-active:light-dark(#EAEAEA,#252525);--pt-bg:light-dark(#F7F7F7,#141414);--pt-surface:light-dark(#FFFFFF,#1C1C1C);--pt-text:light-dark(#333333,#CCCCCC);--pt-muted:light-dark(#666666,#999999);--pt-border:light-dark(#E1E1E1,#282828);--pt-divider:light-dark(#E5E5E5,#242424);--pt-control-border:light-dark(#858585,#676767);--pt-link:light-dark(#315F99,#85A6CE)}.peaktempo-chip[data-appearance="host"]{border-color:light-dark(#E1E1E1,#282828)}.peaktempo-chip{--pt-marker:light-dark(#333333,#EEEEEE)}}
.peaktempo-panel *{box-sizing:border-box}.peaktempo-panel h2,.peaktempo-panel h3,.peaktempo-panel p{margin:0}.peaktempo-panel h2{font-size:17px}.peaktempo-panel h3{font-size:14px;margin-bottom:8px}.peaktempo-panel p{margin:5px 0}.peaktempo-panel small{font-size:11px}.peaktempo-panel a{color:var(--pt-link);overflow-wrap:anywhere}.peaktempo-panel .peaktempo-muted{font-size:11px;color:var(--pt-muted);overflow-wrap:anywhere}.peaktempo-panel .peaktempo-reference{font-weight:600;overflow-wrap:anywhere}.peaktempo-panel .peaktempo-heading{display:flex;align-items:center;justify-content:space-between;gap:8px;flex:none;border-bottom:1px solid var(--pt-divider);padding-bottom:8px}.peaktempo-panel .peaktempo-section{border-top:1px solid var(--pt-divider);margin-top:8px;padding-top:8px}.peaktempo-panel .peaktempo-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,145px),1fr));gap:8px;align-items:end;margin:8px 0}.peaktempo-panel .peaktempo-cost{display:flex;flex-direction:column;align-self:stretch;border:1px solid var(--pt-border);border-radius:8px;padding:8px;overflow-wrap:anywhere;background:var(--pt-surface)}.peaktempo-panel .peaktempo-cost strong{font-variant-numeric:tabular-nums}.peaktempo-panel .peaktempo-field{display:flex;flex-direction:column;gap:4px;min-width:0;font-size:12px}.peaktempo-panel input,.peaktempo-panel select,.peaktempo-panel button:not(.peaktempo-segment){min-width:0;max-width:100%;font:inherit;color:inherit;background:var(--pt-surface);border:1px solid var(--pt-control-border);padding:6px 8px;border-radius:6px}.peaktempo-panel button,.peaktempo-panel summary{cursor:pointer}.peaktempo-panel button:disabled{opacity:.45;cursor:not-allowed}.peaktempo-panel :focus-visible{outline:2px solid currentColor;outline-offset:2px}.peaktempo-panel table{width:100%;border-collapse:collapse;font-size:12px;font-variant-numeric:tabular-nums}.peaktempo-panel caption{text-align:start;font-size:11px;opacity:.8}.peaktempo-panel th,.peaktempo-panel td{padding:5px 3px;border-bottom:1px solid var(--pt-border);text-align:end;overflow-wrap:anywhere}.peaktempo-panel th:first-child{text-align:start}.peaktempo-panel .peaktempo-day{margin:8px 0}.peaktempo-panel .peaktempo-day-head{display:flex;flex-wrap:wrap;justify-content:space-between;gap:4px;align-items:baseline}.peaktempo-panel .peaktempo-track{display:flex;position:relative;gap:0;margin:4px 0;height:17px;border-radius:5px;isolation:isolate;background:var(--pt-bg)}.peaktempo-panel .peaktempo-segment{flex-basis:0;min-width:0;border:0;border-inline-end:1px solid var(--pt-bg);padding:0;border-radius:2px;position:relative}.peaktempo-panel .peaktempo-segment[aria-pressed="true"]{box-shadow:inset 0 0 0 2px CanvasText}.peaktempo-panel .peaktempo-segment:focus-visible{z-index:2}.peaktempo-panel .peaktempo-marker{position:absolute;top:-3px;bottom:-3px;width:2px;background:CanvasText;box-shadow:0 0 0 1px Canvas;pointer-events:none;z-index:3}.peaktempo-panel .peaktempo-axis{display:flex;justify-content:space-between;font-size:10px;font-variant-numeric:tabular-nums;opacity:.8}.peaktempo-panel .peaktempo-interval{display:block;overflow-wrap:anywhere;min-height:0}.peaktempo-panel .peaktempo-legend{display:flex;flex-wrap:wrap;gap:10px;font-size:11px}.peaktempo-panel .peaktempo-legend span{display:flex;align-items:center;gap:4px}.peaktempo-panel .peaktempo-legend i{display:inline-block;width:12px;height:12px;border-radius:2px}.peaktempo-panel .peaktempo-heading button{flex-shrink:0}.peaktempo-panel details>summary{font-weight:600}
.peaktempo-panel textarea{width:100%;min-width:0;resize:vertical;font:inherit;color:inherit;background:var(--pt-surface);border:1px solid var(--pt-control-border);border-radius:6px;padding:6px}.peaktempo-panel .peaktempo-checks{display:flex;flex-wrap:wrap;gap:8px;margin:8px 0}.peaktempo-panel .peaktempo-check{display:flex;align-items:center;gap:4px}.peaktempo-panel .peaktempo-check input{accent-color:currentColor}.peaktempo-panel details h3{margin-top:12px}
@media(prefers-reduced-motion:reduce){.peaktempo-panel,.peaktempo-panel *{scroll-behavior:auto!important;animation:none!important;transition:none!important}}

.peaktempo-chip,.peaktempo-panel,.peaktempo-chip[data-palette="enterprise"],.peaktempo-panel[data-palette="enterprise"]{--pt-peak:#CF5865;--pt-off:#5085C4;--pt-pattern:Canvas}
.peaktempo-chip[data-appearance="light"]{color-scheme:light}.peaktempo-chip[data-appearance="dark"]{color-scheme:dark}
.peaktempo-chip[data-palette] [data-tone="peak"],.peaktempo-panel[data-palette] [data-tone="peak"]{background:var(--pt-peak)!important}
.peaktempo-chip[data-palette] [data-tone="off-peak"],.peaktempo-panel[data-palette] [data-tone="off-peak"]{background:var(--pt-off)!important}
.peaktempo-chip[data-palette] [data-tone="unknown"],.peaktempo-panel[data-palette] [data-tone="unknown"]{background:repeating-linear-gradient(135deg,GrayText 0 2px,Canvas 2px 5px)!important}
.peaktempo-chip[data-patterns="true"] [data-tone="peak"],.peaktempo-panel[data-patterns="true"] [data-tone="peak"]{background:repeating-linear-gradient(90deg,var(--pt-pattern) 0 1px,var(--pt-peak) 1px 5px)!important}
@media(forced-colors:active){.peaktempo-chip [data-tone],.peaktempo-panel [data-tone]{forced-color-adjust:none}.peaktempo-chip[data-palette] [data-tone="peak"],.peaktempo-panel[data-palette] [data-tone="peak"]{background:repeating-linear-gradient(90deg,CanvasText 0 2px,Canvas 2px 4px)!important;border:1px solid CanvasText}.peaktempo-chip[data-palette] [data-tone="off-peak"],.peaktempo-panel[data-palette] [data-tone="off-peak"]{background:CanvasText!important}.peaktempo-chip[data-palette] [data-tone="unknown"],.peaktempo-panel[data-palette] [data-tone="unknown"]{background:repeating-linear-gradient(135deg,CanvasText 0 1px,Canvas 1px 4px)!important}.peaktempo-chip .peaktempo-marker,.peaktempo-panel .peaktempo-marker{forced-color-adjust:none}}

@media(forced-colors:active){.peaktempo-panel[data-appearance]{--pt-nav-active:Canvas;--pt-bg:Canvas;--pt-surface:Canvas;--pt-text:CanvasText;--pt-muted:CanvasText;--pt-border:GrayText;--pt-divider:GrayText;--pt-control-border:CanvasText;--pt-link:LinkText}.peaktempo-chip .peaktempo-mini .peaktempo-marker{background:CanvasText;box-shadow:0 0 0 1px Canvas}}
.peaktempo-panel [hidden]{display:none!important}
.peaktempo-panel .peaktempo-heading>button.peaktempo-close{appearance:none;box-sizing:border-box;width:24px;height:24px;min-width:24px;min-height:24px;max-width:24px;max-height:24px;display:grid;place-items:center;align-content:center;justify-content:center;margin:0;padding:0;border:0;border-radius:5px;background:transparent;box-shadow:none;line-height:1;flex:none}.peaktempo-panel .peaktempo-close>svg{display:block;width:14px;height:14px;min-width:0;min-height:0;margin:0;padding:0;flex:none;pointer-events:none}.peaktempo-panel .peaktempo-heading h2{min-width:0;overflow-wrap:anywhere;font-size:15px}
.peaktempo-layout{display:grid;grid-template-columns:minmax(0,1fr) 64px;grid-template-rows:minmax(0,1fr);gap:8px;flex:1 1 auto;min-height:0;align-items:stretch}.peaktempo-content{grid-column:1;grid-row:1;min-width:0;min-height:0;overflow:auto;overscroll-behavior:contain;padding:2px 4px 4px 2px;scrollbar-width:thin}.peaktempo-nav{grid-column:2;grid-row:1;display:flex;flex-direction:column;gap:4px;min-height:0;overflow:auto;overscroll-behavior:contain;scrollbar-width:thin;border-inline-start:1px solid var(--pt-divider);padding:2px 2px 2px 5px}.peaktempo-panel .peaktempo-nav>button{appearance:none;position:relative;font-size:10px;font-weight:400;line-height:1.2;text-align:center;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;overflow-wrap:anywhere;margin:0;padding:3px 2px;min-height:38px;flex-shrink:0;border:0;border-radius:5px;background:transparent;box-shadow:none;color:var(--pt-muted)}.peaktempo-panel .peaktempo-nav>button[aria-pressed="true"]{background:var(--pt-nav-active);color:var(--pt-text);font-weight:600}.peaktempo-panel .peaktempo-nav>button[aria-pressed="true"]::before{content:"";position:absolute;inset-inline-start:0;top:20%;bottom:20%;width:2px;border-radius:1px;background:currentColor;pointer-events:none}.peaktempo-panel .peaktempo-nav>button:not([aria-pressed="true"]):hover,.peaktempo-panel .peaktempo-heading>button.peaktempo-close:hover{background:var(--pt-nav-active)}.peaktempo-panel .peaktempo-nav>button:focus-visible,.peaktempo-panel .peaktempo-heading>button.peaktempo-close:focus-visible{outline:2px solid currentColor;outline-offset:-2px}@media(forced-colors:active){.peaktempo-panel .peaktempo-nav>button[aria-pressed="true"]::before{forced-color-adjust:none;background:CanvasText}}.peaktempo-clocks{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:5px}.peaktempo-clock{display:flex;flex-direction:column;gap:1px;min-width:0;overflow-wrap:anywhere;padding:4px;border-radius:5px;border:1px solid var(--pt-border);background:var(--pt-surface)}.peaktempo-panel .peaktempo-nav svg{display:block;width:14px;height:14px;margin:0;padding:0;flex:none}.peaktempo-clock strong{font-variant-numeric:tabular-nums;font-size:13px}.peaktempo-clock small{font-size:10px}
@container(max-width:345px){.peaktempo-layout{display:flex;flex-direction:column}.peaktempo-nav{order:-1;flex:none;flex-direction:row;flex-wrap:wrap;border-inline-start:0;padding:2px;width:100%;max-height:45%}.peaktempo-nav button{flex:1 1 26%}.peaktempo-content{width:100%;flex:1 1 auto}}
@media(max-width:380px),(max-height:420px){.peaktempo-layout{display:flex;flex-direction:column}.peaktempo-nav{order:-1;flex:none;flex-direction:row;flex-wrap:wrap;border-inline-start:0;padding:2px;width:100%;max-height:45%}.peaktempo-nav button{flex:1 1 26%}.peaktempo-content{width:100%;flex:1 1 auto}}

`;
// Reference-period colors are deliberately independent of active-route applicability.
// Patterns provide a non-color cue; forced colors retain system-color patterns.

},
"planner-ui.js":function(module,exports,require){
"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.Planner = Planner;
const React = require("react");
const planner_js_1 = require("./core/planner.js");
const time_js_1 = require("./core/time.js");
const engine_js_1 = require("./core/engine.js");
const preferences_js_1 = require("./preferences.js");
const h = React.createElement;
function utcInput(value) {
    if (!/^\d{4}-\d\d-\d\dT\d\d:\d\d$/.test(value))
        return null;
    const n = Date.parse(value + 'Z');
    return Number.isFinite(n) && new Date(n).toISOString().slice(0, 16) === value ? n : null;
}
function Planner({ policy, policyUntil, now, prefs, t, locale, model, workload }) {
    const [duration, setDuration] = React.useState(String(prefs.durationMinutes)), [margin, setMargin] = React.useState(String(prefs.marginMinutes));
    const [earliest, setEarliest] = React.useState(''), [deadline, setDeadline] = React.useState('');
    const from = earliest ? utcInput(earliest) : now, until = deadline ? utcInput(deadline) : null;
    const valid = !!duration && !!margin && (0, planner_js_1.validPlanMinutes)(Number(duration), 1) && (0, planner_js_1.validPlanMinutes)(Number(margin)) && from !== null && (!deadline || until !== null);
    const request = valid ? { now, earliest: from, deadline: until, durationMinutes: Number(duration), marginMinutes: Number(margin) } : null;
    // Recompute from the shared wall clock, bounded by seven days; this retains
    // exact-fit and wait calculations even inside a minute.
    const result = React.useMemo(() => request ? (workload ? (0, planner_js_1.planCosts)(policy, model, workload, request, policyUntil) : { ...(0, planner_js_1.plan)(policy, request, policyUntil), runNow: null, wait: null, savings: null }) : null, [policy, policyUntil, model, workload?.input, workload?.output, workload?.cacheBp, now, earliest, deadline, duration, margin]);
    const zone = (0, preferences_js_1.displayZone)(prefs), fmt = (n) => (0, time_js_1.formatInstant)(n, zone, locale, prefs.hour12);
    const mins = (n) => { const m = Math.ceil(n / planner_js_1.MINUTE); return `${Math.floor(m / 60)} ${t('hours')} ${m % 60} ${t('minutes')}`; };
    const money = (n) => new Intl.NumberFormat(locale, { style: 'currency', currency: 'USD', maximumFractionDigits: 16 }).format(Number(n));
    const field = (label, value, set, extra) => h('label', { className: 'peaktempo-field' }, t(label), h('input', { value, 'aria-label': t(label), onChange: (e) => set(e.target.value), ...extra }));
    const next = React.useMemo(() => (0, engine_js_1.nextTransition)(policy, now), [policy, Math.floor(now / planner_js_1.MINUTE)]);
    const evaluation = (0, engine_js_1.evaluate)(policy, now), { holiday, weekend } = (0, planner_js_1.planningDates)(policy, now);
    return h('section', { className: 'peaktempo-section' }, h('h3', null, t('planner')), h('p', { className: 'peaktempo-muted' }, t('plannerIntro')), h('div', { className: 'peaktempo-grid' }, field('duration', duration, setDuration, { type: 'number', min: 1, max: 10080 }), field('margin', margin, setMargin, { type: 'number', min: 0, max: 10080 }), field('earliest', earliest, setEarliest, { type: 'datetime-local' }), field('deadline', deadline, setDeadline, { type: 'datetime-local' })), !valid ? h('p', { role: 'status' }, t('invalidPlan')) : result ? h(React.Fragment, null, result.slot ? h('div', { className: 'peaktempo-cost' }, h('strong', null, t('recommended')), h('span', null, t('start'), ': ', fmt(result.slot.start)), h('span', null, t('finish'), ': ', fmt(result.slot.end)), h('span', null, t('reservedUntil'), ': ', fmt(result.slot.reservedUntil)), h('span', null, t('waitTime'), ': ', mins(result.slot.waitMs), ' · ', t('duration'), ': ', mins(Number(duration) * planner_js_1.MINUTE))) : h('div', { className: 'peaktempo-cost' }, h('strong', null, t('noFit')), result.longest ? h('span', null, t('longest'), ': ', fmt(result.longest.start), ' – ', fmt(result.longest.end), ' · ', mins(result.longest.end - result.longest.start)) : h('span', null, t('noAlternative')), h('small', null, t('adjustPlan'))), h('div', { className: 'peaktempo-grid' }, ...[['runNow', result.runNow], ['wait', result.wait], ['savings', result.savings]].map(([k, v]) => h('div', { key: k, className: 'peaktempo-cost' }, h('small', null, t(k)), h('strong', null, v === null ? t('unavailable') : money(v))))), h('p', { className: 'peaktempo-muted' }, t('planCostLimit'))) : null, h('p', null, t('providerAdvice')), evaluation.confidence !== 'verified' ? h('p', null, t('noComparison')) : null, next && next.at < policyUntil && next.at - now <= 60 * planner_js_1.MINUTE && next.confidence === 'verified' ? h('p', null, t('approaching'), ': ', fmt(next.at), ' · ', t(next.to === 'off-peak' ? 'offPeak' : next.to)) : null, weekend ? h('p', null, t('weekendAdvice')) : null, holiday ? h('p', null, t('holidayAdvice')) : null);
}

},
"preferences.js":function(module,exports,require){
"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.defaults = exports.preferenceKey = void 0;
exports.readPreferences = readPreferences;
exports.savePreferences = savePreferences;
exports.displayZone = displayZone;
const locales_js_1 = require("./locales.js");
const notifications_js_1 = require("./notifications.js");
const planner_js_1 = require("./core/planner.js");
const forecast_js_1 = require("./core/forecast.js");
const cost_js_1 = require("./core/cost.js");
const presentation_js_1 = require("./presentation.js");
exports.preferenceKey = 'peaktempo.preferences.v2';
exports.defaults = { schedulePatterns: false, language: 'host', mode: 'compact', zone: 'local', customZone: 'UTC', hour12: false, appearance: 'host', durationMinutes: 60, marginMinutes: 10, updateMode: 'offline', staleDays: 30, reminders: { ...notifications_js_1.reminderDefaults }, presets: [{ name: '', input: 10000, output: 2000, cacheBp: 0 }, { name: '', input: 500000, output: 100000, cacheBp: 4000 }, { name: '', input: 2000000, output: 500000, cacheBp: 5000 }] };
function readPreferences(storage) {
    const d = { ...exports.defaults, mode: (0, presentation_js_1.readMode)(storage), presets: exports.defaults.presets.map(p => ({ ...p })), reminders: { ...notifications_js_1.reminderDefaults } };
    try {
        const raw = JSON.parse(storage?.getItem(exports.preferenceKey) ?? 'null');
        if (!raw || typeof raw !== 'object')
            return d;
        // Legacy "pattern" palette always forced stripes; preserve that cue after the palette chooser was removed.
        if (raw.palette === 'pattern')
            d.schedulePatterns = true;
        // Older revisions defaulted to stripes without explicit opt-in. Reset legacy patterns once; subsequent saves preserve the user's choice.
        else if (raw.schedulePatternsVersion === 1 && typeof raw.schedulePatterns === 'boolean')
            d.schedulePatterns = raw.schedulePatterns;
        if (raw.language === 'host' || (0, locales_js_1.isLocale)(raw.language))
            d.language = raw.language;
        if (['compact', 'minimal', 'detailed'].includes(raw.mode))
            d.mode = raw.mode;
        if (['local', 'utc', 'beijing', 'custom'].includes(raw.zone))
            d.zone = raw.zone;
        if (typeof raw.customZone === 'string' && (0, forecast_js_1.validZone)(raw.customZone))
            d.customZone = raw.customZone;
        if (typeof raw.hour12 === 'boolean')
            d.hour12 = raw.hour12;
        // Reset all pre-v2 appearance settings to Automatic; subsequent explicit choices persist.
        if (raw.appearanceVersion === 2 && ['host', 'light', 'dark'].includes(raw.appearance))
            d.appearance = raw.appearance;
        if (Array.isArray(raw.presets) && raw.presets.length === 3)
            d.presets = d.presets.map((p, i) => {
                const x = raw.presets[i];
                return x && typeof x.name === 'string' && x.name.length <= 40 && (0, cost_js_1.validWorkload)(x) ? { name: x.name, input: x.input, output: x.output, cacheBp: x.cacheBp } : p;
            });
        if ((0, planner_js_1.validPlanMinutes)(raw.durationMinutes, 1))
            d.durationMinutes = raw.durationMinutes;
        if ((0, planner_js_1.validPlanMinutes)(raw.marginMinutes))
            d.marginMinutes = raw.marginMinutes;
        if (raw.updateMode === 'manual' || raw.updateMode === 'offline')
            d.updateMode = raw.updateMode;
        if (Number.isInteger(raw.staleDays) && raw.staleDays >= 1 && raw.staleDays <= 366)
            d.staleDays = raw.staleDays;
        const r = raw.reminders;
        if (r && typeof r === 'object') {
            for (const k of ['enabled', 'start', 'end', 'lead', 'quiet'])
                if (typeof r[k] === 'boolean')
                    d.reminders[k] = r[k];
            if (Number.isInteger(r.leadMinutes) && r.leadMinutes >= 1 && r.leadMinutes <= 120)
                d.reminders.leadMinutes = r.leadMinutes;
            for (const k of ['quietFrom', 'quietTo'])
                if (typeof r[k] === 'string' && /^(?:[01]\d|2[0-3]):[0-5]\d$/.test(r[k]))
                    d.reminders[k] = r[k];
        }
    }
    catch { /* malformed/denied local storage falls back safely */ }
    return d;
}
function savePreferences(storage, value) { try {
    storage?.setItem(exports.preferenceKey, JSON.stringify({ ...value, schedulePatternsVersion: 1, appearanceVersion: 2 }));
}
catch { } }
function displayZone(p) { return p.zone === 'utc' ? 'UTC' : p.zone === 'beijing' ? 'Asia/Shanghai' : p.zone === 'custom' ? p.customZone : Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC'; }

},
"presentation.js":function(module,exports,require){
"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.modeKey = void 0;
exports.readMode = readMode;
exports.discountPercent = discountPercent;
exports.shortTransition = shortTransition;
const time_js_1 = require("./core/time.js");
const modes = ['compact', 'detailed', 'minimal'];
exports.modeKey = 'peaktempo.f01.display-mode.v1';
function readMode(storage) {
    try {
        const value = storage?.getItem(exports.modeKey);
        return modes.includes(value) ? value : 'compact';
    }
    catch {
        return 'compact';
    }
}
/** Display-only ratio; no assumption that later policies use the same reduction. */
function discountPercent(policy) {
    const values = policy.models.flatMap((model) => ['cacheHit', 'cacheMiss', 'output'].map((key) => {
        const peak = Number(model.peak[key]);
        return peak > 0 ? (1 - Number(model.offPeak[key]) / peak) * 100 : NaN;
    }));
    const first = values[0];
    return Number.isFinite(first) && values.every((value) => Math.abs(value - first) < 1e-9) ? first : null;
}
/** Relative date is calculated in the display zone, not UTC or the host zone. */
function shortTransition(at, now, zone, locale, hour12, t) {
    const today = (0, time_js_1.civilDate)(now, zone);
    const target = (0, time_js_1.civilDate)(at, zone);
    const tomorrow = new Date(Date.parse(today + 'T00:00:00Z') + time_js_1.DAY).toISOString().slice(0, 10);
    const time = new Intl.DateTimeFormat(locale, { timeZone: zone, hour: '2-digit', minute: '2-digit', hourCycle: hour12 ? 'h12' : 'h23' }).format(at);
    const relative = target === today ? t('todayRelative') : target === tomorrow ? t('tomorrowRelative') : new Intl.DateTimeFormat(locale, { timeZone: zone, weekday: 'short', month: 'short', day: 'numeric' }).format(at);
    return /^(zh|ja|ko)(-|$)/.test(locale) ? `${relative} ${time}` : target === today || target === tomorrow ? `${t('transitionAt')} ${time} ${relative}` : `${t('transitionOn')} ${relative}, ${time}`;
}

},
"settings-ui.js":function(module,exports,require){
"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ExtraSettings = ExtraSettings;
const React = require("react");
const preferences_js_1 = require("./preferences.js");
const notifications_js_1 = require("./notifications.js");
const planner_js_1 = require("./core/planner.js");
const h = React.createElement;
function ExtraSettings({ prefs, update, t, review, resetPolicies, resetPreferences, staged, policy }) {
    const [permission, setPermission] = React.useState((0, notifications_js_1.notificationPermission)());
    const [text, setText] = React.useState(''), [status, setStatus] = React.useState('');
    const [duration, setDuration] = React.useState(String(prefs.durationMinutes)), [margin, setMargin] = React.useState(String(prefs.marginMinutes)), [stale, setStale] = React.useState(String(prefs.staleDays));
    const [reset, setReset] = React.useState(false), [resetPolicy, setResetPolicy] = React.useState(false);
    const [pending, setPending] = React.useState(false);
    const mounted = React.useRef(true);
    React.useEffect(() => { mounted.current = true; return () => { mounted.current = false; }; }, []);
    const r = prefs.reminders;
    const setReminder = (patch) => update({ ...prefs, reminders: { ...r, ...patch } });
    const valid = duration !== '' && margin !== '' && stale !== '' && (0, planner_js_1.validPlanMinutes)(Number(duration), 1) && (0, planner_js_1.validPlanMinutes)(Number(margin)) && Number.isInteger(Number(stale)) && Number(stale) >= 1 && Number(stale) <= 366;
    const input = (label, value, set, extra = {}) => h('label', { className: 'peaktempo-field' }, t(label), h('input', { value, 'aria-label': t(label), onChange: (e) => set(e.target.value), ...extra }));
    const check = (k, label) => h('label', { className: 'peaktempo-check' }, h('input', { type: 'checkbox', checked: r[k], onChange: (e) => setReminder({ [k]: e.target.checked }) }), t(label));
    return h(React.Fragment, null, h('h3', null, t('plannerDefaults')), h('div', { className: 'peaktempo-grid' }, input('duration', duration, setDuration, { type: 'number', min: 1, max: 10080 }), input('margin', margin, setMargin, { type: 'number', min: 0, max: 10080 }), input('staleDays', stale, setStale, { type: 'number', min: 1, max: 366 }), h('button', { type: 'button', disabled: !valid, onClick: () => update({ ...prefs, durationMinutes: Number(duration), marginMinutes: Number(margin), staleDays: Number(stale) }) }, t('apply'))), h('p', { className: 'peaktempo-muted' }, t('staleLimit')), h('h3', null, t('policyUpdates')), h('label', { className: 'peaktempo-field' }, t('updateMode'), h('select', { 'aria-label': t('updateMode'), value: prefs.updateMode, onChange: (e) => { update({ ...prefs, updateMode: e.target.value === 'manual' ? 'manual' : 'offline' }); setStatus(''); } }, h('option', { value: 'offline' }, t('offline')), h('option', { value: 'manual' }, t('manual')), h('option', { value: 'automatic', disabled: true }, t('automatic')))), h('p', { className: 'peaktempo-muted' }, t('updateLimit')), h('p', null, t('policyVersion'), ': ', policy.policyVersion, staged ? ' · ' + t('stagedPolicy') + ': ' + staged.policyVersion : ''), prefs.updateMode === 'manual' ? h(React.Fragment, null, h('label', { className: 'peaktempo-field' }, t('policyJson'), h('textarea', { 'aria-label': t('policyJson'), value: text, rows: 5, maxLength: 256000, onChange: (e) => setText(e.target.value) })), h('button', { type: 'button', disabled: !text.trim(), onClick: () => { const result = review(text); setStatus(result); if (result === 'policySaved' || result === 'policyMemory')
            setText(''); } }, t('reviewPolicy'))) : null, h('div', { className: 'peaktempo-grid' }, h('button', { type: 'button', onClick: () => { if (resetPolicy) {
            setStatus(resetPolicies());
            setResetPolicy(false);
        }
        else
            setResetPolicy(true); } }, t(resetPolicy ? 'confirmPolicyReset' : 'resetPolicies')), resetPolicy ? h('button', { type: 'button', onClick: () => setResetPolicy(false) }, t('cancel')) : null), status ? h('p', { role: 'status' }, t(status)) : null, h('h3', null, t('notifications')), h('p', { className: 'peaktempo-muted' }, t('notificationLimit')), h('p', null, t('permission'), ': ', t('permission-' + permission)), h('button', { type: 'button', disabled: pending || permission === 'unsupported' || permission === 'granted', onClick: () => { setPending(true); void (0, notifications_js_1.requestReminderPermission)().then(p => { if (mounted.current) {
            setPermission(p);
            setPending(false);
        } }); } }, t('requestPermission')), h('div', { className: 'peaktempo-checks' }, check('enabled', 'enableReminders'), check('start', 'notifyStart'), check('end', 'notifyEnd'), check('lead', 'notifyLead'), check('quiet', 'quietHours')), h('div', { className: 'peaktempo-grid' }, h('label', { className: 'peaktempo-field' }, t('leadMinutes'), h('select', { 'aria-label': t('leadMinutes'), value: String(r.leadMinutes), onChange: (e) => setReminder({ leadMinutes: Number(e.target.value) }) }, Array.from({ length: 120 }, (_, i) => h('option', { key: i + 1, value: String(i + 1) }, String(i + 1))))), input('quietFrom', r.quietFrom, v => { if (/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(v))
        setReminder({ quietFrom: v }); }, { type: 'time' }), input('quietTo', r.quietTo, v => { if (/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(v))
        setReminder({ quietTo: v }); }, { type: 'time' })), h('div', { className: 'peaktempo-grid' }, h('button', { type: 'button', onClick: () => { if (reset) {
            const d = (0, preferences_js_1.readPreferences)(null);
            resetPreferences();
            setDuration(String(d.durationMinutes));
            setMargin(String(d.marginMinutes));
            setStale(String(d.staleDays));
            setReset(false);
        }
        else
            setReset(true); } }, t(reset ? 'confirmReset' : 'resetSettings')), reset ? h('button', { type: 'button', onClick: () => setReset(false) }, t('cancel')) : null));
}

}};
const cache={};
function load(id){if(cache[id])return cache[id].exports;const module={exports:{}};cache[id]=module;
modules[id](module,module.exports,(request)=>{if(request==='react')return hostRequire(request);
if(!request.startsWith('.'))throw new Error('Unexpected external '+request);
const parts=id.split('/');parts.pop();for(const p of request.split('/')){if(p==='..')parts.pop();else if(p!=='.')parts.push(p)}return load(parts.join('/'));});return module.exports;}
return load('client.js');}});
