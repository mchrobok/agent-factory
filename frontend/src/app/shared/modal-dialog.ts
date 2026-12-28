import {
  Component,
  ElementRef,
  afterNextRender,
  inject,
  input,
  output,
  viewChild,
} from '@angular/core';

let nextId = 0;

/**
 * Modal shell for the confirm and blocked dialogs. Focuses the `[data-autofocus]` element,
 * keeps Tab inside and reports Escape and backdrop clicks; the owner restores focus on close.
 */
@Component({
  selector: 'app-modal-dialog',
  template: `
    <div
      class="modal-backdrop"
      data-testid="backdrop"
      (mousedown)="keepFocus($event)"
      (click)="onBackdrop($event)"
      (keydown.escape)="dismiss.emit()"
      (keydown.tab)="trapTab($event, 1)"
      (keydown.shift.tab)="trapTab($event, -1)"
    >
      <div
        #panel
        class="modal"
        role="dialog"
        aria-modal="true"
        tabindex="-1"
        [attr.aria-labelledby]="titleId"
        [attr.data-testid]="testId()"
      >
        <h3 [id]="titleId">{{ heading() }}</h3>
        <ng-content />
      </div>
    </div>
  `,
})
export class ModalDialog {
  readonly heading = input.required<string>();
  readonly testId = input.required<string>();
  readonly dismiss = output<void>();

  protected readonly titleId = `dialog-title-${nextId++}`;
  private readonly panel = viewChild.required<ElementRef<HTMLElement>>('panel');
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);

  constructor() {
    afterNextRender(() =>
      this.host.nativeElement.querySelector<HTMLElement>('[data-autofocus]')?.focus(),
    );
  }

  protected onBackdrop(event: Event): void {
    if (event.target === event.currentTarget) {
      this.dismiss.emit();
    }
  }

  protected keepFocus(event: Event): void {
    if (event.target === event.currentTarget) {
      event.preventDefault();
    }
  }

  protected trapTab(event: Event, step: 1 | -1): void {
    const buttons = [...this.panel().nativeElement.querySelectorAll('button:not(:disabled)')];
    event.preventDefault();
    if (buttons.length === 0) {
      return;
    }
    const current = buttons.indexOf(document.activeElement as Element);
    const next = current < 0 ? 0 : (current + step + buttons.length) % buttons.length;
    (buttons[next] as HTMLElement).focus();
  }
}
