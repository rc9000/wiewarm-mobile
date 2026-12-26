import { poolStatus } from './pool-status.util';

describe('poolStatus', () => {
  const now = new Date().toISOString();
  const old = '2020-09-17 12:00:00';

  it('zeigt «geöffnet» nur mit aktueller Messung', () => {
    expect(poolStatus({ status: 'geöffnet', date: now })).toBe('geöffnet');
    expect(poolStatus({ status: 'geöffnet', date: old })).toBeNull();
  });

  it('zeigt «geschlossen» auch mit alter Messung', () => {
    expect(poolStatus({ status: 'geschlossen', date: old })).toBe('geschlossen');
  });

  it('liefert null ohne Status', () => {
    expect(poolStatus({ status: '', date: now })).toBeNull();
  });
});
