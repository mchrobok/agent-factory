import { ComponentFixture } from '@angular/core/testing';

/** DOM helpers for component specs; elements are addressed by `data-testid`. */
export function dom(fixture: ComponentFixture<unknown>) {
  const root = fixture.nativeElement as HTMLElement;
  const all = <T extends HTMLElement = HTMLElement>(testId: string): T[] => [
    ...root.querySelectorAll<T>(`[data-testid="${testId}"]`),
  ];
  const find = <T extends HTMLElement = HTMLElement>(testId: string): T | null =>
    all<T>(testId)[0] ?? null;
  const get = <T extends HTMLElement = HTMLElement>(testId: string, index = 0): T => {
    const element = all<T>(testId)[index];
    if (!element) {
      throw new Error(`No element [data-testid="${testId}"] at ${index}`);
    }
    return element;
  };
  const settle = () => fixture.whenStable();

  return {
    all,
    find,
    get,
    settle,
    text: (testId: string): string | undefined =>
      find(testId)?.textContent?.replace(/\s+/g, ' ').trim(),
    async type(testId: string, value: string): Promise<void> {
      const input = get<HTMLInputElement>(testId);
      input.value = value;
      input.dispatchEvent(new Event('input'));
      await settle();
    },
    async click(testId: string, index = 0): Promise<void> {
      get(testId, index).click();
      await settle();
    },
    /** jsdom has no implicit submission, so Enter in a field is a form submit request. */
    async pressEnter(testId: string): Promise<void> {
      get<HTMLInputElement>(testId).form!.requestSubmit();
      await settle();
    },
    async keydown(testId: string, key: string): Promise<void> {
      get(testId).dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true }));
      await settle();
    },
  };
}

export const flushPromises = () => new Promise<void>((resolve) => setTimeout(resolve));
