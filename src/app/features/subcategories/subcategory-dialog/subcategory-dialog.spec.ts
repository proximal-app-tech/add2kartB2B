import { provideHttpClient } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { of } from 'rxjs';
import { NotificationService } from '../../../core/services/notification.service';
import { PrimaryCategoryService } from '../../primary-categories/primary-category.service';
import { SubcategoryService } from '../subcategory.service';
import { SubcategoryDialogComponent } from './subcategory-dialog';

describe('SubcategoryDialogComponent', () => {
  it('loads active primary categories in Add mode, auto-generates slug, and creates subcategory', async () => {
    const dialogRefMock = { close: vi.fn() };
    const primaryCategoryServiceMock = {
      getAll: vi.fn().mockReturnValue(
        of([
          { id: 12, name: 'Toys', slug: 'toys', description: '', isActive: true },
          { id: 99, name: 'Archived', slug: 'archived', description: '', isActive: false },
        ]),
      ),
    };
    const subcategoryServiceMock = {
      create: vi.fn().mockReturnValue(
        of({ statusCode: 201, message: 'Successfully created', response: null }),
      ),
      update: vi.fn(),
      getById: vi.fn(),
    };

    await TestBed.configureTestingModule({
      imports: [SubcategoryDialogComponent],
      providers: [
        provideHttpClient(),
        { provide: MatDialogRef, useValue: dialogRefMock },
        { provide: MAT_DIALOG_DATA, useValue: {} },
        { provide: PrimaryCategoryService, useValue: primaryCategoryServiceMock },
        { provide: SubcategoryService, useValue: subcategoryServiceMock },
      ],
    }).compileComponents();

    const notification = TestBed.inject(NotificationService);
    const successSpy = vi.spyOn(notification, 'showSuccess').mockImplementation(() => undefined);

    const fixture = TestBed.createComponent(SubcategoryDialogComponent);
    fixture.detectChanges();

    const component = fixture.componentInstance as unknown as {
      primaryCategories: () => { id: number }[];
      form: {
        controls: {
          primaryCategoryId: { setValue: (v: number) => void };
          name: { setValue: (v: string) => void };
          slug: { value: string };
          description: { setValue: (v: string) => void };
        };
      };
      onSubmit: () => void;
    };

    expect(component.primaryCategories().map((c) => c.id)).toEqual([12]);

    component.form.controls.primaryCategoryId.setValue(12);
    component.form.controls.name.setValue('Remote Toys');
    expect(component.form.controls.slug.value).toBe('remote-toys');
    component.form.controls.description.setValue('Remote controll toys');
    component.onSubmit();

    expect(subcategoryServiceMock.create).toHaveBeenCalledWith({
      primaryCategoryId: 12,
      name: 'Remote Toys',
      slug: 'remote-toys',
      description: 'Remote controll toys',
      isActive: true,
    });
    expect(successSpy).toHaveBeenCalledWith('Successfully created');
    expect(dialogRefMock.close).toHaveBeenCalledWith(true);
  });

  it('loads categories and subcategory in parallel via forkJoin in Edit mode', async () => {
    const dialogRefMock = { close: vi.fn() };
    const primaryCategoryServiceMock = {
      getAll: vi.fn().mockReturnValue(
        of([{ id: 1, name: 'Toy & Kids Play', slug: 'toys', description: '', isActive: true }]),
      ),
    };
    const subcategoryServiceMock = {
      create: vi.fn(),
      update: vi.fn(),
      getById: vi.fn().mockReturnValue(
        of({
          id: 5,
          primaryCategoryId: 1,
          name: 'Remote Toys',
          slug: 'remote-toys',
          description: 'Remote controll toys',
          isActive: true,
        }),
      ),
    };

    await TestBed.configureTestingModule({
      imports: [SubcategoryDialogComponent],
      providers: [
        provideHttpClient(),
        { provide: MatDialogRef, useValue: dialogRefMock },
        { provide: MAT_DIALOG_DATA, useValue: { id: 5 } },
        { provide: PrimaryCategoryService, useValue: primaryCategoryServiceMock },
        { provide: SubcategoryService, useValue: subcategoryServiceMock },
      ],
    }).compileComponents();

    const fixture = TestBed.createComponent(SubcategoryDialogComponent);
    fixture.detectChanges();

    expect(primaryCategoryServiceMock.getAll).toHaveBeenCalled();
    expect(subcategoryServiceMock.getById).toHaveBeenCalledWith(5);

    const component = fixture.componentInstance as unknown as {
      form: {
        getRawValue: () => {
          primaryCategoryId: number | string | null;
          name: string;
          slug: string;
          description: string;
          isActive: boolean;
        };
      };
    };

    expect(component.form.getRawValue()).toEqual({
      primaryCategoryId: 1,
      name: 'Remote Toys',
      slug: 'remote-toys',
      description: 'Remote controll toys',
      isActive: true,
    });
  });
});
