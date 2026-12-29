import { Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { Toast } from './shared/toast';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, Toast],
  template: `
    <div class="app">
      <header class="topbar">
        <div class="logo" aria-hidden="true">S</div>
        <div class="brand">
          Split Expenses<small>share a group by link — no account needed</small>
        </div>
      </header>
      <main><router-outlet /></main>
    </div>
    <app-toast />
  `,
})
export class App {}
