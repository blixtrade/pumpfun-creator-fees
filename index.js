import { call, addr, API, KEY_URL, MemecoinApiError } from './lib/client.js';
import { usd, pct, num, short, ago, yes, table } from './lib/format.js';
export { API, KEY_URL, MemecoinApiError };
export const USAGE = 'Usage: pumpfun-creator-fees <wallet> [wallet ...] [--json]';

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

export async function run(args) {
  if (!args._[0]) throw new Error(USAGE);
  const wallets = [...new Set(args._)];
  for (const wallet of wallets) addr(wallet, 'wallet');
  const rows = await Promise.all(wallets.map(wallet => creatorFees(wallet)));
  if (rows.length === 1) return { data: rows[0], text: view(rows[0]) };
  const totalSol = rows.reduce((sum, row) => sum + Number(row.unclaimed_sol || 0), 0);
  const totalUsd = rows.reduce((sum, row) => sum + Number(row.unclaimed_usd || 0), 0);
  const text = table(rows, [
    ['Wallet', row => row.wallet],
    ['Unclaimed SOL', row => num(row.unclaimed_sol, 4)],
    ['Unclaimed USD', row => usd(row.unclaimed_usd)],
  ]) + '\n\nTotal unclaimed: ' + num(totalSol, 4) + ' SOL (' + usd(totalUsd) + ')';
  return { data: rows, text };
}
