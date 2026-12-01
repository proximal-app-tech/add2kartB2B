import { AbstractControl, FormGroupDirective, NgForm, ValidationErrors, ValidatorFn } from '@angular/forms';
import { ErrorStateMatcher } from '@angular/material/core';

export function createGroupErrorMatcher(errorKey: string): ErrorStateMatcher {
  return {
    isErrorState(control: AbstractControl | null, form: FormGroupDirective | NgForm | null): boolean {
      const isSubmitted = Boolean(form?.submitted);
      const isTouchedOrSubmitted = Boolean(control?.touched || isSubmitted);
      if (!control || !isTouchedOrSubmitted) {
        return false;
      }
      return control.invalid || Boolean(control.parent?.hasError(errorKey));
    },
  };
}

const UPPERCASE_REGEX = /[A-Z]/;
const LOWERCASE_REGEX = /[a-z]/;
const DIGIT_REGEX = /\d/;
const SPECIAL_CHAR_REGEX = /[^A-Za-z0-9]/;

export const strongPasswordValidator: ValidatorFn = (
  control: AbstractControl,
): ValidationErrors | null => {
  const value = String(control.value ?? '');
  if (!value) {
    return null;
  }

  const missing: string[] = [];
  if (value.length < 8) {
    missing.push('at least 8 characters');
  }
  if (!UPPERCASE_REGEX.test(value)) {
    missing.push('an uppercase letter');
  }
  if (!LOWERCASE_REGEX.test(value)) {
    missing.push('a lowercase letter');
  }
  if (!DIGIT_REGEX.test(value)) {
    missing.push('a number');
  }
  if (!SPECIAL_CHAR_REGEX.test(value)) {
    missing.push('a special character');
  }

  return missing.length > 0 ? { weakPassword: { missing } } : null;
};

export function passwordsMatchValidator(
  sourceKey: string,
  confirmKey: string,
  errorKey = 'passwordMismatch',
): ValidatorFn {
  return (group: AbstractControl): ValidationErrors | null => {
    const source = group.get(sourceKey)?.value;
    const confirm = group.get(confirmKey)?.value;

    if (!confirm) {
      return null;
    }

    return source === confirm ? null : { [errorKey]: true };
  };
}

export function passwordsDifferentValidator(
  oldKey: string,
  newKey: string,
  errorKey = 'sameAsOldPassword',
): ValidatorFn {
  return (group: AbstractControl): ValidationErrors | null => {
    const oldVal = group.get(oldKey)?.value;
    const newVal = group.get(newKey)?.value;

    if (!oldVal || !newVal) {
      return null;
    }

    return oldVal === newVal ? { [errorKey]: true } : null;
  };
}
