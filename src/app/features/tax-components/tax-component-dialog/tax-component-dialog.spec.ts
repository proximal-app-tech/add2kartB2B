import { provideHttpClient } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { of } from 'rxjs';
import { NotificationService } from '../../../core/services/notification.service';
import { TaxGroupService } from '../../tax-groups/tax-group.service';
import { TaxComponentService } from '../tax-component.service';
import { TaxComponentDialogComponent } from './tax-component-dialog';

describe('TaxComponentDialogComponent', () => {
  it('loads active tax groups in Add mode and creates a tax component', async () => {
    const dialogRefMock = { close: vi.fn() };
    const taxGroupServiceMock = {
      getAll: vi.fn().mockReturnValue(
        of([
          { id: 1, taxCode: 'GST18', taxName: 'GST 18%', isActive: true },
          { id: 2, taxCode: 'OLD', taxName: 'Archived Tax', isActive: false },
        ]),
      ),
    };
    const taxComponentServiceMock = {
      create: vi.fn().mockReturnValue(
        of({ statusCode: 201, message: 'Successfully created', response: null }),
      ),
      update: vi.fn(),
      getById: vi.fn(),
    };

    await TestBed.configureTestingModule({
      imports: [TaxComponentDialogComponent],
      providers: [
        provideHttpClient(),
        { provide: MatDialogRef, useValue: dialogRefMock },
        { provide: MAT_DIALOG_DATA, useValue: {} },
        { provide: TaxGroupService, useValue: taxGroupServiceMock },
        { provide: TaxComponentService, useValue: taxComponentServiceMock },
      ],
    }).compileComponents();

    const notification = TestBed.inject(NotificationService);
    const successSpy = vi.spyOn(notification, 'showSuccess').mockImplementation(() => undefined);

    const fixture = TestBed.createComponent(TaxComponentDialogComponent);
    fixture.detectChanges();

    const component = fixture.componentInstance as unknown as {
      taxGroups: () => { id: number }[];
      form: {
        controls: {
          taxGroupId: { setValue: (v: number) => void };
          componentCode: { setValue: (v: string) => void };
          componentName: { setValue: (v: string) => void };
          ratePercent: { setValue: (v: number) => void };
          sortOrder: { value: number; setValue: (v: number) => void };
        };
      };
      onSubmit: () => void;
    };

    expect(component.taxGroups().map((g) => g.id)).toEqual([1]);
    expect(component.form.controls.sortOrder.value).toBe(1);

    component.form.controls.taxGroupId.setValue(1);
    component.form.controls.componentCode.setValue('cgst9');
    component.form.controls.componentName.setValue('CGST');
    component.form.controls.ratePercent.setValue(9);
    component.onSubmit();

    expect(taxComponentServiceMock.create).toHaveBeenCalledWith({
      taxGroupId: 1,
      componentCode: 'cgst9',
      componentName: 'CGST',
      ratePercent: 9,
      sortOrder: 1,
    });
    expect(successSpy).toHaveBeenCalledWith('Successfully created');
    expect(dialogRefMock.close).toHaveBeenCalledWith(true);
  });

  it('loads tax groups and tax component in parallel via forkJoin in Edit mode', async () => {
    const dialogRefMock = { close: vi.fn() };
    const taxGroupServiceMock = {
      getAll: vi.fn().mockReturnValue(
        of([{ id: 1, taxCode: 'GST18', taxName: 'GST 18%', isActive: true }]),
      ),
    };
    const taxComponentServiceMock = {
      create: vi.fn(),
      update: vi.fn(),
      getById: vi.fn().mockReturnValue(
        of({
          id: 8,
          taxGroupId: 1,
          componentCode: 'sgst9',
          componentName: 'SGST',
          ratePercent: 9,
          sortOrder: 2,
        }),
      ),
    };

    await TestBed.configureTestingModule({
      imports: [TaxComponentDialogComponent],
      providers: [
        provideHttpClient(),
        { provide: MatDialogRef, useValue: dialogRefMock },
        { provide: MAT_DIALOG_DATA, useValue: { id: 8 } },
        { provide: TaxGroupService, useValue: taxGroupServiceMock },
        { provide: TaxComponentService, useValue: taxComponentServiceMock },
      ],
    }).compileComponents();

    const fixture = TestBed.createComponent(TaxComponentDialogComponent);
    fixture.detectChanges();

    expect(taxGroupServiceMock.getAll).toHaveBeenCalled();
    expect(taxComponentServiceMock.getById).toHaveBeenCalledWith(8);

    const component = fixture.componentInstance as unknown as {
      form: {
        getRawValue: () => {
          taxGroupId: number | string | null;
          componentCode: string;
          componentName: string;
          ratePercent: number | null;
          sortOrder: number;
        };
      };
    };

    expect(component.form.getRawValue()).toEqual({
      taxGroupId: 1,
      componentCode: 'sgst9',
      componentName: 'SGST',
      ratePercent: 9,
      sortOrder: 2,
    });
  });

  it('allows selecting a Tax Group from the MatSelect dropdown in the DOM', async () => {
    const dialogRefMock = { close: vi.fn() };
    const taxGroupServiceMock = {
      getAll: vi.fn().mockReturnValue(
        of([
          { id: 1, taxCode: 'GST18', taxName: 'GST 18%', isActive: true },
          { id: 2, taxCode: 'GST5', taxName: 'GST 5%', isActive: true },
        ]),
      ),
    };
    const taxComponentServiceMock = {
      create: vi.fn(),
      update: vi.fn(),
      getById: vi.fn(),
    };

    await TestBed.configureTestingModule({
      imports: [TaxComponentDialogComponent],
      providers: [
        provideHttpClient(),
        { provide: MatDialogRef, useValue: dialogRefMock },
        { provide: MAT_DIALOG_DATA, useValue: {} },
        { provide: TaxGroupService, useValue: taxGroupServiceMock },
        { provide: TaxComponentService, useValue: taxComponentServiceMock },
      ],
    }).compileComponents();

    const fixture = TestBed.createComponent(TaxComponentDialogComponent);
    fixture.detectChanges();

    const trigger = fixture.nativeElement.querySelector('mat-select') as HTMLElement;
    trigger.click();
    fixture.detectChanges();

    const options = Array.from(document.querySelectorAll('mat-option')) as HTMLElement[];
    expect(options.length).toBe(2);
    options[1].click();
    fixture.detectChanges();

    const component = fixture.componentInstance as unknown as {
      form: { controls: { taxGroupId: { value: number | string | null } } };
    };
    expect(component.form.controls.taxGroupId.value).toBe(2);
  });

  it('populates fields from fallback item when Edit dialog has empty id', async () => {
    const dialogRefMock = { close: vi.fn() };
    const taxGroupServiceMock = {
      getAll: vi.fn().mockReturnValue(
        of([{ id: 3, taxCode: 'GST12', taxName: 'GST 12%', isActive: true }]),
      ),
    };
    const taxComponentServiceMock = {
      create: vi.fn(),
      update: vi.fn(),
      getById: vi.fn(),
    };

    await TestBed.configureTestingModule({
      imports: [TaxComponentDialogComponent],
      providers: [
        provideHttpClient(),
        { provide: MatDialogRef, useValue: dialogRefMock },
        {
          provide: MAT_DIALOG_DATA,
          useValue: {
            id: '',
            item: {
              id: '',
              taxGroupId: 3,
              componentCode: 'cgst6',
              componentName: 'CGST',
              ratePercent: 6,
              sortOrder: 1,
            },
          },
        },
        { provide: TaxGroupService, useValue: taxGroupServiceMock },
        { provide: TaxComponentService, useValue: taxComponentServiceMock },
      ],
    }).compileComponents();

    const fixture = TestBed.createComponent(TaxComponentDialogComponent);
    fixture.detectChanges();

    expect(taxComponentServiceMock.getById).not.toHaveBeenCalled();
    const component = fixture.componentInstance as unknown as {
      form: {
        getRawValue: () => {
          taxGroupId: number | string | null;
          componentCode: string;
          componentName: string;
          ratePercent: number | null;
          sortOrder: number;
        };
      };
    };

    expect(component.form.getRawValue()).toEqual({
      taxGroupId: 3,
      componentCode: 'cgst6',
      componentName: 'CGST',
      ratePercent: 6,
      sortOrder: 1,
    });
  });
});
