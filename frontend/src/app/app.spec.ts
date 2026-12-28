import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { App } from './app';

const STUB = { status: 'ok', service: 'split-expenses-backend', time: '2000-01-02T03:04:05Z' };

describe('App ping page', () => {
  let http: HttpTestingController;
  let fixture: ComponentFixture<App>;

  const text = (testId: string): string | undefined =>
    (fixture.nativeElement as HTMLElement)
      .querySelector(`[data-testid="${testId}"]`)
      ?.textContent?.trim();

  beforeEach(async () => {
    TestBed.configureTestingModule({
      imports: [App],
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    http = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(App);
    await fixture.whenStable();
  });

  afterEach(() => http.verify());

  it('U1: sends exactly one GET /api/ping on init', () => {
    expect(http.expectOne('/api/ping').request.method).toBe('GET');
  });

  it('U2: uses a relative URL without scheme, host or port', () => {
    expect(http.expectOne(() => true).request.url).toBe('/api/ping');
  });

  it('U3: shows only the heading before the response', () => {
    http.expectOne('/api/ping');

    expect(fixture.nativeElement.querySelector('h1')?.textContent).toContain('Split Expenses');
    expect(text('status')).toBeUndefined();
    expect(text('time')).toBeUndefined();
    expect(text('error')).toBeUndefined();
  });

  it('U4: renders status and time from the response', async () => {
    http.expectOne('/api/ping').flush(STUB);
    await fixture.whenStable();

    expect(text('status')).toBe('ok');
    expect(text('time')).toBe(STUB.time);
    expect(text('error')).toBeUndefined();
  });

  it('U5: renders whatever values the backend returns', async () => {
    http
      .expectOne('/api/ping')
      .flush({ ...STUB, status: 'degraded', time: '2011-12-13T14:15:16Z' });
    await fixture.whenStable();

    expect(text('status')).toBe('degraded');
    expect(text('time')).toBe('2011-12-13T14:15:16Z');
  });

  it('U6: shows an error on a 500 response', async () => {
    http.expectOne('/api/ping').flush('fail', { status: 500, statusText: 'Internal Server Error' });
    await fixture.whenStable();

    expect(text('error')).toBeTruthy();
    expect(text('status')).toBeUndefined();
    expect(text('time')).toBeUndefined();
  });

  it('U7: shows an error on a network failure', async () => {
    http.expectOne('/api/ping').error(new ProgressEvent('error'));
    await fixture.whenStable();

    expect(text('error')).toBeTruthy();
    expect(text('status')).toBeUndefined();
    expect(text('time')).toBeUndefined();
  });
});
