import { DestroyRef, Component, OnInit, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSelectModule } from '@angular/material/select';
import { finalize, forkJoin, of } from 'rxjs';
import { NotificationService } from '../../../core/services/notification.service';
import { TaxGroup } from '../../tax-groups/tax-group.model';
import { TaxGroupService } from '../../tax-groups/tax-group.service';
import { TaxComponent, TaxComponentRequest } from '../tax-component.model';
import { TaxComponentService } from '../tax-component.service';

export interface TaxComponentDialogData {
  id?: number | string;
  item?: TaxComponent;
  defaultTaxGroupId?: number | string;
}

@Component({
  selector: 'app-tax-component-dialog',
  imports: [
    ReactiveFormsModule,
    MatButtonModule,
    MatDialogModule,
    MatFormFieldModule,
    MatIconModule,
    MatInputModule,
    MatProgressSpinnerModule,
    MatSelectModule,
  ],
  templateUrl: './tax-component-dialog.html',
  styleUrl: './tax-component-dialog.css',
})
export class TaxComponentDialogComponent implements OnInit {
  private readonly fb = inject(NonNullableFormBuilder);
  private readonly dialogRef = inject(MatDialogRef<TaxComponentDialogComponent, boolean>);
  private readonly data = inject<TaxComponentDialogData | null>(MAT_DIALOG_DATA, {
    optional: true,
  });
  private readonly taxGroupService = inject(TaxGroupService);
  private readonly taxComponentService = inject(TaxComponentService);
  private readonly notification = inject(NotificationService);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly isEditMode = computed(() => {
    const id = this.data?.id;
    return (id !== undefined && id !== null && id !== '') || this.data?.item !== undefined;
  });
  protected readonly isFetching = signal(false);
  protected readonly isSaving = signal(false);
  protected readonly taxGroups = signal<readonly TaxGroup[]>([]);
  protected readonly compareIds = (a: unknown, b: unknown): boolean =>
    a !== undefined && a !== null && b !== undefined && b !== null && String(a) === String(b);

  protected readonly form = this.fb.group({
    taxGroupId: this.fb.control<number | string | null>(null, [Validators.required]),
    componentCode: ['', [Validators.required, Validators.maxLength(50)]],
    componentName: ['', [Validators.required, Validators.maxLength(120)]],
    ratePercent: this.fb.control<number | null>(null, [
      Validators.required,
      Validators.min(0),
      Validators.max(100),
    ]),
    sortOrder: [1, [Validators.required, Validators.min(1), Validators.pattern(/^\d+$/)]],
  });

  ngOnInit(): void {
    const componentId = this.data?.id;
    const fallbackItem = this.data?.item;
    const hasValidId = componentId !== undefined && componentId !== null && componentId !== '';
    this.isFetching.set(true);

    if (hasValidId || fallbackItem) {
      forkJoin({
        taxGroups: this.taxGroupService.getAll(),
        taxComponent: hasValidId
          ? this.taxComponentService.getById(componentId)
          : of(fallbackItem as TaxComponent),
      })
        .pipe(
          takeUntilDestroyed(this.destroyRef),
          finalize(() => this.isFetching.set(false)),
        )
        .subscribe({
          next: ({ taxGroups, taxComponent }) => {
            const resolved: TaxComponent = {
              id: taxComponent.id !== '' ? taxComponent.id : (fallbackItem?.id ?? ''),
              taxGroupId:
                taxComponent.taxGroupId !== ''
                  ? taxComponent.taxGroupId
                  : (fallbackItem?.taxGroupId ?? ''),
              taxGroupName: taxComponent.taxGroupName ?? fallbackItem?.taxGroupName,
              componentCode:
                taxComponent.componentCode || fallbackItem?.componentCode || '',
              componentName:
                taxComponent.componentName || fallbackItem?.componentName || '',
              ratePercent:
                taxComponent.ratePercent ?? fallbackItem?.ratePercent ?? 0,
              sortOrder:
                taxComponent.sortOrder ?? fallbackItem?.sortOrder ?? 1,
            };

            this.taxGroups.set(
              taxGroups.filter(
                (group) =>
                  group.isActive || String(group.id) === String(resolved.taxGroupId),
              ),
            );
            this.form.patchValue({
              taxGroupId: resolved.taxGroupId !== '' ? resolved.taxGroupId : null,
              componentCode: resolved.componentCode,
              componentName: resolved.componentName,
              ratePercent: resolved.ratePercent,
              sortOrder: resolved.sortOrder,
            });
          },
          error: (err: unknown) => {
            const message =
              err instanceof Error && err.message
                ? err.message
                : 'Failed to load tax component details.';
            this.notification.showError(message);
            this.dialogRef.close(false);
          },
        });
      return;
    }

    this.taxGroupService
      .getAll()
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.isFetching.set(false)),
      )
      .subscribe({
        next: (taxGroups) => {
          const activeGroups = taxGroups.filter((group) => group.isActive);
          this.taxGroups.set(activeGroups);

          const defaultGroupId = this.data?.defaultTaxGroupId;
          if (
            defaultGroupId !== undefined &&
            defaultGroupId !== null &&
            activeGroups.some((g) => String(g.id) === String(defaultGroupId))
          ) {
            const matched = activeGroups.find(
              (g) => String(g.id) === String(defaultGroupId),
            );
            if (matched) {
              this.form.controls.taxGroupId.setValue(matched.id);
            }
          }
        },
        error: (err: unknown) => {
          const message =
            err instanceof Error && err.message ? err.message : 'Failed to load tax groups.';
          this.notification.showError(message);
          this.dialogRef.close(false);
        },
      });
  }

  protected onCancel(): void {
    this.dialogRef.close(false);
  }

  protected onSubmit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    if (this.isSaving() || this.isFetching()) {
      return;
    }

    const raw = this.form.getRawValue();
    if (raw.taxGroupId === null || raw.ratePercent === null) {
      this.form.markAllAsTouched();
      return;
    }

    const payload: TaxComponentRequest = {
      taxGroupId: raw.taxGroupId,
      componentCode: raw.componentCode.trim(),
      componentName: raw.componentName.trim(),
      ratePercent: Number(raw.ratePercent),
      sortOrder: Math.trunc(Number(raw.sortOrder)),
    };

    this.isSaving.set(true);
    const componentId = this.data?.id ?? this.data?.item?.id;
    const hasEditId = componentId !== undefined && componentId !== null && componentId !== '';
    const request$ = hasEditId
      ? this.taxComponentService.update(componentId, payload)
      : this.taxComponentService.create(payload);

    request$
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.isSaving.set(false)),
      )
      .subscribe({
        next: (res) => {
          const defaultMsg = this.isEditMode()
            ? 'Tax component updated successfully.'
            : 'Successfully created';
          this.notification.showSuccess(res.message || defaultMsg);
          this.dialogRef.close(true);
        },
        error: (err: unknown) => {
          const message =
            err instanceof Error && err.message ? err.message : 'Failed to save tax component.';
          this.notification.showError(message);
        },
      });
  }
}
