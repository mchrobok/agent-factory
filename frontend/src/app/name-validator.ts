import { AbstractControl, ValidationErrors } from '@angular/forms';

/** Server limit, applied to the trimmed name. */
export const NAME_MAX_LENGTH = 100;

export function nameValidator(control: AbstractControl<string>): ValidationErrors | null {
  const length = control.value.trim().length;
  if (length === 0) {
    return { blank: true };
  }
  return length > NAME_MAX_LENGTH ? { tooLong: true } : null;
}
