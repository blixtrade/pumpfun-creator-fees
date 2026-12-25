import { call, addr, API, KEY_URL, MemecoinApiError } from './lib/client.js';
import { usd, pct, num, short, ago, yes, table } from './lib/format.js';
export { API, KEY_URL, MemecoinApiError };
export const USAGE = 'Usage: pumpfun-creator-fees <wallet> [--json | --csv]';

/** Unclaimed creator fees for a wallet, from its curve and pool fee vaults. */
export const creatorFees = (wallet, o = {}) => call('/v1/memecoin/creator/' + addr(wallet, 'wallet') + '/rewards', o);

export function view(d) {
  return [
    'Wallet:      ' + d.wallet,
    'Unclaimed:   ' + num(d.unclaimed_sol, 4) + ' SOL (' + usd(d.unclaimed_usd) + ')',
    '  curve:     ' + num(d.curve_unclaimed_sol, 4) + ' SOL',
    '  PumpSwap:  ' + num(d.pool_unclaimed_sol, 4) + ' SOL',
    d.means ? '\n' + d.means : '',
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
  if (!args._[0]) throw new Error(USAGE);
  const data = await creatorFees(args._[0]);
  return { data, text: view(data) };
}
