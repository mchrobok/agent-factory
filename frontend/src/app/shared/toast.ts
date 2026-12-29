import { Component, inject } from '@angular/core';
import { ToastService } from './toast.service';

/** Always in the DOM so that screen readers announce new messages. */
@Component({
  selector: 'app-toast',
  template: `
    <div
      class="toast"
      role="status"
      data-testid="toast"
      [class.show]="toast.message()"
      [class.error]="toast.message()?.tone === 'error'"
    >
      @if (toast.message(); as message) {
        <span class="dot" aria-hidden="true"></span><span>{{ message.text }}</span>
      }
    </div>
  `,
})
export class Toast {
  protected readonly toast = inject(ToastService);
}
