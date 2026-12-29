import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { ToastService } from '../shared/toast.service';
import { dom, flushPromises } from '../testing/dom';
import { CreateGroup } from './create-group';

const CREATED = {
  id: '7Qk3-ab9F2x',
  name: 'Spain trip',
  shareUrl: '/g/7Qk3-ab9F2x',
  createdAt: '2000-01-02T03:04:05Z',
};

describe('CreateGroup', () => {
  let fixture: ComponentFixture<CreateGroup>;
  let http: HttpTestingController;
  let page: ReturnType<typeof dom>;

  const submitButton = () => page.get<HTMLButtonElement>('create-submit');
  const url = `${location.origin}/g/7Qk3-ab9F2x`;

  async function create(name = 'Spain trip'): Promise<void> {
    await page.type('group-name-input', name);
    await page.click('create-submit');
  }

  async function createSuccessfully(): Promise<void> {
    await create();
    http.expectOne('/api/groups').flush(CREATED, { status: 201, statusText: 'Created' });
    await page.settle();
  }

  async function copy(clipboard: unknown): Promise<void> {
    vi.stubGlobal('navigator', { clipboard });
    await page.click('copy-link');
    await flushPromises();
  }

  beforeEach(async () => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([])],
    });
    http = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(CreateGroup);
    page = dom(fixture);
    await page.settle();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    http.verify();
  });

  it('C1: starts with an empty labelled field and no created panel', () => {
    const input = page.get<HTMLInputElement>('group-name-input');

    expect(input.value).toBe('');
    expect(input.closest('label')?.textContent).toContain('Group name');
    expect(page.find('share-link')).toBeNull();
    expect(page.find('create-error')).toBeNull();
  });

  it.each([
    ['C2: empty', ''],
    ['C3: spaces only', '   '],
  ])('%s name is blocked', async (_, name) => {
    await page.type('group-name-input', name);
    expect(submitButton().disabled).toBe(true);

    await page.pressEnter('group-name-input');

    http.expectNone('/api/groups');
    expect(page.text('create-error')).toBe('Enter a group name.');
  });

  it('C4: sends the trimmed name', async () => {
    await create('  Trip  ');

    const request = http.expectOne('/api/groups');
    expect(request.request.body).toEqual({ name: 'Trip' });
    request.flush(CREATED);
  });

  it('C5: accepts 100 characters and blocks 101', async () => {
    await page.type('group-name-input', 'a'.repeat(101));
    expect(submitButton().disabled).toBe(true);
    await page.pressEnter('group-name-input');
    http.expectNone('/api/groups');
    expect(page.text('create-error')).toContain('100');

    await create('a'.repeat(100));
    http.expectOne('/api/groups').flush(CREATED);
  });

  it('C6: sends one POST while the request is pending', async () => {
    await create();
    await page.pressEnter('group-name-input');

    expect(submitButton().disabled).toBe(true);
    http.expectOne('/api/groups').flush(CREATED);
  });

  it('C7: shows the created panel with an absolute link', async () => {
    await createSuccessfully();

    expect(fixture.nativeElement.textContent).toContain('“Spain trip” is ready');
    expect(page.text('share-link')).toBe(url);
    expect(page.find('copy-link')).not.toBeNull();
    expect(page.find('open-group')).not.toBeNull();
  });

  it('C8: copies the absolute link and confirms once copied', async () => {
    await createSuccessfully();
    let resolve!: () => void;
    const writeText = vi.fn(() => new Promise<void>((done) => (resolve = done)));
    const toast = TestBed.inject(ToastService);

    await copy({ writeText });
    expect(writeText).toHaveBeenCalledExactlyOnceWith(url);
    expect(toast.message()).toBeNull();

    resolve();
    await flushPromises();
    expect(toast.message()).toEqual({ text: 'Link copied to clipboard', tone: 'ok' });
  });

  it.each([
    ['rejects', { writeText: () => Promise.reject(new Error('denied')) }],
    ['is missing', undefined],
  ])('C9: reports a failure when the clipboard %s', async (_, clipboard) => {
    await createSuccessfully();

    await copy(clipboard);

    expect(TestBed.inject(ToastService).message()?.tone).toBe('error');
    expect(page.text('share-link')).toBe(url);
  });

  it('C10: opens the group', async () => {
    const navigate = vi.spyOn(TestBed.inject(Router), 'navigateByUrl').mockResolvedValue(true);
    await createSuccessfully();

    await page.click('open-group');

    expect(navigate.mock.calls[0][0].toString()).toBe('/g/7Qk3-ab9F2x');
  });

  it.each([400, 500, 0])(
    'C11: keeps the name after an error (%i) and can retry',
    async (status) => {
      await create();
      const request = http.expectOne('/api/groups');
      if (status) {
        request.flush({ status }, { status, statusText: 'Error' });
      } else {
        request.error(new ProgressEvent('error'));
      }
      await page.settle();

      expect(page.get('create-error').getAttribute('role')).toBe('alert');
      expect(page.get<HTMLInputElement>('group-name-input').value).toBe('Spain trip');
      expect(submitButton().disabled).toBe(false);

      await page.click('create-submit');
      http.expectOne('/api/groups').flush(CREATED);
    },
  );
});
