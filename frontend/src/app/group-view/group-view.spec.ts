import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { WritableSignal, inputBinding, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { Person } from '../group-api.service';
import { ToastService } from '../shared/toast.service';
import { dom, flushPromises } from '../testing/dom';
import { GroupView } from './group-view';

const ID = '7Qk3-ab9F2xLmNpQrStUvWx';
const AT = '2000-01-02T03:04:05Z';
const person = (id: number, name: string): Person => ({ id, name, createdAt: AT });
const AVA = person(1, 'Ava');
const MARIA = person(2, 'Maria');
const group = (people: Person[], id = ID, name = 'Spain trip') => ({
  id,
  name,
  createdAt: AT,
  people,
});
const PEOPLE_URL = `/api/groups/${ID}/people`;

describe('GroupView', () => {
  let fixture: ComponentFixture<GroupView>;
  let http: HttpTestingController;
  let page: ReturnType<typeof dom>;
  let id: WritableSignal<string>;

  const names = () => page.all('person-name').map((e) => e.textContent?.trim());
  const badges = () => page.all('person-row').map((r) => !!r.querySelector('.dup'));
  const toast = () => TestBed.inject(ToastService).message();
  const addInput = () => page.get<HTMLInputElement>('add-input');
  const renameInput = () => page.get<HTMLInputElement>('rename-input');
  const fail = { status: 500, statusText: 'Error' };
  const missing = { status: 404, statusText: 'Not Found' };
  const noContent = { status: 204, statusText: 'No Content' };

  async function render(): Promise<void> {
    fixture = TestBed.createComponent(GroupView, { bindings: [inputBinding('id', id)] });
    page = dom(fixture);
    await page.settle();
  }

  async function load(...people: Person[]): Promise<void> {
    await render();
    http.expectOne(`/api/groups/${ID}`).flush(group(people));
    await page.settle();
  }

  async function add(name: string): Promise<void> {
    await page.type('add-input', name);
    await page.click('add-submit');
  }

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([])],
    });
    http = TestBed.inject(HttpTestingController);
    id = signal(ID);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    http.verify();
  });

  describe('load', () => {
    it('G1: shows only the loading state before the response', async () => {
      await render();

      expect(page.find('loading')).not.toBeNull();
      expect(page.find('empty-state')).toBeNull();
      expect(page.find('not-found')).toBeNull();
      http.expectOne(`/api/groups/${ID}`).flush(group([]));
    });

    it('G2: shows name, link, people in server order and the count', async () => {
      await load(MARIA, AVA);

      expect(page.text('group-title')).toBe('Spain trip');
      expect(page.text('share-link')).toBe(`${location.origin}/g/${ID}`);
      expect(names()).toEqual(['Maria', 'Ava']);
      expect(
        page.all('person-row').map((r) => r.querySelector('.avatar')?.textContent?.trim()),
      ).toEqual(['M', 'A']);
      expect(page.text('people-count')).toBe('2');
      expect(page.find('loading')).toBeNull();
    });

    it('G3: shows the empty state', async () => {
      await load();

      expect(page.find('empty-state')).not.toBeNull();
      expect(page.find('add-input')).not.toBeNull();
      expect(page.text('people-count')).toBe('0');
    });

    it('G4: shows "group not found" on 404', async () => {
      await render();
      http.expectOne(`/api/groups/${ID}`).flush({ status: 404 }, missing);
      await page.settle();

      expect(page.find('not-found')).not.toBeNull();
      expect(page.find('add-input')).toBeNull();
      expect(page.find('share-link')).toBeNull();
    });

    it.each([500, 0])('G5: shows a load error on %i', async (status) => {
      await render();
      const request = http.expectOne(`/api/groups/${ID}`);
      if (status) {
        request.flush('fail', fail);
      } else {
        request.error(new ProgressEvent('error'));
      }
      await page.settle();

      expect(page.find('load-error')).not.toBeNull();
      expect(page.find('not-found')).toBeNull();
    });

    it('G6: reloads for a new id and drops the old state', async () => {
      await load(AVA);
      await page.click('remove-button');

      id.set('other');
      await page.settle();

      expect(page.find('confirm-dialog')).toBeNull();
      expect(page.find('person-row')).toBeNull();
      http.expectOne('/api/groups/other').flush(group([MARIA], 'other', 'Poker'));
      await page.settle();
      expect(names()).toEqual(['Maria']);
    });

    it('G6: cancels a late response for the previous id', async () => {
      await render();
      const first = http.expectOne(`/api/groups/${ID}`);

      id.set('other');
      await page.settle();

      expect(first.cancelled).toBe(true);
      http.expectOne('/api/groups/other').flush(group([], 'other', 'Poker'));
      await page.settle();
      expect(page.text('group-title')).toBe('Poker');
    });

    it('G7: renders names as text', async () => {
      const markup = '<img src=x onerror=alert(1)>';
      await load(person(1, markup));

      expect(names()).toEqual([markup]);
      expect(fixture.nativeElement.querySelector('img')).toBeNull();
    });

    it('G8: copies the link from the header', async () => {
      await load();
      const writeText = vi.fn().mockResolvedValue(undefined);
      vi.stubGlobal('navigator', { clipboard: { writeText } });

      await page.click('copy-link');
      await flushPromises();

      expect(writeText).toHaveBeenCalledExactlyOnceWith(`${location.origin}/g/${ID}`);
      expect(toast()?.text).toBe('Link copied to clipboard');
    });
  });

  describe('add', () => {
    it('A1, A4, A6: adds the trimmed name, clears and keeps focus', async () => {
      await load();
      await add('  Ava  ');

      const request = http.expectOne(PEOPLE_URL);
      expect(request.request.body).toEqual({ name: 'Ava' });
      request.flush(AVA);
      await page.settle();

      expect(names()).toEqual(['Ava']);
      expect(page.find('empty-state')).toBeNull();
      expect(page.text('people-count')).toBe('1');
      expect(addInput().value).toBe('');
      expect(document.activeElement).toBe(addInput());
      expect(toast()?.text).toBe('“Ava” added');
    });

    it('A2, A5: Enter adds once while pending', async () => {
      await load();
      await page.type('add-input', 'Ava');

      await page.pressEnter('add-input');
      await page.pressEnter('add-input');

      http.expectOne(PEOPLE_URL).flush(AVA);
    });

    it.each(['', '   '])('A3: rejects a blank name "%s" with a hint', async (name) => {
      await load();
      await add(name);

      http.expectNone(PEOPLE_URL);
      expect(page.text('add-hint')).toBe('Enter a name first.');
    });

    it.each([400, 500])('A7: keeps the typed text on %i', async (status) => {
      await load();
      await add('Ava');

      http.expectOne(PEOPLE_URL).flush({ status }, { status, statusText: 'Error' });
      await page.settle();

      expect(page.find('person-row')).toBeNull();
      expect(addInput().value).toBe('Ava');
      expect(page.get('add-hint').getAttribute('role')).toBe('alert');
    });

    it('A8, B2: adds a duplicate with a soft note and badges both', async () => {
      await load(AVA);
      expect(badges()).toEqual([false]);

      await add('ava');
      http.expectOne(PEOPLE_URL).flush(person(3, 'ava'));
      await page.settle();

      expect(badges()).toEqual([true, true]);
      expect(page.text('add-note')).toContain('already someone called “ava”');

      await page.click('remove-button');
      await page.click('confirm-ok');
      http.expectOne(`${PEOPLE_URL}/1`).flush(null, noContent);
      await page.settle();
      expect(page.text('add-note')).toBe('');
    });

    it('A9: drops a pending add when the group changes', async () => {
      await load();
      await add('Ava');
      const pending = http.expectOne(PEOPLE_URL);

      id.set('other');
      await page.settle();

      expect(pending.cancelled).toBe(true);
      expect(toast()).toBeNull();
      http.expectOne('/api/groups/other').flush(group([], 'other', 'Poker'));
    });
  });

  describe('rename', () => {
    const url = `${PEOPLE_URL}/1`;

    async function startRename(name?: string): Promise<void> {
      await load(AVA, MARIA);
      await page.click('rename-button');
      if (name !== undefined) {
        await page.type('rename-input', name);
      }
    }

    it('N1: edits one row, focused and selected', async () => {
      await startRename();

      expect(renameInput().value).toBe('Ava');
      expect(document.activeElement).toBe(renameInput());
      expect([renameInput().selectionStart, renameInput().selectionEnd]).toEqual([0, 3]);

      await page.click('rename-button'); // the only one left belongs to Maria
      expect(page.all('rename-input')).toHaveLength(1);
      expect(renameInput().value).toBe('Maria');
    });

    it.each(['click', 'enter'])('N2, X5: saves by %s in place', async (how) => {
      await startRename('  Eva  ');

      await (how === 'click' ? page.click('rename-save') : page.pressEnter('rename-input'));
      const request = http.expectOne(url);
      expect(request.request.method).toBe('PATCH');
      expect(request.request.body).toEqual({ name: 'Eva' });
      request.flush(person(1, 'Eva'));
      await page.settle();

      expect(names()).toEqual(['Eva', 'Maria']);
      expect(toast()?.text).toBe('Name updated');
      expect(document.activeElement).toBe(page.get('rename-button'));
    });

    it.each(['click', 'escape'])('N3, X5: cancels by %s', async (how) => {
      await startRename('Eva');

      await (how === 'click'
        ? page.click('rename-cancel')
        : page.keydown('rename-input', 'Escape'));

      expect(names()).toEqual(['Ava', 'Maria']);
      expect(document.activeElement).toBe(page.get('rename-button'));
    });

    it('N4: rejects a blank name and stays in edit', async () => {
      await startRename('   ');
      await page.click('rename-save');

      http.expectNone(url);
      expect(page.text('rename-error')).toBe('Enter a name first.');
      expect(page.find('rename-input')).not.toBeNull();
    });

    it.each([400, 500])('N5: keeps the editor text on %i', async (status) => {
      await startRename('Eva');
      await page.click('rename-save');

      http.expectOne(url).flush({ status }, { status, statusText: 'Error' });
      await page.settle();

      expect(renameInput().value).toBe('Eva');
      expect(page.find('rename-error')).not.toBeNull();
      await page.click('rename-cancel');
      expect(names()).toEqual(['Ava', 'Maria']);
    });

    it('N6: reloads the list on 404', async () => {
      await startRename('Eva');
      await page.click('rename-save');

      http.expectOne(url).flush({ status: 404 }, missing);
      http.expectOne(PEOPLE_URL).flush([MARIA]);
      await page.settle();

      expect(names()).toEqual(['Maria']);
      expect(page.find('rename-input')).toBeNull();
      expect(toast()?.tone).toBe('error');
    });

    it('B3: badges follow a rename to a match and away', async () => {
      await load(AVA, MARIA);

      for (const [name, expected] of [
        ['maria', true],
        ['Noor', false],
      ] as const) {
        await page.click('rename-button');
        await page.type('rename-input', name);
        await page.click('rename-save');
        http.expectOne(url).flush(person(1, name));
        await page.settle();

        expect(badges()).toEqual([expected, expected]);
      }
    });
  });

  describe('remove', () => {
    const url = `${PEOPLE_URL}/1`;

    async function confirmRemove(...people: Person[]): Promise<void> {
      await load(...people);
      await page.click('remove-button');
      await page.click('confirm-ok');
    }

    it('D1: asks first', async () => {
      await load(AVA);
      await page.click('remove-button');

      expect(page.text('confirm-dialog')).toContain('Remove Ava from the group?');
      http.expectNone(url);
    });

    it.each(['cancel', 'escape', 'backdrop'])(
      'D2, X3: %s closes without a request',
      async (how) => {
        await load(AVA);
        await page.click('remove-button');

        if (how === 'escape') {
          await page.keydown('confirm-cancel', 'Escape');
        } else {
          await page.click(how === 'cancel' ? 'confirm-cancel' : 'backdrop');
        }

        expect(page.find('confirm-dialog')).toBeNull();
        expect(names()).toEqual(['Ava']);
        expect(document.activeElement).toBe(page.get('remove-button'));
      },
    );

    it('D3, D4, X3: deletes once and removes the row only after 204', async () => {
      await confirmRemove(AVA, MARIA);
      await page.click('confirm-ok');

      expect(names()).toEqual(['Ava', 'Maria']);
      const request = http.expectOne(url);
      expect(request.request.method).toBe('DELETE');
      request.flush(null, noContent);
      await page.settle();

      expect(names()).toEqual(['Maria']);
      expect(page.text('people-count')).toBe('1');
      expect(page.find('confirm-dialog')).toBeNull();
      expect(toast()?.text).toBe('“Ava” removed');
      expect(document.activeElement).toBe(addInput());
    });

    it('D5, B1: badges same names and removes only the chosen one', async () => {
      await load(AVA, MARIA, person(3, 'ava '));
      expect(badges()).toEqual([true, false, true]);

      await page.click('remove-button');
      await page.click('confirm-ok');
      http.expectOne(url).flush(null, noContent);
      await page.settle();

      expect(page.all('person-row').map((r) => r.dataset['personId'])).toEqual(['2', '3']);
      expect(badges()).toEqual([false, false]);
    });

    it('D6: shows the empty state after the last person', async () => {
      await confirmRemove(AVA);
      http.expectOne(url).flush(null, noContent);
      await page.settle();

      expect(page.find('empty-state')).not.toBeNull();
    });

    it('D7: shows the blocked dialog on 409 PERSON_HAS_EXPENSES', async () => {
      await confirmRemove(AVA);
      http
        .expectOne(url)
        .flush(
          { status: 409, code: 'PERSON_HAS_EXPENSES' },
          { status: 409, statusText: 'Conflict' },
        );
      await page.settle();

      expect(page.find('confirm-dialog')).toBeNull();
      expect(page.text('blocked-dialog')).toContain('Ava has expenses');
      expect(names()).toEqual(['Ava']);
      expect(toast()).toBeNull();

      await page.click('blocked-close');
      expect(page.find('blocked-dialog')).toBeNull();
      expect(document.activeElement).toBe(page.get('remove-button'));
    });

    it.each([
      ['D8: another code', 409, { code: 'OTHER' }],
      ['D8: no code', 409, {}],
      ['D9: server error', 500, {}],
      ['D9: network error', 0, {}],
    ])('%s gives an error toast and keeps the row', async (_, status, body) => {
      await confirmRemove(AVA);
      const request = http.expectOne(url);
      if (status) {
        request.flush(body, { status, statusText: 'Error' });
      } else {
        request.error(new ProgressEvent('error'));
      }
      await page.settle();

      expect(toast()?.tone).toBe('error');
      expect(page.find('blocked-dialog')).toBeNull();
      expect(page.find('confirm-dialog')).toBeNull();
      expect(names()).toEqual(['Ava']);
      expect(page.get<HTMLButtonElement>('remove-button').disabled).toBe(false);
    });

    it('D10: reloads the list on 404', async () => {
      await confirmRemove(AVA, MARIA);
      http.expectOne(url).flush({ status: 404 }, missing);
      http.expectOne(PEOPLE_URL).flush([MARIA]);
      await page.settle();

      expect(names()).toEqual(['Maria']);
      expect(toast()?.tone).toBe('error');
    });
  });

  describe('accessibility', () => {
    it('X1, X7: labels inputs and names row buttons after the person', async () => {
      await load(AVA);

      expect(addInput().getAttribute('aria-label')).toBe('New person name');
      expect(page.get('rename-button').getAttribute('aria-label')).toBe('Rename Ava');
      expect(page.get('remove-button').getAttribute('aria-label')).toBe('Remove Ava');
      await page.click('rename-button');
      expect(renameInput().getAttribute('aria-label')).toBe('Rename person');
    });

    it('X2, X3: opens a labelled modal dialog with focus on Cancel', async () => {
      await load(AVA);
      await page.click('remove-button');

      const dialog = page.get('confirm-dialog');
      expect(dialog.getAttribute('role')).toBe('dialog');
      expect(dialog.getAttribute('aria-modal')).toBe('true');
      const title = dialog.querySelector(`#${dialog.getAttribute('aria-labelledby')}`);
      expect(title?.textContent).toBe('Remove this person?');
      expect(document.activeElement).toBe(page.get('confirm-cancel'));
    });

    it('X4: keeps Tab inside the dialog', async () => {
      await load(AVA);
      await page.click('remove-button');

      await page.keydown('confirm-cancel', 'Tab');
      expect(document.activeElement).toBe(page.get('confirm-ok'));
      await page.keydown('confirm-ok', 'Tab');
      expect(document.activeElement).toBe(page.get('confirm-cancel'));
    });
  });
});
