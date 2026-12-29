import {
  Component,
  DestroyRef,
  ElementRef,
  Injector,
  afterNextRender,
  computed,
  effect,
  inject,
  input,
  linkedSignal,
  signal,
  viewChild,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { ApiError, GroupApiService, PERSON_HAS_EXPENSES, Person } from '../group-api.service';
import { NAME_MAX_LENGTH, nameValidator } from '../name-validator';
import { ModalDialog } from '../shared/modal-dialog';
import { ToastService } from '../shared/toast.service';

const AVATAR_COLORS = ['#2f6fed', '#8e44ad', '#2f8f5b', '#d98324', '#c0392b', '#1f8a8a', '#5d6d7e'];

const normalize = (name: string): string => name.trim().toLowerCase();

const nameForm = () =>
  new FormGroup({
    name: new FormControl('', { nonNullable: true, validators: nameValidator }),
  });

@Component({
  selector: 'app-people-card',
  imports: [ReactiveFormsModule, ModalDialog],
  templateUrl: './people-card.html',
})
export class PeopleCard {
  readonly groupId = input.required<string>();
  readonly initialPeople = input.required<Person[]>();

  private readonly api = inject(GroupApiService);
  private readonly toast = inject(ToastService);
  private readonly injector = inject(Injector);
  private readonly destroyRef = inject(DestroyRef);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);

  protected readonly maxLength = NAME_MAX_LENGTH;
  protected readonly people = linkedSignal(() => this.initialPeople());

  private readonly duplicates = computed(() => {
    const seen = new Set<string>();
    const repeated = new Set<string>();
    for (const { name } of this.people()) {
      const key = normalize(name);
      (seen.has(key) ? repeated : seen).add(key);
    }
    return repeated;
  });

  protected readonly addForm = nameForm();
  protected readonly adding = signal(false);
  protected readonly addError = signal('');
  protected readonly addNote = signal('');
  private readonly addInput = viewChild.required<ElementRef<HTMLInputElement>>('addInput');

  protected readonly renameForm = nameForm();
  protected readonly editingId = signal<number | null>(null);
  protected readonly renaming = signal(false);
  protected readonly renameError = signal('');
  private readonly renameInput = viewChild<ElementRef<HTMLInputElement>>('renameInput');

  protected readonly toRemove = signal<Person | null>(null);
  protected readonly removing = signal(false);
  protected readonly blocked = signal<Person | null>(null);

  constructor() {
    effect(() => {
      const element = this.renameInput()?.nativeElement;
      element?.focus();
      element?.select();
    });
  }

  protected isDuplicate(person: Person): boolean {
    return this.duplicates().has(normalize(person.name));
  }

  protected initial(person: Person): string {
    return (Array.from(person.name.trim())[0] ?? '?').toUpperCase();
  }

  protected color(person: Person): string {
    return AVATAR_COLORS[person.id % AVATAR_COLORS.length];
  }

  protected add(): void {
    if (this.adding()) {
      return;
    }
    const control = this.addForm.controls.name;
    const name = control.value.trim();
    this.addNote.set('');
    this.addError.set(this.validationMessage(control));
    if (control.invalid) {
      return;
    }
    const duplicate = this.people().some((p) => normalize(p.name) === normalize(name));
    this.adding.set(true);
    this.api
      .addPerson(this.groupId(), name)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (person) => {
          this.adding.set(false);
          this.people.update((people) => [...people, person]);
          // Keep a next name typed while the request was running.
          if (control.value.trim() === name) {
            control.reset();
          }
          if (duplicate) {
            this.addNote.set(
              `Added — note there is already someone called “${person.name}” in this group.`,
            );
          }
          this.toast.success(`“${person.name}” added`);
          this.addInput().nativeElement.focus();
        },
        error: (error: ApiError) => {
          this.adding.set(false);
          this.addError.set(
            error.status === 400
              ? 'That name was not accepted.'
              : 'Could not add the person. Try again.',
          );
        },
      });
  }

  protected startRename(person: Person): void {
    this.renameForm.controls.name.setValue(person.name);
    this.renameError.set('');
    this.editingId.set(person.id);
  }

  protected cancelRename(): void {
    const id = this.editingId();
    if (id === null || this.renaming()) {
      return;
    }
    this.editingId.set(null);
    this.focusRenameButton(id);
  }

  protected saveRename(): void {
    const id = this.editingId();
    if (id === null || this.renaming()) {
      return;
    }
    const control = this.renameForm.controls.name;
    this.renameError.set(this.validationMessage(control));
    if (control.invalid) {
      return;
    }
    this.renaming.set(true);
    this.api
      .renamePerson(this.groupId(), id, control.value.trim())
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (renamed) => {
          this.renaming.set(false);
          this.people.update((people) => people.map((p) => (p.id === id ? renamed : p)));
          this.editingId.set(null);
          this.addNote.set('');
          this.toast.success('Name updated');
          this.focusRenameButton(id);
        },
        error: (error: ApiError) => {
          this.renaming.set(false);
          if (error.status === 404) {
            this.editingId.set(null);
            this.reloadAfterMissing();
          } else {
            this.renameError.set(
              error.status === 400
                ? 'That name was not accepted.'
                : 'Could not rename the person. Try again.',
            );
          }
        },
      });
  }

  protected cancelRemove(): void {
    const person = this.toRemove();
    if (!person || this.removing()) {
      return;
    }
    this.toRemove.set(null);
    this.focusRemoveButton(person.id);
  }

  protected confirmRemove(): void {
    const person = this.toRemove();
    if (!person || this.removing()) {
      return;
    }
    this.removing.set(true);
    this.api
      .removePerson(this.groupId(), person.id)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.closeConfirm();
          this.addNote.set('');
          this.people.update((people) => people.filter((p) => p.id !== person.id));
          this.toast.success(`“${person.name}” removed`);
          this.focusAddInput();
        },
        error: (error: ApiError) => {
          this.closeConfirm();
          if (error.status === 409 && error.code === PERSON_HAS_EXPENSES) {
            this.blocked.set(person);
          } else if (error.status === 404) {
            this.reloadAfterMissing();
            this.focusAddInput();
          } else {
            this.toast.error(`Could not remove “${person.name}”. Try again.`);
            this.focusRemoveButton(person.id);
          }
        },
      });
  }

  protected closeBlocked(): void {
    const person = this.blocked();
    if (!person) {
      return;
    }
    this.blocked.set(null);
    this.focusRemoveButton(person.id);
  }

  private closeConfirm(): void {
    this.removing.set(false);
    this.toRemove.set(null);
  }

  private validationMessage(control: FormControl<string>): string {
    if (control.hasError('blank')) {
      return 'Enter a name first.';
    }
    return control.hasError('tooLong') ? `Names can be up to ${NAME_MAX_LENGTH} characters.` : '';
  }

  /** The person or group changed elsewhere: say so and show what the server has now. */
  private reloadAfterMissing(): void {
    this.toast.error('That person no longer exists. The list was reloaded.');
    this.api
      .listPeople(this.groupId())
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (people) => this.people.set(people),
        error: () => this.toast.error('Could not reload the list. Reload the page.'),
      });
  }

  private focusAddInput(): void {
    afterNextRender(() => this.addInput().nativeElement.focus(), { injector: this.injector });
  }

  private focusRenameButton(personId: number): void {
    this.focusRowButton(personId, 'rename-button');
  }

  private focusRemoveButton(personId: number): void {
    this.focusRowButton(personId, 'remove-button');
  }

  private focusRowButton(personId: number, testId: string): void {
    afterNextRender(
      () =>
        this.host.nativeElement
          .querySelector<HTMLElement>(`[data-person-id="${personId}"] [data-testid="${testId}"]`)
          ?.focus(),
      { injector: this.injector },
    );
  }
}
