import { provideHttpClient } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { of } from 'rxjs';
import { NotificationService } from '../../../core/services/notification.service';
import { ProductService } from '../../products/product.service';
import { SupplierService } from '../supplier.service';
import { SupplierDialogComponent } from './supplier-dialog';

describe('SupplierDialogComponent', () => {
  it('handles Same as Corporate Address, conditional FSSAI validation, and productIds submission', async () => {
    const dialogRefMock = { close: vi.fn() };
    const supplierServiceMock = {
      create: vi.fn().mockReturnValue(
        of({ statusCode: 201, message: 'Successfully created', response: null }),
      ),
      update: vi.fn(),
      getById: vi.fn(),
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
            autoDiscountId: null,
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
      imports: [SupplierDialogComponent],
      providers: [
        provideHttpClient(),
        { provide: MatDialogRef, useValue: dialogRefMock },
        { provide: MAT_DIALOG_DATA, useValue: {} },
        { provide: SupplierService, useValue: supplierServiceMock },
        { provide: ProductService, useValue: productServiceMock },
      ],
    }).compileComponents();

    const notification = TestBed.inject(NotificationService);
    const successSpy = vi.spyOn(notification, 'showSuccess').mockImplementation(() => undefined);

    const fixture = TestBed.createComponent(SupplierDialogComponent);
    fixture.detectChanges();

    const component = fixture.componentInstance as unknown as {
      form: {
        controls: {
          supplierLegalName: { setValue: (v: string) => void };
          tradingName: { setValue: (v: string) => void };
          corporateAddress: { setValue: (v: string) => void };
          corporateCity: { setValue: (v: string) => void };
          corporateState: { setValue: (v: string) => void };
          corporateZipCode: { setValue: (v: string) => void };
          warehouseAddress: { value: string };
          accountManager: { setValue: (v: string) => void };
          escalationContact: { setValue: (v: string) => void };
          accountingPayableContact: { setValue: (v: string) => void };
          isFSSAICertification: { setValue: (v: boolean) => void };
          fssaiCertificationNumber: {
            disabled: boolean;
            invalid: boolean;
            setValue: (v: string) => void;
          };
          taxIdentificationNumber: { setValue: (v: string) => void };
          bankAccountName: { setValue: (v: string) => void };
          bankAccountNumber: { setValue: (v: string) => void };
          bankName: { setValue: (v: string) => void };
          ifscCode: { setValue: (v: string) => void };
          productIds: { setValue: (v: number[]) => void };
        };
      };
      onSameAddressToggle: (checked: boolean) => void;
      onSubmit: () => void;
    };

    expect(component.form.controls.fssaiCertificationNumber.disabled).toBe(true);

    component.form.controls.supplierLegalName.setValue('Sannila Infotainments');
    component.form.controls.tradingName.setValue('Sannila Info');
    component.form.controls.corporateAddress.setValue('S.No 142, Santhi Medu');
    component.onSameAddressToggle(true);
    expect(component.form.controls.warehouseAddress.value).toBe('S.No 142, Santhi Medu');

    component.form.controls.corporateCity.setValue('Coimbatore');
    component.form.controls.corporateState.setValue('Tamil Nadu');
    component.form.controls.corporateZipCode.setValue('641019');
    component.form.controls.accountManager.setValue('Sanjai');
    component.form.controls.escalationContact.setValue('9171077788');
    component.form.controls.accountingPayableContact.setValue('9171077788');
    component.form.controls.taxIdentificationNumber.setValue('CVJ234WD');
    component.form.controls.bankAccountName.setValue('Proximal Solutions LLP');
    component.form.controls.bankAccountNumber.setValue('123456789');
    component.form.controls.bankName.setValue('Axis Bank Ltd');
    component.form.controls.ifscCode.setValue('AXIS1234');

    component.form.controls.isFSSAICertification.setValue(true);
    expect(component.form.controls.fssaiCertificationNumber.disabled).toBe(false);
    expect(component.form.controls.fssaiCertificationNumber.invalid).toBe(true);
    component.form.controls.fssaiCertificationNumber.setValue('ABCD12345567');

    component.form.controls.productIds.setValue([10]);
    component.onSubmit();

    expect(supplierServiceMock.create).toHaveBeenCalledWith(
      expect.objectContaining({
        supplierLegalName: 'Sannila Infotainments',
        tradingName: 'Sannila Info',
        warehouseAddress: 'S.No 142, Santhi Medu',
        isFSSAICertification: true,
        fssaiCertificationNumber: 'ABCD12345567',
        productIds: [10],
      }),
    );
    expect(successSpy).toHaveBeenCalledWith('Successfully created');
    expect(dialogRefMock.close).toHaveBeenCalledWith(true);
  });

  it('loads supplier via getById in Edit mode', async () => {
    const dialogRefMock = { close: vi.fn() };
    const supplierServiceMock = {
      create: vi.fn(),
      update: vi.fn(),
      getById: vi.fn().mockReturnValue(
        of({
          id: 5,
          supplierLegalName: 'Sannila Infotainments',
          tradingName: 'Sannila Info',
          corporateAddress: 'Addr 1',
          corporateCity: 'Coimbatore',
          corporateState: 'Tamil Nadu',
          corporateZipCode: '641019',
          corporateCountry: 'India',
          warehouseAddress: 'Addr 1',
          accountManager: 'Sanjai',
          escalationContact: '9171077788',
          accountingPayableContact: '9171077788',
          isFSSAICertification: false,
          fssaiCertificationNumber: '',
          countryOfOrigin: 'India',
          taxIdentificationNumber: 'CVJ234WD',
          bankAccountNumber: '123456789',
          bankAccountName: 'Proximal Solutions LLP',
          bankName: 'Axis Bank Ltd',
          ifscCode: 'AXIS1234',
          swiftCode: '',
          productIds: [10],
        }),
      ),
    };
    const productServiceMock = {
      getAll: vi.fn().mockReturnValue(of([])),
    };

    await TestBed.configureTestingModule({
      imports: [SupplierDialogComponent],
      providers: [
        provideHttpClient(),
        { provide: MatDialogRef, useValue: dialogRefMock },
        { provide: MAT_DIALOG_DATA, useValue: { id: 5 } },
        { provide: SupplierService, useValue: supplierServiceMock },
        { provide: ProductService, useValue: productServiceMock },
      ],
    }).compileComponents();

    const fixture = TestBed.createComponent(SupplierDialogComponent);
    fixture.detectChanges();

    expect(supplierServiceMock.getById).toHaveBeenCalledWith(5);
    const component = fixture.componentInstance as unknown as {
      form: { controls: { tradingName: { value: string }; productIds: { value: number[] } } };
    };
    expect(component.form.controls.tradingName.value).toBe('Sannila Info');
    expect(component.form.controls.productIds.value).toEqual([10]);
  });
});
