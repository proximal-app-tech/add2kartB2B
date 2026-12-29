import { provideHttpClient } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { FormArray, FormControl } from '@angular/forms';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { of } from 'rxjs';
import { NotificationService } from '../../../core/services/notification.service';
import { DiscountType } from '../../discounts/discount.model';
import { DiscountService } from '../../discounts/discount.service';
import { ProductCategoryService } from '../../product-categories/product-category.service';
import { SupplierService } from '../../suppliers/supplier.service';
import { TaxGroupService } from '../../tax-groups/tax-group.service';
import { ProductService } from '../product.service';
import { ProductDialogComponent } from './product-dialog';

describe('ProductDialogComponent', () => {
  it('preloads suppliers, categories, discounts and submits create payload with FormArrays', async () => {
    const dialogRefMock = { close: vi.fn() };
    const supplierServiceMock = {
      getAll: vi.fn().mockReturnValue(
        of([{ id: 1, supplierLegalName: 'Apex Wholesale LLP', tradingName: 'Apex Wholesale' }]),
      ),
    };
    const categoryServiceMock = {
      getAll: vi.fn().mockReturnValue(
        of([{ id: 3, subcategoryId: 2, name: 'Audio Gear', slug: 'audio-gear', description: '', isActive: true }]),
      ),
    };
    const discountServiceMock = {
      getAll: vi.fn().mockReturnValue(
        of([
          {
            id: 7,
            discountName: 'NEW10%',
            discountType: DiscountType.Percentage,
            discountValue: 10,
            startDate: '',
            endDate: '',
            autoDiscountProducts: [],
            isActive: true,
          },
        ]),
      ),
    };
    const taxGroupServiceMock = {
      getAll: vi.fn().mockReturnValue(
        of([{ id: 4, taxCode: 'GST18', taxName: 'GST 18%', isActive: true }]),
      ),
    };
    const productServiceMock = {
      create: vi.fn().mockReturnValue(
        of({ statusCode: 201, message: 'Successfully created', response: null }),
      ),
      update: vi.fn(),
      getById: vi.fn(),
    };

    await TestBed.configureTestingModule({
      imports: [ProductDialogComponent],
      providers: [
        provideHttpClient(),
        { provide: MatDialogRef, useValue: dialogRefMock },
        { provide: MAT_DIALOG_DATA, useValue: {} },
        { provide: SupplierService, useValue: supplierServiceMock },
        { provide: ProductCategoryService, useValue: categoryServiceMock },
        { provide: DiscountService, useValue: discountServiceMock },
        { provide: TaxGroupService, useValue: taxGroupServiceMock },
        { provide: ProductService, useValue: productServiceMock },
      ],
    }).compileComponents();

    const notification = TestBed.inject(NotificationService);
    const successSpy = vi.spyOn(notification, 'showSuccess').mockImplementation(() => undefined);

    const fixture = TestBed.createComponent(ProductDialogComponent);
    fixture.detectChanges();

    const component = fixture.componentInstance as unknown as {
      form: {
        controls: {
          productName: { setValue: (v: string) => void };
          sku: { setValue: (v: string) => void };
          brandName: { setValue: (v: string) => void };
          supplierID: { setValue: (v: number) => void };
          productCategoryId: { setValue: (v: number) => void };
          price: { setValue: (v: number) => void };
          stockValue: { setValue: (v: number | null) => void };
          Weight_in_kg: { setValue: (v: number | null) => void };
          variantValue: { setValue: (v: number) => void };
          unitOfMeasure: { setValue: (v: string) => void };
          taxGroupId: { setValue: (v: number | null) => void };
          autoDiscountId: { setValue: (v: number | null) => void };
          keyFeatures: FormArray<FormControl<string>>;
          images: FormArray<FormControl<string>>;
          isReturnEligible: { setValue: (v: boolean) => void };
          returnConditions: FormArray<FormControl<string>>;
        };
      };
      onSubmit: () => void;
    };

    component.form.controls.productName.setValue('Sony WH-1000XM5');
    component.form.controls.sku.setValue('SNY-WH1000XM5-BLK');
    component.form.controls.brandName.setValue('Sony');
    component.form.controls.supplierID.setValue(1);
    component.form.controls.productCategoryId.setValue(3);
    component.form.controls.price.setValue(349.99);
    component.form.controls.stockValue.setValue(100);
    component.form.controls.Weight_in_kg.setValue(0.35);
    component.form.controls.variantValue.setValue(250);
    component.form.controls.unitOfMeasure.setValue('g');
    component.form.controls.taxGroupId.setValue(4);
    component.form.controls.autoDiscountId.setValue(7);
    component.form.controls.keyFeatures.push(new FormControl('ANC', { nonNullable: true }));
    component.form.controls.images.push(
      new FormControl('https://cdn.example.com/img1.jpg', { nonNullable: true }),
    );
    component.form.controls.isReturnEligible.setValue(true);
    component.form.controls.returnConditions.push(
      new FormControl('Unopened box', { nonNullable: true }),
    );

    component.onSubmit();

    expect(productServiceMock.create).toHaveBeenCalledWith(
      expect.objectContaining({
        supplierID: 1,
        productName: 'Sony WH-1000XM5',
        sku: 'SNY-WH1000XM5-BLK',
        brandName: 'Sony',
        productCategoryId: 3,
        price: 349.99,
        stockValue: 100,
        Weight_in_kg: 0.35,
        variantValue: 250,
        unitOfMeasure: 'g',
        isMultipleVariant: false,
        variantList: [],
        taxGroupId: 4,
        autoDiscountId: 7,
        keyFeatures: ['ANC'],
        images: ['https://cdn.example.com/img1.jpg'],
        isReturnEligible: true,
        returnConditions: ['Unopened box'],
      }),
    );
    expect(successSpy).toHaveBeenCalledWith('Successfully created');
    expect(dialogRefMock.close).toHaveBeenCalledWith(true);
  });

  it('fetches product via getById in Edit mode and preserves metadata on update', async () => {
    const dialogRefMock = { close: vi.fn() };
    const supplierServiceMock = {
      getAll: vi.fn().mockReturnValue(
        of([{ id: 1, supplierLegalName: 'Apex Wholesale LLP', tradingName: 'Apex Wholesale' }]),
      ),
    };
    const categoryServiceMock = {
      getAll: vi.fn().mockReturnValue(
        of([{ id: 3, subcategoryId: 2, name: 'Audio Gear', slug: 'audio-gear', description: '', isActive: true }]),
      ),
    };
    const discountServiceMock = {
      getAll: vi.fn().mockReturnValue(of([])),
    };
    const productServiceMock = {
      create: vi.fn(),
      update: vi.fn().mockReturnValue(
        of({ statusCode: 200, message: 'Product updated', response: null }),
      ),
      getById: vi.fn().mockReturnValue(
        of({
          id: 42,
          supplierID: 1,
          productName: 'Sony WH-1000XM5',
          sku: 'SNY-WH1000XM5-BLK',
          globalIdentifier: '027242923232',
          brandName: 'Sony',
          productCategoryId: 3,
          shortDescription: 'Short',
          longDescription: 'Long',
          keyFeatures: ['F1'],
          images: [],
          productVideos: [],
          variantValue: 250,
          unitOfMeasure: 'g',
          price: 349.99,
          Weight_in_kg: 0.35,
          autoDiscountId: null,
          isReturnEligible: false,
          returnConditions: [],
          isExchangeEligible: false,
          exchangeConditions: [],
          isActive: false,
          isDeleted: false,
          createdAt: '2026-11-01T00:00:00Z',
          updatedAt: '2026-11-02T00:00:00Z',
        }),
      ),
    };
    const taxGroupServiceMock = {
      getAll: vi.fn().mockReturnValue(of([])),
    };

    await TestBed.configureTestingModule({
      imports: [ProductDialogComponent],
      providers: [
        provideHttpClient(),
        { provide: MatDialogRef, useValue: dialogRefMock },
        { provide: MAT_DIALOG_DATA, useValue: { id: 42 } },
        { provide: SupplierService, useValue: supplierServiceMock },
        { provide: ProductCategoryService, useValue: categoryServiceMock },
        { provide: DiscountService, useValue: discountServiceMock },
        { provide: TaxGroupService, useValue: taxGroupServiceMock },
        { provide: ProductService, useValue: productServiceMock },
      ],
    }).compileComponents();

    const fixture = TestBed.createComponent(ProductDialogComponent);
    fixture.detectChanges();

    expect(productServiceMock.getById).toHaveBeenCalledWith(42);
    const component = fixture.componentInstance as unknown as {
      onSubmit: () => void;
    };
    component.onSubmit();

    expect(productServiceMock.update).toHaveBeenCalledWith(
      42,
      expect.objectContaining({
        isActive: false,
        isDeleted: false,
        createdAt: '2026-11-01T00:00:00Z',
        updatedAt: '2026-11-02T00:00:00Z',
      }),
    );
  });

  it('lists existing suppliers in Add mode even when isActive is false or omitted', async () => {
    const dialogRefMock = { close: vi.fn() };
    const supplierServiceMock = {
      getAll: vi.fn().mockReturnValue(
        of([
          { id: 1, supplierLegalName: 'Sannila Infotainments', tradingName: 'Sannila Info', isActive: false },
          { id: 2, supplierLegalName: 'Metro Logistics', tradingName: 'Metro Trade' },
        ]),
      ),
    };
    const categoryServiceMock = {
      getAll: vi.fn().mockReturnValue(of([])),
    };
    const discountServiceMock = {
      getAll: vi.fn().mockReturnValue(of([])),
    };
    const productServiceMock = {
      create: vi.fn(),
      update: vi.fn(),
      getById: vi.fn(),
    };
    const taxGroupServiceMock = {
      getAll: vi.fn().mockReturnValue(of([])),
    };

    await TestBed.configureTestingModule({
      imports: [ProductDialogComponent],
      providers: [
        provideHttpClient(),
        { provide: MatDialogRef, useValue: dialogRefMock },
        { provide: MAT_DIALOG_DATA, useValue: {} },
        { provide: SupplierService, useValue: supplierServiceMock },
        { provide: ProductCategoryService, useValue: categoryServiceMock },
        { provide: DiscountService, useValue: discountServiceMock },
        { provide: TaxGroupService, useValue: taxGroupServiceMock },
        { provide: ProductService, useValue: productServiceMock },
      ],
    }).compileComponents();

    const fixture = TestBed.createComponent(ProductDialogComponent);
    fixture.detectChanges();

    const component = fixture.componentInstance as unknown as {
      suppliers: () => { id: number | string }[];
    };
    expect(component.suppliers().map((s) => s.id)).toEqual([1, 2]);
  });

  it('submits variantList and clears single price/stock when isMultipleVariant is true', async () => {
    const dialogRefMock = { close: vi.fn() };
    const supplierServiceMock = {
      getAll: vi.fn().mockReturnValue(
        of([{ id: 1, supplierLegalName: 'Apex Wholesale LLP', tradingName: 'Apex Wholesale' }]),
      ),
    };
    const categoryServiceMock = {
      getAll: vi.fn().mockReturnValue(
        of([{ id: 3, subcategoryId: 2, name: 'Groceries', slug: 'groceries', description: '', isActive: true }]),
      ),
    };
    const discountServiceMock = {
      getAll: vi.fn().mockReturnValue(of([])),
    };
    const productServiceMock = {
      create: vi.fn().mockReturnValue(
        of({ statusCode: 201, message: 'Successfully created', response: null }),
      ),
      update: vi.fn(),
      getById: vi.fn(),
    };
    const taxGroupServiceMock = {
      getAll: vi.fn().mockReturnValue(of([])),
    };

    await TestBed.configureTestingModule({
      imports: [ProductDialogComponent],
      providers: [
        provideHttpClient(),
        { provide: MatDialogRef, useValue: dialogRefMock },
        { provide: MAT_DIALOG_DATA, useValue: {} },
        { provide: SupplierService, useValue: supplierServiceMock },
        { provide: ProductCategoryService, useValue: categoryServiceMock },
        { provide: DiscountService, useValue: discountServiceMock },
        { provide: TaxGroupService, useValue: taxGroupServiceMock },
        { provide: ProductService, useValue: productServiceMock },
      ],
    }).compileComponents();

    const notification = TestBed.inject(NotificationService);
    const errorSpy = vi.spyOn(notification, 'showError').mockImplementation(() => undefined);

    const fixture = TestBed.createComponent(ProductDialogComponent);
    fixture.detectChanges();

    const component = fixture.componentInstance as unknown as {
      form: {
        controls: {
          productName: { setValue: (v: string) => void };
          sku: { setValue: (v: string) => void };
          brandName: { setValue: (v: string) => void };
          supplierID: { setValue: (v: number) => void };
          productCategoryId: { setValue: (v: number) => void };
          unitOfMeasure: { setValue: (v: string) => void };
          isMultipleVariant: { setValue: (v: boolean) => void };
        };
      };
      addVariant: (initial?: {
        variant?: string;
        price?: number;
        stockValue?: number;
        Weight_in_kg?: number;
      }) => void;
      onSubmit: () => void;
    };

    component.form.controls.productName.setValue('Basmati Rice');
    component.form.controls.sku.setValue('RICE-BSM');
    component.form.controls.brandName.setValue('Royal');
    component.form.controls.supplierID.setValue(1);
    component.form.controls.productCategoryId.setValue(3);
    component.form.controls.unitOfMeasure.setValue('kg');
    component.form.controls.isMultipleVariant.setValue(true);

    // Submitting with no variants should fail validation
    component.onSubmit();
    expect(productServiceMock.create).not.toHaveBeenCalled();
    expect(errorSpy).toHaveBeenCalled();

    // Add variants and submit
    component.addVariant({ variant: '1 kg', price: 140, stockValue: 25, Weight_in_kg: 1 });
    component.addVariant({ variant: '5 kg', price: 650, stockValue: 10, Weight_in_kg: 5 });
    component.onSubmit();

    expect(productServiceMock.create).toHaveBeenCalledWith(
      expect.objectContaining({
        productName: 'Basmati Rice',
        unitOfMeasure: 'kg',
        price: null,
        stockValue: null,
        Weight_in_kg: 0,
        variantValue: 0,
        isMultipleVariant: true,
        variantList: [
          { variant: '1 kg', price: 140, stockValue: 25, Weight_in_kg: 1 },
          { variant: '5 kg', price: 650, stockValue: 10, Weight_in_kg: 5 },
        ],
      }),
    );
    expect(dialogRefMock.close).toHaveBeenCalledWith(true);
  });

  it('loads and updates an existing multi-variant product in Edit mode', async () => {
    const dialogRefMock = { close: vi.fn() };
    const supplierServiceMock = {
      getAll: vi.fn().mockReturnValue(
        of([{ id: 1, supplierLegalName: 'Apex Wholesale LLP', tradingName: 'Apex Wholesale' }]),
      ),
    };
    const categoryServiceMock = {
      getAll: vi.fn().mockReturnValue(
        of([{ id: 3, subcategoryId: 2, name: 'Groceries', slug: 'groceries', description: '', isActive: true }]),
      ),
    };
    const discountServiceMock = {
      getAll: vi.fn().mockReturnValue(of([])),
    };
    const productServiceMock = {
      create: vi.fn(),
      update: vi.fn().mockReturnValue(
        of({ statusCode: 200, message: 'Product updated', response: null }),
      ),
      getById: vi.fn().mockReturnValue(
        of({
          id: 77,
          supplierID: 1,
          productName: 'Basmati Rice',
          sku: 'RICE-BSM',
          globalIdentifier: '',
          brandName: 'Royal',
          productCategoryId: 3,
          shortDescription: '',
          longDescription: '',
          keyFeatures: [],
          images: [],
          productVideos: [],
          variantValue: 0,
          unitOfMeasure: 'kg',
          price: null,
          stockValue: null,
          isMultipleVariant: true,
          variantList: [
            { variant: '1 kg', price: 140, stockValue: 25, Weight_in_kg: 1 },
            { variant: '5 kg', price: 650, stockValue: 10, Weight_in_kg: 5 },
          ],
          taxGroupId: 4,
          autoDiscountId: null,
          isReturnEligible: false,
          returnConditions: [],
          isExchangeEligible: false,
          exchangeConditions: [],
          isActive: true,
        }),
      ),
    };
    const taxGroupServiceMock = {
      getAll: vi.fn().mockReturnValue(
        of([{ id: 4, taxCode: 'GST5', taxName: 'GST 5%', isActive: true }]),
      ),
    };

    await TestBed.configureTestingModule({
      imports: [ProductDialogComponent],
      providers: [
        provideHttpClient(),
        { provide: MatDialogRef, useValue: dialogRefMock },
        { provide: MAT_DIALOG_DATA, useValue: { id: 77 } },
        { provide: SupplierService, useValue: supplierServiceMock },
        { provide: ProductCategoryService, useValue: categoryServiceMock },
        { provide: DiscountService, useValue: discountServiceMock },
        { provide: TaxGroupService, useValue: taxGroupServiceMock },
        { provide: ProductService, useValue: productServiceMock },
      ],
    }).compileComponents();

    const fixture = TestBed.createComponent(ProductDialogComponent);
    fixture.detectChanges();

    const component = fixture.componentInstance as unknown as {
      addVariant: (initial?: {
        variant?: string;
        price?: number;
        stockValue?: number;
        Weight_in_kg?: number;
      }) => void;
      onSubmit: () => void;
    };

    component.addVariant({ variant: '10 kg', price: 1200, stockValue: 5, Weight_in_kg: 10 });
    component.onSubmit();

    expect(productServiceMock.update).toHaveBeenCalledWith(
      77,
      expect.objectContaining({
        isMultipleVariant: true,
        price: null,
        stockValue: null,
        Weight_in_kg: 0,
        taxGroupId: 4,
        variantList: [
          { variant: '1 kg', price: 140, stockValue: 25, Weight_in_kg: 1 },
          { variant: '5 kg', price: 650, stockValue: 10, Weight_in_kg: 5 },
          { variant: '10 kg', price: 1200, stockValue: 5, Weight_in_kg: 10 },
        ],
      }),
    );
    expect(dialogRefMock.close).toHaveBeenCalledWith(true);
  });
});
