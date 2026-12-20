import { marketStyles } from './client-market-styles.js'

/** Scope theme and geometry to the DSH slot. Host wallpaper may be translucent. */
export const CSS = `
.bq-viewport {
  --bq-fg: var(--dsw-alias-label-primary, CanvasText);
  --bq-bg: var(--dsw-alias-bg-base, Canvas);
  --bq-card: var(--dsw-alias-bg-layer-1, Canvas);
  --bq-accent: var(--dsw-alias-brand-primary, Highlight);
  --bq-muted: color-mix(in srgb, var(--bq-fg) 72%, transparent);
  --bq-line: color-mix(in srgb, var(--bq-fg) 14%, transparent);
  --bq-edge: color-mix(in srgb, var(--bq-fg) 25%, transparent);
  --bq-soft: color-mix(in srgb, var(--bq-fg) 5%, transparent);
  --bq-hover: color-mix(in srgb, var(--bq-accent) 9%, transparent);
  --bq-danger: color-mix(in srgb, var(--dsw-alias-state-error-primary, #d52d50) 70%, var(--bq-fg));
  --bq-positive: color-mix(in srgb, var(--dsw-alias-state-success-primary, #009c7c) 72%, var(--bq-fg));
  --bq-warn: color-mix(in srgb, var(--dsw-alias-state-warn-primary, #cd8910) 56%, var(--bq-fg));
  flex: 1 1 auto; min-height: 0; min-width: 0; height: 100%; overflow-y: auto; scrollbar-gutter: stable;
  container: bybit / inline-size; scroll-padding-block: calc(var(--dsh-frame-top-clearance, 16px) + 12px) 20px;
  background-color: var(--bq-bg);
  background-image: linear-gradient(var(--bq-card),var(--bq-card));
}
.bq-viewport:focus-visible { outline: 2px solid var(--bq-accent); outline-offset: -2px; }
.bq-viewport::-webkit-scrollbar { width: 10px; }
.bq-viewport::-webkit-scrollbar-thumb { background: var(--bq-edge); border: 2px solid transparent; background-clip: padding-box; border-radius: 10px; }
.bq-viewport::-webkit-scrollbar-thumb:hover { background-color: var(--bq-muted); }
.bq-root, .bq-root *, .bq-root *::before, .bq-root *::after { box-sizing: border-box; }
.bq-root {
  --bq-gap: 16px; --bq-inset: 20px;
  padding: calc(var(--dsh-frame-top-clearance, 16px) + 16px) clamp(20px, 3cqi, 40px) 40px;
  width: 100%; min-width: 0; max-width: 1280px; margin: 0 auto; color: var(--bq-fg);
  font-size: 13px; line-height: 1.5; overflow-wrap: anywhere;
  display: flex; flex-direction: column; gap: var(--bq-gap);
}
.bq-root :where(h1,h2,h3,p,ul,dl,dd,pre,form) { margin: 0; }
.bq-root :where(button,select,input,summary,a,svg,[tabindex]):focus-visible {
  outline: 2px solid var(--bq-accent); outline-offset: 3px;
}
.bq-root :where(button,select,input,summary) { font: inherit; color: inherit; max-width: 100%; min-width: 0; }
.bq-root :where(button,select,summary) { cursor: pointer; }
.bq-root :where(button,input,select):disabled, .bq-root [aria-disabled="true"] { opacity: .58; cursor: default; }
.bq-root a { color: var(--bq-accent); text-underline-offset: 3px; }
.bq-head, .bq-account-head { display: flex; justify-content: space-between; align-items: center; gap: 12px; flex-wrap: wrap; }
.bq-head { display: grid; grid-template-columns: minmax(0,1fr) auto auto; }
.bq-title { font-size: 22px; line-height: 1.35; font-weight: 650; letter-spacing: -.02em; }
.bq-sub { margin-top: 4px; color: var(--bq-muted); font-size: 12px; }
.bq-badges { display: flex; gap: 8px; flex-wrap: wrap; align-items: center; }
.bq-badge { font-size: 12px; padding: 4px 9px; border-radius: 7px; background: var(--bq-soft); color: var(--bq-muted); }
.bq-badge-good { color: var(--bq-positive); }
.bq-badge-warn { color: var(--bq-warn); background: color-mix(in srgb, var(--dsw-alias-state-warn-primary, orange) 12%, transparent); }
.bq-badge:first-child { font-weight: 600; }
.bq-badge:first-child::before { content: ''; display: inline-block; width: 6px; height: 6px; border-radius: 50%; margin: 0 7px 2px 0; background: currentColor; }
.bq-button, .bq-input {
  color: var(--bq-fg); background: var(--bq-card); border: 1px solid var(--bq-edge);
  border-radius: 8px; min-height: 36px; padding: 7px 12px; line-height: 1.5; font-size: 13px;
}
.bq-button { font-weight: 500; }
.bq-button:not(:disabled,[aria-disabled="true"]):hover, .bq-root summary:hover { background-color: var(--bq-hover); }
.bq-root button:not(:disabled,[aria-disabled="true"]):active { background-color: var(--bq-line); }
.bq-refresh { display: inline-flex; align-items: center; justify-content: center; gap: 6px; min-width: 94px; }
.bq-nav-links { display: flex; align-items: center; justify-content: space-between; gap: 2px; }
.bq-nav { padding-block: 6px; border-block: 1px solid var(--bq-line); }
.bq-nav-links button, .bq-top {
  display: inline-flex; align-items: center; justify-content: center; gap: 7px; font-size: 13px;
  font-weight: 500; min-height: 34px; padding: 6px 9px; color: var(--bq-muted);
  background: transparent; border: 0; border-radius: 7px;
}
.bq-nav-links button:hover, .bq-top:hover { color: var(--bq-fg); background: var(--bq-hover); }
.bq-nav > select { display: none; }
.bq-top { align-self: center; }
.bq-field { display: flex; flex-direction: column; min-width: 0; gap: 6px; max-width: 100%; }
.bq-label, .bq-meta-label, .bq-hint { color: var(--bq-muted); font-size: 12px; }
.bq-input { width: 158px; padding-inline: 10px; }
.bq-input[aria-invalid="true"] { border-color: var(--bq-danger); }
.bq-card, .bq-system-details {
  min-width: 0; background-color: var(--bq-card); border: 1px solid var(--bq-line);
  border-radius: 14px; padding: var(--bq-inset);
}
.bq-card-title { font-size: 15px; font-weight: 600; display: flex; flex-wrap: wrap; align-items: center; gap: 4px 10px; }
.bq-card-title span { color: var(--bq-muted); font-weight: 400; font-size: 12px; }
.bq-card > :where(* + *), .bq-account-table > :where(* + *), .bq-instrument-watchlist > :where(* + *) { margin-top: 12px; }
.bq-root > details { padding: 0; }
.bq-root > details[open] { padding: 0 var(--bq-inset) var(--bq-inset); }
.bq-root > details > summary {
  display: flex; align-items: center; justify-content: space-between; gap: 10px; list-style: none;
  font-weight: 600; font-size: 14px; padding: 15px var(--bq-inset); border-radius: 13px;
}
.bq-root > details > summary::-webkit-details-marker { display: none; }
.bq-root > details > summary::after { content: ''; width: 8px; height: 8px; flex: none; border-right: 1.6px solid currentColor; border-bottom: 1.6px solid currentColor; transform: rotate(45deg); margin: -4px 4px 0 auto; }
.bq-root > details[open] > summary { margin-inline: calc(-1 * var(--bq-inset)); width: calc(100% + 2 * var(--bq-inset)); max-width: none; border-bottom: 1px solid var(--bq-line); border-radius: 13px 13px 0 0; }
.bq-root > details[open] > summary::after { transform: rotate(225deg); margin-block: 4px 0; }
.bq-root details details > summary { font-weight: 550; padding: 8px 0; border-radius: 5px; }
.bq-system-details > .bq-card { margin-top: var(--bq-gap); }
.bq-system-details .bq-readiness-grid { margin-top: 12px; }
.bq-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(380px, 100%), 1fr)); gap: var(--bq-gap); }
.bq-fills-title { font-size: 13px; font-weight: 550; margin: 16px 0 8px; }
.bq-ai .bq-account-scroll { margin-top: 14px; }
.bq-kv, .bq-readiness-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(108px, 100%), 1fr)); gap: 14px; }
.bq-readiness-grid { grid-template-columns: repeat(auto-fit, minmax(min(172px, 100%), 1fr)); }
.bq-kv-item, .bq-readiness-grid > div { display: flex; flex-direction: column; gap: 3px; min-width: 0; }
.bq-account-values { grid-template-columns: repeat(auto-fit, minmax(min(142px, 100%), 1fr)); }
.bq-kv { margin-bottom: 12px; font-variant-numeric: tabular-nums; }
.bq-table { width: 100%; border-collapse: collapse; font-variant-numeric: tabular-nums; }
.bq-table :is(th,td) { text-align: left; padding: 9px 10px; border-bottom: 1px solid var(--bq-line); }
.bq-table th { font-weight: 550; font-size: 12px; color: var(--bq-muted); background: var(--bq-soft); }
.bq-table tr:last-child td { border-bottom: 0; }
.bq-table .bq-num { text-align: right; }
.bq-table tr[data-selected="true"] { background: var(--bq-hover); }
.bq-instruments td label { cursor: pointer; display: inline-flex; gap: 7px; align-items: center; min-height: 32px; }
.bq-instruments input[type="checkbox"] { accent-color: var(--bq-accent); }
.bq-account-table h3 { font-size: 13px; margin-top: 16px; }
.bq-account-scroll { min-width: 0; max-width: 100%; overflow-x: auto; overscroll-behavior-x: contain; }
.bq-account-scroll .bq-table { overflow-wrap: normal; }
.bq-account-scroll :is(th,td) { white-space: nowrap; }
.bq-account-id { display: block; min-width: 12ch; max-width: 20ch; white-space: normal; overflow-wrap: anywhere; }
.bq-empty { color: var(--bq-muted); font-size: 13px; padding: 6px 0; }
.bq-error { border: 1px solid var(--bq-danger); border-radius: 10px; padding: 12px 16px; }
.bq-error-title, .bq-down, .bq-symbol-invalid { color: var(--bq-danger); }
.bq-error-title { font-weight: 600; margin-bottom: 4px; }
.bq-error .bq-hint, .bq-ai-thesis { margin-top: 6px; }
.bq-up { color: var(--bq-positive); }
.bq-ai-last, .bq-instrument-watchlist, .bq-repository-evidence { margin-top: 16px; padding-top: 16px; border-top: 1px solid var(--bq-line); }
.bq-ai-thesis { color: var(--bq-muted); font-size: 13px; max-width: 80ch; }
.bq-spark { display: block; width: 100%; height: 40px; margin-top: 6px; }
.bq-instrument-filters, .bq-instrument-pages, .bq-research-form, .bq-oauth-actions { display: flex; align-items: end; gap: 12px; flex-wrap: wrap; }
.bq-instrument-pages, .bq-oauth-actions { align-items: center; }
.bq-instrument-tags, .bq-repository-files { display: flex; flex-wrap: wrap; gap: 8px; list-style: none; padding: 0; }
.bq-instrument-tags li { display: flex; align-items: center; gap: 6px; padding: 4px 8px; border: 1px solid var(--bq-line); border-radius: 8px; }
.bq-instrument-status:focus { outline-offset: 1px; }
.bq-strategy-center select { width: min(420px, 100%); }
.bq-strategy-center details, .bq-repository-choices { margin: 12px 0; }
.bq-research-identity { overflow-wrap: anywhere; }
.bq-research > .bq-research-form .bq-input, .bq-settings .bq-input { width: min(40ch, 100%); }
.bq-oauth > div > :is(.bq-research-form,.bq-oauth-actions), .bq-settings > div > p + button { margin-top: 10px; }
.bq-risk .bq-research-form select { width: auto; max-width: 100%; }
.bq-oauth > :is(button,a) + :is(button,a), .bq-settings .bq-account-table > button + button { margin-inline-start: 8px; }
.bq-oauth > :is(button,a) { display: inline-flex; align-items: center; min-height: 36px; }
.bq-repository-evidence { min-width: 0; }
.bq-repository-evidence .bq-field { margin-bottom: 10px; }
.bq-repository-evidence .bq-input { width: 100%; }
.bq-repository-selectors { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(220px, 100%), 1fr)); gap: 12px; }
.bq-repository-proof { min-width: 0; margin: 8px 0; padding: 10px; border: 1px solid var(--bq-line); border-radius: 8px; }
.bq-repository-fact { display: flex; flex-direction: column; gap: 2px; margin: 8px 0; min-width: 0; }
.bq-repository-evidence code, .bq-repository-evidence a { white-space: normal; overflow-wrap: anywhere; }
.bq-repository-excerpt { white-space: pre-wrap; overflow-wrap: anywhere; max-height: 360px; overflow: auto; }
.bq-repository-files button { text-align: left; }
.bq-research-roles { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(235px, 100%), 1fr)); gap: 10px; list-style: none; padding: 0; }
.bq-research-roles li { padding: 12px; border: 1px solid var(--bq-line); border-radius: 8px; }
.bq-research-roles p { margin-top: 6px; }
@container bybit (max-width: 980px) {
  .bq-head { grid-template-columns: minmax(0,1fr) auto; }
  .bq-refresh { grid-area: 1 / 2; }
  .bq-badges { grid-column: 1 / -1; }
}
@container bybit (max-width: 840px) {
  .bq-root { --bq-gap: 12px; --bq-inset: 16px; }
  .bq-nav { padding: 0; border: 0; }
  .bq-nav-links { display: none; }
  .bq-nav > select { display: block; width: 100%; }
}
@container bybit (max-width: 560px) {
  .bq-root { --bq-inset: 14px; padding: calc(var(--dsh-frame-top-clearance, 16px) + 8px) 12px 32px; }
  .bq-title { font-size: 19px; }
  .bq-refresh { min-width: 0; }
  .bq-sub { display: none; }
  .bq-button, .bq-input { min-height: 40px; }
  .bq-badges { gap: 6px; }
  .bq-badge { font-size: 11px; }
  .bq-root > details > summary { padding-block: 13px; }
  .bq-system-details[open] > .bq-card { padding-inline: 12px; }
  .bq-grid { grid-template-columns: minmax(0,1fr); }
}
${marketStyles}
`
