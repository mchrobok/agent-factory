import { Component, inject, input } from '@angular/core';
import { ToastService } from './toast.service';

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
  readonly url = input.required<string>();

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
