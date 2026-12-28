import { HttpClient } from '@angular/common/http';
import { Component, OnInit, inject, signal } from '@angular/core';

interface PingResponse {
  status: string;
  service: string;
  time: string;
}

@Component({
  selector: 'app-root',
  templateUrl: './app.html',
})
export class App implements OnInit {
  private readonly http = inject(HttpClient);

  protected readonly ping = signal<PingResponse | null>(null);
  protected readonly failed = signal(false);

  ngOnInit(): void {
    this.http.get<PingResponse>('/api/ping').subscribe({
      next: (response) => this.ping.set(response),
      error: () => this.failed.set(true),
    });
  }
}
