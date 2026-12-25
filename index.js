import { call, addr, API, KEY_URL, MemecoinApiError } from './lib/client.js';
import { usd, pct, num, short, ago, yes, table } from './lib/format.js';
export { API, KEY_URL, MemecoinApiError };
export const USAGE = 'Usage: pumpfun-creator-fees <wallet> [--json]';

/** Unclaimed creator fees for a wallet, from its curve and pool fee vaults. */
export const creatorFees = (wallet, o = {}) => call('/v1/memecoin/creator/' + addr(wallet, 'wallet') + '/rewards', o);

export function view(d) {
  return [
    'Wallet:      ' + d.wallet,
    'Unclaimed:   ' + num(d.unclaimed_sol, 4) + ' SOL (' + usd(d.unclaimed_usd) + ')',
    '  curve:     ' + num(d.curve_unclaimed_sol, 4) + ' SOL',
    '  PumpSwap:  ' + num(d.pool_unclaimed_sol, 4) + ' SOL',
    d.means ? '\n' + d.means : (d.unclaimed_sol === 0 ? '\nAll creator fees are claimed (nothing waiting).' : ''),
  ].join('\n').trimEnd();
}

export async function run(args) {
  if (!args._[0]) throw new Error(USAGE);
  const data = await creatorFees(args._[0]);
  return { data, text: view(data) };
}
