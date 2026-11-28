import { provideHttpClient } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { of } from 'rxjs';
import { NotificationService } from '../../../core/services/notification.service';
import { PrimaryCategoryService } from '../../primary-categories/primary-category.service';
import { SubcategoryService } from '../../subcategories/subcategory.service';
import { ProductCategoryService } from '../product-category.service';
import { ProductCategoryDialogComponent } from './product-category-dialog';

describe('ProductCategoryDialogComponent', () => {
  it('filters subcategories by primary category and creates product category without sending primaryCategoryId', async () => {
    const dialogRefMock = { close: vi.fn() };
    const primaryCategoryServiceMock = {
      getAll: vi.fn().mockReturnValue(
        of([
          { id: 1, name: 'Electronics', slug: 'electronics', description: '', isActive: true },
          { id: 2, name: 'Toys', slug: 'toys', description: '', isActive: true },
        ]),
      ),
    };
    const subcategoryServiceMock = {
      getAll: vi.fn().mockReturnValue(
        of([
          {
            id: 5,
            primaryCategoryId: 1,
            name: 'Chargers',
            slug: 'chargers',
            description: '',
            isActive: true,
          },
          {
            id: 6,
            primaryCategoryId: 2,
            name: 'Remote Toys',
            slug: 'remote-toys',
            description: '',
            isActive: true,
          },
        ]),
      ),
    };
    const productCategoryServiceMock = {
      create: vi.fn().mockReturnValue(
        of({ statusCode: 201, message: 'Successfully created', response: null }),
      ),
      update: vi.fn(),
      getById: vi.fn(),
    };

    await TestBed.configureTestingModule({
      imports: [ProductCategoryDialogComponent],
      providers: [
        provideHttpClient(),
        { provide: MatDialogRef, useValue: dialogRefMock },
        { provide: MAT_DIALOG_DATA, useValue: {} },
        { provide: PrimaryCategoryService, useValue: primaryCategoryServiceMock },
        { provide: SubcategoryService, useValue: subcategoryServiceMock },
        { provide: ProductCategoryService, useValue: productCategoryServiceMock },
      ],
    }).compileComponents();

    const notification = TestBed.inject(NotificationService);
    const successSpy = vi.spyOn(notification, 'showSuccess').mockImplementation(() => undefined);

    const fixture = TestBed.createComponent(ProductCategoryDialogComponent);
    fixture.detectChanges();

    const component = fixture.componentInstance as unknown as {
      filteredSubcategories: () => { id: number }[];
      onPrimaryCategoryChange: (id: number | null) => void;
      form: {
        controls: {
          subcategoryId: { value: number | null; setValue: (v: number) => void };
          name: { setValue: (v: string) => void };
          slug: { value: string };
          description: { setValue: (v: string) => void };
        };
      };
      onSubmit: () => void;
    };

    component.onPrimaryCategoryChange(2);
    expect(component.filteredSubcategories().map((s) => s.id)).toEqual([6]);

    component.form.controls.subcategoryId.setValue(6);
    component.form.controls.name.setValue('Remote Cars');
    expect(component.form.controls.slug.value).toBe('remote-cars');
    component.form.controls.description.setValue('Remote cars for children');
    component.onSubmit();

    expect(productCategoryServiceMock.create).toHaveBeenCalledWith({
      subcategoryId: 6,
      name: 'Remote Cars',
      slug: 'remote-cars',
      description: 'Remote cars for children',
      isActive: true,
    });
    expect(successSpy).toHaveBeenCalledWith('Successfully created');
    expect(dialogRefMock.close).toHaveBeenCalledWith(true);
  });

  it('infers parent Primary Category from subcategoryId when opened in Edit mode', async () => {
    const dialogRefMock = { close: vi.fn() };
    const primaryCategoryServiceMock = {
      getAll: vi.fn().mockReturnValue(
        of([{ id: 2, name: 'Toys', slug: 'toys', description: '', isActive: true }]),
      ),
    };
    const subcategoryServiceMock = {
      getAll: vi.fn().mockReturnValue(
        of([
          {
            id: 6,
            primaryCategoryId: 2,
            name: 'Remote Toys',
            slug: 'remote-toys',
            description: '',
            isActive: true,
          },
        ]),
      ),
    };
    const productCategoryServiceMock = {
      create: vi.fn(),
      update: vi.fn(),
      getById: vi.fn().mockReturnValue(
        of({
          id: 14,
          subcategoryId: 6,
          name: 'Remote Cars',
          slug: 'remote-cars',
          description: 'RC Cars',
          isActive: true,
        }),
      ),
    };

    await TestBed.configureTestingModule({
      imports: [ProductCategoryDialogComponent],
      providers: [
        provideHttpClient(),
        { provide: MatDialogRef, useValue: dialogRefMock },
        { provide: MAT_DIALOG_DATA, useValue: { id: 14 } },
        { provide: PrimaryCategoryService, useValue: primaryCategoryServiceMock },
        { provide: SubcategoryService, useValue: subcategoryServiceMock },
        { provide: ProductCategoryService, useValue: productCategoryServiceMock },
      ],
    }).compileComponents();

    const fixture = TestBed.createComponent(ProductCategoryDialogComponent);
    fixture.detectChanges();

    const component = fixture.componentInstance as unknown as {
      selectedPrimaryCategoryId: () => number | string | null;
      form: {
        getRawValue: () => {
          subcategoryId: number | string | null;
          name: string;
          slug: string;
          description: string;
          isActive: boolean;
        };
      };
    };

    expect(productCategoryServiceMock.getById).toHaveBeenCalledWith(14);
    expect(component.selectedPrimaryCategoryId()).toBe(2);
    expect(component.form.getRawValue()).toEqual({
      subcategoryId: 6,
      name: 'Remote Cars',
      slug: 'remote-cars',
      description: 'RC Cars',
      isActive: true,
    });
  });
});
