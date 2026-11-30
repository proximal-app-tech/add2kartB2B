import { provideHttpClient } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { MatChipInputEvent } from '@angular/material/chips';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { of } from 'rxjs';
import { NotificationService } from '../../../core/services/notification.service';
import { DiscountType } from '../discount.model';
import { DiscountService } from '../discount.service';
import { ProductService } from '../../products/product.service';
import { DiscountDialogComponent } from './discount-dialog';

describe('DiscountDialogComponent', () => {
  it('validates date range, dynamic percentage max, product ID chips, and ISO serialization', async () => {
    const dialogRefMock = { close: vi.fn() };
    const discountServiceMock = {
      create: vi.fn().mockReturnValue(
        of({ statusCode: 201, message: 'Successfully created', response: null }),
      ),
      update: vi.fn(),
      getById: vi.fn(),
    };

    await TestBed.configureTestingModule({
      imports: [DiscountDialogComponent],
      providers: [
        provideHttpClient(),
        { provide: MatDialogRef, useValue: dialogRefMock },
        { provide: MAT_DIALOG_DATA, useValue: {} },
        { provide: DiscountService, useValue: discountServiceMock },
        { provide: ProductService, useValue: { getAll: vi.fn().mockReturnValue(of([])) } },
      ],
    }).compileComponents();

    const notification = TestBed.inject(NotificationService);
    const successSpy = vi.spyOn(notification, 'showSuccess').mockImplementation(() => undefined);

    const fixture = TestBed.createComponent(DiscountDialogComponent);
    fixture.detectChanges();

    const component = fixture.componentInstance as unknown as {
      form: {
        invalid: boolean;
        hasError: (err: string) => boolean;
        controls: {
          discountName: { setValue: (v: string) => void };
          discountType: { setValue: (v: DiscountType) => void };
          discountValue: { invalid: boolean; setValue: (v: number) => void };
          startDate: { setValue: (v: Date) => void };
          endDate: { setValue: (v: Date) => void };
        };
      };
      productIds: () => number[];
      addProductId: (event: MatChipInputEvent) => void;
      removeProductId: (id: number) => void;
      onSubmit: () => void;
    };

    component.form.controls.discountName.setValue('NEW10%');
    component.form.controls.discountValue.setValue(150);
    expect(component.form.controls.discountValue.invalid).toBe(true);

    component.form.controls.discountType.setValue(DiscountType.Flat);
    expect(component.form.controls.discountValue.invalid).toBe(false);

    const start = new Date('2026-11-10T00:00:00.000Z');
    const invalidEnd = new Date('2026-11-08T00:00:00.000Z');
    component.form.controls.startDate.setValue(start);
    component.form.controls.endDate.setValue(invalidEnd);
    expect(component.form.hasError('dateRangeInvalid')).toBe(true);

    const validEnd = new Date('2026-11-12T00:00:00.000Z');
    component.form.controls.endDate.setValue(validEnd);
    expect(component.form.hasError('dateRangeInvalid')).toBe(false);

    const clearSpy = vi.fn();
    component.addProductId({
      value: '101, 202',
      chipInput: { clear: clearSpy } as unknown as MatChipInputEvent['chipInput'],
      input: document.createElement('input'),
    });
    expect(component.productIds()).toEqual([101, 202]);
    expect(clearSpy).toHaveBeenCalled();

    component.removeProductId(101);
    expect(component.productIds()).toEqual([202]);

    component.onSubmit();

    expect(discountServiceMock.create).toHaveBeenCalledWith({
      discountName: 'NEW10%',
      discountType: DiscountType.Flat,
      discountValue: 150,
      startDate: start.toISOString(),
      endDate: validEnd.toISOString(),
      autoDiscountProducts: [202],
      isActive: true,
    });
    expect(successSpy).toHaveBeenCalledWith('Successfully created');
    expect(dialogRefMock.close).toHaveBeenCalledWith(true);
  });

  it('loads discount via getById in Edit mode and converts ISO strings to Date objects', async () => {
    const dialogRefMock = { close: vi.fn() };
    const discountServiceMock = {
      create: vi.fn(),
      update: vi.fn(),
      getById: vi.fn().mockReturnValue(
        of({
          id: 5,
          discountName: 'NEW5%',
          discountType: DiscountType.Percentage,
          discountValue: 10,
          startDate: '2026-11-08T02:21:04.031Z',
          endDate: '2026-11-10T02:21:04.031Z',
          autoDiscountProducts: [15, 25],
          isActive: false,
        }),
      ),
    };

    await TestBed.configureTestingModule({
      imports: [DiscountDialogComponent],
      providers: [
        provideHttpClient(),
        { provide: MatDialogRef, useValue: dialogRefMock },
        { provide: MAT_DIALOG_DATA, useValue: { id: 5 } },
        { provide: DiscountService, useValue: discountServiceMock },
        { provide: ProductService, useValue: { getAll: vi.fn().mockReturnValue(of([])) } },
      ],
    }).compileComponents();

    const fixture = TestBed.createComponent(DiscountDialogComponent);
    fixture.detectChanges();

    expect(discountServiceMock.getById).toHaveBeenCalledWith(5);

    const component = fixture.componentInstance as unknown as {
      productIds: () => number[];
      form: {
        getRawValue: () => {
          discountName: string;
          discountType: DiscountType;
          discountValue: number | null;
          startDate: Date | null;
          endDate: Date | null;
          isActive: boolean;
        };
      };
    };

    const raw = component.form.getRawValue();
    expect(raw.discountName).toBe('NEW5%');
    expect(raw.discountType).toBe(DiscountType.Percentage);
    expect(raw.discountValue).toBe(10);
    expect(raw.startDate).toBeInstanceOf(Date);
    expect(raw.endDate).toBeInstanceOf(Date);
    expect(raw.isActive).toBe(false);
    expect(component.productIds()).toEqual([15, 25]);
  });

  it('opens the calendar popup when clicking Start Date input or End Date toggle', async () => {
    const dialogRefMock = { close: vi.fn() };
    const discountServiceMock = {
      create: vi.fn(),
      update: vi.fn(),
      getById: vi.fn(),
    };

    await TestBed.configureTestingModule({
      imports: [DiscountDialogComponent],
      providers: [
        provideHttpClient(),
        { provide: MatDialogRef, useValue: dialogRefMock },
        { provide: MAT_DIALOG_DATA, useValue: {} },
        { provide: DiscountService, useValue: discountServiceMock },
        { provide: ProductService, useValue: { getAll: vi.fn().mockReturnValue(of([])) } },
      ],
    }).compileComponents();

    const fixture = TestBed.createComponent(DiscountDialogComponent);
    fixture.detectChanges();

    const startInput = fixture.nativeElement.querySelector(
      'input[formControlName="startDate"]',
    ) as HTMLInputElement;
    startInput.click();
    fixture.detectChanges();
    await fixture.whenStable();

    expect(document.querySelector('mat-calendar')).not.toBeNull();
  });

  it('sends isActive: false when toggling Active Status off in Edit mode', async () => {
    const dialogRefMock = { close: vi.fn() };
    const discountServiceMock = {
      create: vi.fn(),
      update: vi.fn().mockReturnValue(
        of({ statusCode: 200, message: 'Updated', response: null }),
      ),
      getById: vi.fn().mockReturnValue(
        of({
          id: 5,
          discountName: 'NEW10%',
          discountType: DiscountType.Percentage,
          discountValue: 10,
          startDate: '2026-11-08T02:21:04.031Z',
          endDate: '2026-11-10T02:21:04.031Z',
          autoDiscountProducts: [],
          isActive: true,
        }),
      ),
    };

    await TestBed.configureTestingModule({
      imports: [DiscountDialogComponent],
      providers: [
        provideHttpClient(),
        { provide: MatDialogRef, useValue: dialogRefMock },
        { provide: MAT_DIALOG_DATA, useValue: { id: 5 } },
        { provide: DiscountService, useValue: discountServiceMock },
        { provide: ProductService, useValue: { getAll: vi.fn().mockReturnValue(of([])) } },
      ],
    }).compileComponents();

    const fixture = TestBed.createComponent(DiscountDialogComponent);
    fixture.detectChanges();

    const toggleButton = fixture.nativeElement.querySelector(
      'mat-slide-toggle button[role="switch"]',
    ) as HTMLButtonElement;
    expect(toggleButton).not.toBeNull();
    toggleButton.click();
    fixture.detectChanges();

    const component = fixture.componentInstance as unknown as {
      onSubmit: () => void;
    };
    component.onSubmit();

    expect(discountServiceMock.update).toHaveBeenCalledWith(
      5,
      expect.objectContaining({
        isActive: false,
      }),
    );
  });

  it('lists products linked via autoDiscountId inside the Edit dialog', async () => {
    const dialogRefMock = { close: vi.fn() };
    const discountServiceMock = {
      create: vi.fn(),
      update: vi.fn(),
      getById: vi.fn().mockReturnValue(
        of({
          id: 5,
          discountName: 'NEW10%',
          discountType: DiscountType.Percentage,
          discountValue: 10,
          startDate: '2026-11-08T02:21:04.031Z',
          endDate: '2026-11-10T02:21:04.031Z',
          autoDiscountProducts: [],
          isActive: true,
        }),
      ),
    };
    const productServiceMock = {
      getAll: vi.fn().mockReturnValue(
        of([
          {
            id: 10,
            supplierID: 1,
            productName: 'Sony WH-1000XM5',
            sku: 'SNY-XM5',
            globalIdentifier: '',
            brandName: 'Sony',
            productCategoryId: 1,
            shortDescription: '',
            longDescription: '',
            keyFeatures: [],
            images: [],
            productVideos: [],
            variantValue: 250,
            unitOfMeasure: 'g',
            price: 349.99,
            autoDiscountId: 5,
            isReturnEligible: false,
            returnConditions: [],
            isExchangeEligible: false,
            exchangeConditions: [],
            isActive: true,
          },
          {
            id: 11,
            supplierID: 1,
            productName: 'Unlinked Mouse',
            sku: 'MSE-1',
            globalIdentifier: '',
            brandName: 'Logi',
            productCategoryId: 1,
            shortDescription: '',
            longDescription: '',
            keyFeatures: [],
            images: [],
            productVideos: [],
            variantValue: 100,
            unitOfMeasure: 'g',
            price: 49.99,
            autoDiscountId: 99,
            isReturnEligible: false,
            returnConditions: [],
            isExchangeEligible: false,
            exchangeConditions: [],
            isActive: true,
          },
        ]),
      ),
    };

    await TestBed.configureTestingModule({
      imports: [DiscountDialogComponent],
      providers: [
        provideHttpClient(),
        { provide: MatDialogRef, useValue: dialogRefMock },
        { provide: MAT_DIALOG_DATA, useValue: { id: 5 } },
        { provide: DiscountService, useValue: discountServiceMock },
        { provide: ProductService, useValue: productServiceMock },
      ],
    }).compileComponents();

    const fixture = TestBed.createComponent(DiscountDialogComponent);
    fixture.detectChanges();

    const panel = fixture.nativeElement.querySelector('.assigned-products-panel') as HTMLElement;
    expect(panel).not.toBeNull();
    expect(panel.textContent).toContain('Sony WH-1000XM5');
    expect(panel.textContent).toContain('SNY-XM5');
    expect(panel.textContent).not.toContain('Unlinked Mouse');
  });
});
