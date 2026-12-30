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
  repo: 'Prolyxo/seed',
  contactEmail: '',
  donations: Object.freeze({
    paypal: '',
    revolut: '',
    crypto: Object.freeze([]),
  }),
});
