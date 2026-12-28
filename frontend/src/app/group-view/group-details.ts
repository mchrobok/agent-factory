import { Component, DestroyRef, OnInit, inject, input, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { ApiError, Group, GroupApiService } from '../group-api.service';
import { ShareLink, groupSharePath } from '../shared/share-link';
import { PeopleCard } from './people-card';

type LoadState = 'loading' | 'loaded' | 'not-found' | 'error';

@Component({
  selector: 'app-group-details',
  imports: [RouterLink, ShareLink, PeopleCard],
  templateUrl: './group-details.html',
})
export class GroupDetails implements OnInit {
  readonly groupId = input.required<string>();

  private readonly api = inject(GroupApiService);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly state = signal<LoadState>('loading');
  protected readonly group = signal<Group | null>(null);
  protected readonly groupSharePath = groupSharePath;

  ngOnInit(): void {
    this.api
      .getGroup(this.groupId())
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (group) => {
          this.group.set(group);
          this.state.set('loaded');
        },
        error: (error: ApiError) => this.state.set(error.status === 404 ? 'not-found' : 'error'),
      });
  }
}
