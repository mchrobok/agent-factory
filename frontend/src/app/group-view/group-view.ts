import { Component, input } from '@angular/core';
import { GroupDetails } from './group-details';

/** Route host: a new id gets a fresh `GroupDetails`, so no state leaks between groups. */
@Component({
  selector: 'app-group-view',
  imports: [GroupDetails],
  template: `
    @for (groupId of [id()]; track groupId) {
      <app-group-details [groupId]="groupId" />
    }
  `,
})
export class GroupView {
  readonly id = input.required<string>();
}
