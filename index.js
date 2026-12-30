import { call, addr, API, KEY_URL, MemecoinApiError } from './lib/client.js';
import { usd, pct, num, short, ago, yes, table } from './lib/format.js';
export { API, KEY_URL, MemecoinApiError };
export const USAGE = 'Usage: pumpfun-creator-fees <wallet> [--json | --csv] [--exit-code] [--min-sol <n>]';

/** Unclaimed creator fees for a wallet, from its curve and pool fee vaults. */
export const creatorFees = (wallet, o = {}) => call('/v1/memecoin/creator/' + addr(wallet, 'wallet') + '/rewards', o);

const sol = (value) => Number.isFinite(value) ? num(value, 4) : '-';

export function view(d) {
  return [
    'Wallet:      ' + (d?.wallet || '-'),
    'Unclaimed:   ' + sol(d?.unclaimed_sol) + ' SOL (' + (Number.isFinite(d?.unclaimed_usd) ? usd(d.unclaimed_usd) : '-') + ')',
    '  curve:     ' + sol(d?.curve_unclaimed_sol) + ' SOL',
    '  PumpSwap:  ' + sol(d?.pool_unclaimed_sol) + ' SOL',
    d?.means ? '\n' + d.means : (d?.unclaimed_sol === 0 ? '\nAll creator fees are claimed (nothing waiting).' : ''),
  ].join('\n').trimEnd();
}

function csvCell(v) {
  if (v == null) return '';
  const s = String(v);
  return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

export function csv(d) {
  const header = 'wallet,unclaimed_sol,unclaimed_usd,curve_unclaimed_sol,pool_unclaimed_sol';
  const rows = Array.isArray(d) ? d : Array.isArray(d?.wallets) ? d.wallets : [d];
  const lines = rows.map((r) => [
    r?.wallet,
    r?.unclaimed_sol,
    r?.unclaimed_usd,
    r?.curve_unclaimed_sol,
    r?.pool_unclaimed_sol,
  ].map(csvCell).join(','));
  return [header, ...lines].join('\n');
}

export async function run(args) {
  if (args.json && args.csv) throw new Error('Choose either --json or --csv, not both.');
  if (!args._[0]) throw new Error(USAGE);
  const rawMinimum = args['min-sol'];
  const minimum = rawMinimum === undefined ? 0 : Number(rawMinimum);
  if (rawMinimum === true || (typeof rawMinimum === 'string' && rawMinimum.trim() === '') || !Number.isFinite(minimum) || minimum < 0) {
    throw new Error('--min-sol must be a finite non-negative number');
  }
  const data = await creatorFees(args._[0]);
  return { data, text: view(data), exitCode: args['exit-code'] && (data.unclaimed_sol || 0) > minimum ? 2 : 0 };
}
