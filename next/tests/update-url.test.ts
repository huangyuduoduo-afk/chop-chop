/* Version pickup must not be answered by a cached index.html (legacy checkUpdate used ?v=<next>). */
import { updateUrl } from '../src/app/lifecycle';

describe('updateUrl', () => {
  it('builds a per-version URL and keeps the route', () => {
    expect(updateUrl('/chop-chop/', '6.1.2', '#record')).toBe('/chop-chop/?v=6.1.2#record');
    expect(updateUrl('/chop-chop/index.html', '6.1.2')).toBe('/chop-chop/index.html?v=6.1.2');
    expect(updateUrl('/', '6.2.0 beta')).toBe('/?v=6.2.0%20beta');
  });
});
