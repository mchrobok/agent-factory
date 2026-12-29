import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { RouterTestingHarness } from '@angular/router/testing';
import { App } from './app';
import { appConfig } from './app.config';
import { CreateGroup } from './create-group/create-group';
import { GroupView } from './group-view/group-view';
import { ToastService } from './shared/toast.service';

describe('app', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [...appConfig.providers, provideHttpClientTesting()],
    });
  });

  afterEach(() => TestBed.inject(HttpTestingController).verify());

  it('R1: routes / to CreateGroup', async () => {
    const harness = await RouterTestingHarness.create();

    await expect(harness.navigateByUrl('/', CreateGroup)).resolves.toBeInstanceOf(CreateGroup);
  });

  it('R2, R3: binds the route id of /g/:id to GroupView', async () => {
    const harness = await RouterTestingHarness.create();

    const view = await harness.navigateByUrl('/g/abc', GroupView);
    await harness.fixture.whenStable();

    expect(view.id()).toBe('abc');
    TestBed.inject(HttpTestingController).expectOne('/api/groups/abc');
  });

  it('redirects an unknown path to CreateGroup', async () => {
    const harness = await RouterTestingHarness.create();

    await expect(harness.navigateByUrl('/x', CreateGroup)).resolves.toBeInstanceOf(CreateGroup);
  });

  it('X6: announces toasts in a status region and clears them', async () => {
    vi.useFakeTimers();
    try {
      const fixture = TestBed.createComponent(App);
      const toast = () => fixture.nativeElement.querySelector('[data-testid="toast"]');

      TestBed.inject(ToastService).success('Saved');
      TestBed.tick();
      expect(toast().getAttribute('role')).toBe('status');
      expect(toast().textContent.trim()).toBe('Saved');

      await vi.advanceTimersByTimeAsync(2500);
      TestBed.tick();
      expect(toast().textContent.trim()).toBe('');
    } finally {
      vi.useRealTimers();
    }
  });
});
