import { Component, computed, inject, input } from '@angular/core';
import { ToastService } from './toast.service';

/** Relative link of a group, same shape as the API's `shareUrl`. */
export const groupSharePath = (groupId: string): string => `/g/${groupId}`;

@Component({
  selector: 'app-share-link',
  template: `
    <div class="sharebox">
      <code data-testid="share-link">{{ url() }}</code>
      <button type="button" class="btn sm secondary" data-testid="copy-link" (click)="copy()">
        Copy link
      </button>
    </div>
  `,
})
export class ShareLink {
  /** Relative; shown and copied with the current origin. */
  readonly path = input.required<string>();

  protected readonly url = computed(() => location.origin + this.path());

  private readonly toast = inject(ToastService);

  protected async copy(): Promise<void> {
    try {
      // Undefined outside secure contexts; the call then throws and lands below.
      await navigator.clipboard.writeText(this.url());
      this.toast.success('Link copied to clipboard');
    } catch {
      this.toast.error('Could not copy. Select the link and copy it manually.');
    }
  }
}
