/**
 * Central site configuration.
 * Empty values are hidden automatically in the UI.
 *
 * Examples:
 *   contactEmail: 'hello@example.org',
 *   donations: {
 *     paypal: 'https://paypal.me/yourhandle',
 *     revolut: 'https://revolut.me/yourhandle',
 *     crypto: [
 *       { label: 'TON', address: 'UQ...', uri: 'ton://transfer/UQ...' },
 *       { label: 'BTC', address: 'bc1q...', uri: 'bitcoin:bc1q...' },
 *       { label: 'ETH', address: '0x...', uri: 'ethereum:0x...' },
 *     ],
 *   }
 */
export const SITE_CONFIG = Object.freeze({
  // 'auto' picks GitLab on *.gitlab.io and GitHub on *.github.io.
  forge: 'auto',
  repo: 'Prolyxo/seed',
  gitlabRepo: 'Prolyxo/seed',
  contactEmail: '',
  donations: Object.freeze({
    paypal: 'https://www.paypal.me/inertie00',
    paypalQr: './data/qr/paypal.jpg',
    revolut: 'https://revolut.me/volutt',
    revolutQr: './data/qr/revolut.jpg',
    crypto: Object.freeze([
      Object.freeze({
        label: 'TON',
        address: 'UQBi8SgQPLHL8bVQjPNU_XdkvuIO8z7CaPPs06081hFwO_pY',
        uri: 'ton://transfer/UQBi8SgQPLHL8bVQjPNU_XdkvuIO8z7CaPPs06081hFwO_pY',
      }),
      Object.freeze({
        label: 'ETH',
        address: '0x589e18C908FF8c21F65A5A8742Ed609BccCdd7fd',
        uri: 'ethereum:0x589e18C908FF8c21F65A5A8742Ed609BccCdd7fd',
      }),
      Object.freeze({
        label: 'BSC / BNB',
        address: '0x589e18C908FF8c21F65A5A8742Ed609BccCdd7fd',
        uri: '0x589e18C908FF8c21F65A5A8742Ed609BccCdd7fd',
      }),
      Object.freeze({
        label: 'SOL',
        address: 'CUEPxWR8zi4vvzMtb6ugp13WMAD39gScoNeWU1Esc3eX',
        uri: 'solana:CUEPxWR8zi4vvzMtb6ugp13WMAD39gScoNeWU1Esc3eX',
      }),
      Object.freeze({
        label: 'BTC',
        address: 'bc1qlj7fpx2yq5kpfw374dxtusfn6h23y0c9f0ysv3',
        uri: 'bitcoin:bc1qlj7fpx2yq5kpfw374dxtusfn6h23y0c9f0ysv3',
      }),
    ]),
  }),
});
