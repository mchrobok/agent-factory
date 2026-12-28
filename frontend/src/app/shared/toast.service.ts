import { Injectable, signal } from '@angular/core';

export interface ToastMessage {
  text: string;
  tone: 'ok' | 'error';
}

export const TOAST_DURATION_MS = 2500;

@Injectable({ providedIn: 'root' })
export class ToastService {
  private readonly current = signal<ToastMessage | null>(null);
  private timer?: ReturnType<typeof setTimeout>;

  readonly message = this.current.asReadonly();

  success(text: string): void {
    this.show({ text, tone: 'ok' });
  }

  error(text: string): void {
    this.show({ text, tone: 'error' });
  }

  private show(message: ToastMessage): void {
    clearTimeout(this.timer);
    this.current.set(message);
    this.timer = setTimeout(() => this.current.set(null), TOAST_DURATION_MS);
  }
}
