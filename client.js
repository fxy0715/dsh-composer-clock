"use strict";
/// <reference path="./dsh-client.d.ts" />
/** Client half of the dsh-composer-clock bundle.
 * Registers a local-time display into the `conversation.composer.dock` slot.
 *
 * IMPORTANT: every declaration lives inside the loader factory. The client plugin
 * loader may concatenate several client modules into one script, so a top-level
 * identifier here would collide with another plugin's (this bug already happened
 * between the `NS`/`DICTS`/`pad2` of two local plugins).
 *
 * The dock follows the host theme. Settings use an opaque surface over wallpaper.
 */
window.__ModuleLoader__.load({
    id: '@local/dsh-composer-clock',
    factory(require) {
        const React = require('react');
        const NS = 'composerClock';
        const DICTS = {
            en: {
                title: 'Local time',
                settings: 'Clock display', layout: 'Display', seconds: 'Show seconds', time: 'Time only', full: 'Time and date',
                dual: 'Local and UTC', copy: 'Copy local time', copied: 'Copied', failed: 'Copy failed', close: 'Close',
                transient: 'Settings apply until this page closes.',
            },
            zh: {
                title: '本地时间',
                settings: '时钟设置', layout: '显示内容', seconds: '显示秒数', time: '仅时间', full: '时间与日期',
                dual: '本地与 UTC', copy: '复制当前时间', copied: '已复制', failed: '复制失败', close: '关闭',
                transient: '无法保存设置，仅本次有效。',
            },
        };
        function pad2(value) {
            return value < 10 ? '0' + value : String(value);
        }
        function localeTag(ctx) {
            try {
                const snap = ctx.locale.getLocale();
                if (typeof snap === 'string')
                    return snap;
                if (snap && typeof snap === 'object') {
                    const record = snap;
                    if (typeof record.locale === 'string')
                        return record.locale;
                    if (typeof record.id === 'string')
                        return record.id;
                }
            }
            catch {
                // Fall through to the default tag.
            }
            return 'en';
        }
        let zoneCache = null;
        let dateCache = null;
        let formatterCache = null;
        function timeZoneName() {
            const checkedAt = Date.now();
            // Recheck periodically so an OS timezone change is picked up without reload.
            if (zoneCache && checkedAt >= zoneCache.checkedAt && checkedAt - zoneCache.checkedAt < 60000) {
                return zoneCache.zone;
            }
            let zone = '';
            try {
                zone = Intl.DateTimeFormat().resolvedOptions().timeZone || '';
            }
            catch {
                // Intl may be unavailable; local date formatting below still works.
            }
            zoneCache = { checkedAt, zone };
            return zone;
        }
        function formatDate(date, tag, zone) {
            const key = tag + '#' + zone + '#' + date.getFullYear() + '-' + date.getMonth() + '-' + date.getDate();
            if (dateCache && dateCache.key === key)
                return dateCache.text;
            let text;
            try {
                if (!formatterCache || formatterCache.tag !== tag || formatterCache.zone !== zone) {
                    formatterCache = {
                        tag, zone,
                        value: new Intl.DateTimeFormat(tag, {
                            month: 'short', day: 'numeric', weekday: 'short',
                            timeZone: zone || undefined,
                        }),
                    };
                }
                text = formatterCache.value.format(date);
            }
            catch {
                text = date.toLocaleDateString();
            }
            dateCache = { key, text };
            return text;
        }
        function formatStamp(date) {
            return (pad2(date.getFullYear()) +
                '-' +
                pad2(date.getMonth() + 1) +
                '-' +
                pad2(date.getDate()) +
                ' ' +
                pad2(date.getHours()) +
                ':' +
                pad2(date.getMinutes()) +
                ':' +
                pad2(date.getSeconds()));
        }
        const STRIP_STYLE_ID = 'dsh-composer-clock-style';
        const STRIP_CSS = [
            '[data-composer-dock]:has(.dsh-composer-clock-strip){flex-wrap:wrap;gap:2px 6px;}',
            '.dsh-composer-clock-strip{display:inline-flex;align-items:center;justify-content:center;gap:5px;flex:0 1 auto;min-width:0;max-width:100%;min-height:26px;box-sizing:border-box;padding:3px 7px;margin:0;border:1px solid transparent;border-radius:7px;background:transparent;color:var(--dsw-alias-label-secondary,#64748b);font:inherit;font-size:12px;font-weight:500;line-height:1.4;font-variant-numeric:tabular-nums;white-space:nowrap;cursor:pointer;}',
            '.dsh-composer-clock-strip:hover{background:var(--dsw-alias-bg-layer-2,#8882);color:var(--dsw-alias-label-primary,#222);}',
            '.dsh-composer-clock-strip:focus-visible{outline:2px solid #5489df;outline-offset:1px;}',
            '.dsh-composer-clock-strip svg{flex:none;}',
            '.dsh-composer-clock-time{color:var(--dsw-alias-label-primary);font-weight:600;}',
            '.dsh-composer-clock-date{overflow:hidden;text-overflow:ellipsis;}',
            '@media(max-width:880px){.dsh-composer-clock-date{display:none;}}',
            'dialog.dsh-clock-options{--clock-face:#fff;--clock-ink:#192230;--clock-fill:#eef2f7;--clock-line:#cbd5e1;color-scheme:light;background:var(--clock-face);color:var(--clock-ink);border:1px solid var(--clock-line);box-shadow:0 16px 60px #0004;border-radius:16px;padding:18px;width:min(336px,92vw);box-sizing:border-box;margin:auto;font:14px/1.5 system-ui;}',
            'body[data-ds-dark-theme] dialog.dsh-clock-options{color-scheme:dark;--clock-face:#202329;--clock-ink:#f3f5fa;--clock-fill:#303641;--clock-line:#4d5664;}',
            '.dsh-clock-options::backdrop{background:#0c13205c;}',
            '.dsh-clock-options header,.dsh-clock-options label{display:flex;align-items:center;justify-content:space-between;gap:10px;margin-bottom:14px;}',
            '.dsh-clock-options button,.dsh-clock-options select{font:inherit;cursor:pointer;padding:6px 10px;border:1px solid var(--clock-line);color:inherit;background:var(--clock-fill);border-radius:8px;}',
            '.dsh-clock-options input{width:17px;height:17px;accent-color:#245ecc;}',
            '.dsh-clock-options .clock-copy{width:100%;background:#245ecc;color:white;border-color:#245ecc;}',
            '.dsh-clock-options p{margin:0 0 14px;font-size:12px;font-variant-numeric:tabular-nums;}',
        ].join('\n');
        function registerStripStyles() {
            try {
                if (document.getElementById(STRIP_STYLE_ID))
                    return () => { };
                const el = document.createElement('style');
                el.id = STRIP_STYLE_ID;
                el.textContent = STRIP_CSS;
                document.head.appendChild(el);
                return () => {
                    el.remove();
                };
            }
            catch {
                return () => { };
            }
        }
        function translate(ctx, tag, key) {
            try {
                const t = ctx.locale.bind(NS);
                const text = t(key);
                if (typeof text === 'string' && text)
                    return text;
            }
            catch {
                // Fall through to the bundled dictionaries.
            }
            const dict = tag.startsWith('zh') ? DICTS.zh : DICTS.en;
            return dict[key];
        }
        function subscribeLocale(ctx, callback) {
            try {
                return ctx.locale.subscribe(callback);
            }
            catch {
                return () => { };
            }
        }
        const storageKey = 'dsh-composer-clock.preferences.v1';
        const layouts = ['time', 'full', 'dual'];
        function readOptions() {
            try {
                const saved = JSON.parse(localStorage.getItem(storageKey) || '{}');
                return { layout: layouts.includes(saved.layout) ? String(saved.layout) : 'full', seconds: saved.seconds !== false };
            }
            catch {
                return { layout: 'full', seconds: true };
            }
        }
        function ClockPanel(ctx) {
            const [now, setNow] = React.useState(() => new Date());
            const [options, setOptions] = React.useState(readOptions);
            const [feedback, setFeedback] = React.useState(null);
            React.useEffect(() => {
                if (!feedback)
                    return;
                const timer = window.setTimeout(() => setFeedback(null), 2000);
                return () => window.clearTimeout(timer);
            }, [feedback]);
            const [temporary, setTemporary] = React.useState(false);
            const dialog = React.useRef(null);
            const update = (next) => {
                setOptions(next);
                try {
                    localStorage.setItem(storageKey, JSON.stringify(next));
                    setTemporary(false);
                }
                catch {
                    setTemporary(true);
                }
            };
            const [, setLocaleTick] = React.useState(0);
            React.useEffect(() => {
                const timer = window.setInterval(() => setNow(new Date()), 1000);
                const unsubscribe = subscribeLocale(ctx, () => setLocaleTick((n) => n + 1));
                return () => {
                    unsubscribe();
                    window.clearInterval(timer);
                };
            }, []);
            const tag = localeTag(ctx);
            const h = React.createElement;
            const t = (key) => translate(ctx, tag, key);
            const clock = (hh, mm) => pad2(hh) + ':' + pad2(mm) +
                (options.seconds ? ':' + pad2(now.getSeconds()) : '');
            const time = clock(now.getHours(), now.getMinutes());
            const zone = timeZoneName();
            const detail = formatStamp(now) + (zone ? ' · ' + zone : '');
            const copy = async () => {
                try {
                    await navigator.clipboard.writeText(formatStamp(new Date()));
                    setFeedback({ label: 'copied' });
                }
                catch {
                    setFeedback({ label: 'failed' });
                }
            };
            return h(React.Fragment, null, h('button', {
                type: 'button', className: 'dsh-composer-clock-strip', title: detail,
                'aria-label': t('title') + ' ' + detail, 'aria-haspopup': 'dialog',
                onClick: () => { setFeedback(null); dialog.current?.showModal(); },
            }, h('svg', { width: 15, height: 15, viewBox: '0 0 24 24', strokeWidth: 1.8, stroke: 'currentColor',
                strokeLinecap: 'round', fill: 'none', 'aria-hidden': true }, h('circle', { cx: 12, cy: 12, r: 9 }), h('path', { d: 'M12 6v6l4 2' })), h('time', { className: 'dsh-composer-clock-time', dateTime: now.toISOString() }, time), options.layout === 'full' && h('span', { className: 'dsh-composer-clock-date' }, formatDate(now, tag, zone)), options.layout === 'dual' && h('span', null, '· UTC ' + clock(now.getUTCHours(), now.getUTCMinutes()))), h('dialog', { className: 'dsh-clock-options', ref: dialog, 'aria-label': t('settings'),
                onKeyDown: (e) => e.stopPropagation() }, h('header', null, h('strong', null, t('settings')), h('button', { type: 'button', 'aria-label': t('close'), onClick: () => dialog.current?.close() }, '×')), h('p', null, detail), h('label', null, t('layout'), h('select', {
                value: options.layout,
                onChange: (e) => update({ ...options, layout: e.target.value }),
            }, ...layouts.map(layout => h('option', { key: layout, value: layout }, t(layout))))), h('label', null, t('seconds'), h('input', {
                type: 'checkbox', checked: options.seconds,
                onChange: () => update({ ...options, seconds: !options.seconds }),
            })), temporary && h('p', { role: 'status' }, t('transient')), h('button', { type: 'button', className: 'clock-copy', onClick: copy }, t(feedback?.label || 'copy'))));
        }
        return {
            inject: ['slots', 'locale'],
            apply(ctx) {
                const cleanups = [];
                const own = (dispose) => {
                    if (typeof dispose === 'function')
                        cleanups.push(dispose);
                };
                // A locale failure must never keep the slot entry from registering.
                for (const id of Object.keys(DICTS)) {
                    try {
                        own(ctx.locale.register(NS, id, DICTS[id]));
                    }
                    catch {
                        // The panel falls back to the bundled dictionaries below.
                    }
                }
                own(registerStripStyles());
                own(ctx.slots.inject('conversation.composer.dock', () => ctx.slots.register({
                    name: 'conversation.composer.dock',
                    id: 'dsh-composer-clock',
                    order: 5,
                    label: () => {
                        try {
                            return translate(ctx, localeTag(ctx), 'title');
                        }
                        catch {
                            return 'Local time';
                        }
                    },
                }, () => ClockPanel(ctx))));
                let disposed = false;
                return () => {
                    if (disposed)
                        return;
                    disposed = true;
                    for (const dispose of cleanups) {
                        try {
                            dispose();
                        }
                        catch {
                            // Keep disposing the remaining resources.
                        }
                    }
                };
            },
        };
    },
});
