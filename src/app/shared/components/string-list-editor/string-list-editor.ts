import { Component, input, signal } from '@angular/core';
import { FormArray, FormControl, ReactiveFormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatTooltipModule } from '@angular/material/tooltip';

@Component({
  selector: 'app-string-list-editor',
  imports: [
    ReactiveFormsModule,
    MatButtonModule,
    MatFormFieldModule,
    MatIconModule,
    MatInputModule,
    MatTooltipModule,
  ],
  templateUrl: './string-list-editor.html',
  styleUrl: './string-list-editor.css',
})
export class StringListEditorComponent {
  readonly formArray = input.required<FormArray<FormControl<string>>>();
  readonly title = input.required<string>();
  readonly subtitle = input<string>('');
  readonly placeholder = input<string>('Enter item...');
  readonly addLabel = input<string>('Add');
  readonly disabled = input<boolean>(false);
  readonly showImagePreview = input<boolean>(false);

  protected readonly brokenPreviews = signal<ReadonlySet<number>>(new Set());

  protected addItem(): void {
    if (this.disabled()) {
      return;
    }
    this.formArray().push(new FormControl('', { nonNullable: true }));
  }

  protected removeItem(index: number): void {
    if (this.disabled()) {
      return;
    }
    this.formArray().removeAt(index);
    this.brokenPreviews.update((set) => {
      const next = new Set<number>();
      for (const idx of set) {
        if (idx < index) {
          next.add(idx);
        } else if (idx > index) {
          next.add(idx - 1);
        }
      }
      return next;
    });
  }

  protected isValidHttpUrl(value: string): boolean {
    return /^https?:\/\/.+/i.test((value ?? '').trim());
  }

  protected onPreviewLoad(index: number): void {
    this.brokenPreviews.update((set) => {
      if (!set.has(index)) {
        return set;
      }
      const next = new Set(set);
      next.delete(index);
      return next;
    });
  }

  protected onPreviewError(index: number): void {
    this.brokenPreviews.update((set) => {
      const next = new Set(set);
      next.add(index);
      return next;
    });
  }
}
