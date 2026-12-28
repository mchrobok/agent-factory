import { Component, inject, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { CreatedGroup, GroupApiService } from '../group-api.service';
import { NAME_MAX_LENGTH, nameValidator } from '../name-validator';
import { ShareLink } from '../shared/share-link';

@Component({
  selector: 'app-create-group',
  imports: [ReactiveFormsModule, RouterLink, ShareLink],
  templateUrl: './create-group.html',
})
export class CreateGroup {
  private readonly api = inject(GroupApiService);

  protected readonly maxLength = NAME_MAX_LENGTH;
  protected readonly form = new FormGroup({
    name: new FormControl('', { nonNullable: true, validators: nameValidator }),
  });
  protected readonly pending = signal(false);
  protected readonly failed = signal(false);
  protected readonly created = signal<CreatedGroup | null>(null);
  protected readonly origin = location.origin;

  protected submit(): void {
    const name = this.form.controls.name;
    name.markAsTouched();
    if (name.invalid || this.pending()) {
      return;
    }
    this.pending.set(true);
    this.failed.set(false);
    this.api.createGroup(name.value.trim()).subscribe({
      next: (group) => {
        this.pending.set(false);
        this.created.set(group);
      },
      error: () => {
        this.pending.set(false);
        this.failed.set(true);
      },
    });
  }
}
