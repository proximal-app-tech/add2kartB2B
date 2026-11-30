import { provideHttpClient } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { of } from 'rxjs';
import { NotificationService } from '../../../core/services/notification.service';
import { TaxGroupService } from '../tax-group.service';
import { TaxGroupDialogComponent } from './tax-group-dialog';

describe('TaxGroupDialogComponent', () => {
  it('creates a tax group and shows success notification', async () => {
    const dialogRefMock = { close: vi.fn() };
    const taxGroupServiceMock = {
      create: vi.fn().mockReturnValue(
        of({ statusCode: 201, message: 'Successfully created', response: null }),
      ),
      update: vi.fn(),
      getById: vi.fn(),
    };

    await TestBed.configureTestingModule({
      imports: [TaxGroupDialogComponent],
      providers: [
        provideHttpClient(),
        { provide: MatDialogRef, useValue: dialogRefMock },
        { provide: MAT_DIALOG_DATA, useValue: {} },
        { provide: TaxGroupService, useValue: taxGroupServiceMock },
      ],
    }).compileComponents();

    const notification = TestBed.inject(NotificationService);
    const successSpy = vi.spyOn(notification, 'showSuccess').mockImplementation(() => undefined);

    const fixture = TestBed.createComponent(TaxGroupDialogComponent);
    fixture.detectChanges();

    const component = fixture.componentInstance as unknown as {
      form: {
        controls: {
          taxCode: { setValue: (v: string) => void };
          taxName: { setValue: (v: string) => void };
        };
      };
      onSubmit: () => void;
    };

    component.form.controls.taxCode.setValue('GST18');
    component.form.controls.taxName.setValue('GST 18%');
    component.onSubmit();

    expect(taxGroupServiceMock.create).toHaveBeenCalledWith({
      taxCode: 'GST18',
      taxName: 'GST 18%',
      isActive: true,
    });
    expect(successSpy).toHaveBeenCalledWith('Successfully created');
    expect(dialogRefMock.close).toHaveBeenCalledWith(true);
  });

  it('fetches latest tax group via getById in Edit mode', async () => {
    const dialogRefMock = { close: vi.fn() };
    const taxGroupServiceMock = {
      create: vi.fn(),
      update: vi.fn(),
      getById: vi.fn().mockReturnValue(
        of({ id: 3, taxCode: 'CESS2', taxName: 'Cess 2%', isActive: false }),
      ),
    };

    await TestBed.configureTestingModule({
      imports: [TaxGroupDialogComponent],
      providers: [
        provideHttpClient(),
        { provide: MatDialogRef, useValue: dialogRefMock },
        { provide: MAT_DIALOG_DATA, useValue: { id: 3 } },
        { provide: TaxGroupService, useValue: taxGroupServiceMock },
      ],
    }).compileComponents();

    const fixture = TestBed.createComponent(TaxGroupDialogComponent);
    fixture.detectChanges();

    expect(taxGroupServiceMock.getById).toHaveBeenCalledWith(3);
    const component = fixture.componentInstance as unknown as {
      form: { getRawValue: () => { taxCode: string; taxName: string; isActive: boolean } };
    };
    expect(component.form.getRawValue()).toEqual({
      taxCode: 'CESS2',
      taxName: 'Cess 2%',
      isActive: false,
    });
  });
});
