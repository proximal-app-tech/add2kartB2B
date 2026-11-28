import { provideHttpClient } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { of } from 'rxjs';
import { NotificationService } from '../../../core/services/notification.service';
import { PrimaryCategoryService } from '../primary-category.service';
import { PrimaryCategoryDialogComponent } from './primary-category-dialog';

describe('PrimaryCategoryDialogComponent', () => {
  it('auto-generates slug from name until slug is manually edited', async () => {
    const dialogRefMock = { close: vi.fn() };
    const categoryServiceMock = {
      create: vi.fn().mockReturnValue(of({ statusCode: 201, message: 'Successfully created', response: null })),
      update: vi.fn(),
      getById: vi.fn(),
    };

    await TestBed.configureTestingModule({
      imports: [PrimaryCategoryDialogComponent],
      providers: [
        provideHttpClient(),
        { provide: MatDialogRef, useValue: dialogRefMock },
        { provide: MAT_DIALOG_DATA, useValue: {} },
        { provide: PrimaryCategoryService, useValue: categoryServiceMock },
      ],
    }).compileComponents();

    const notification = TestBed.inject(NotificationService);
    const successSpy = vi.spyOn(notification, 'showSuccess').mockImplementation(() => undefined);

    const fixture = TestBed.createComponent(PrimaryCategoryDialogComponent);
    fixture.detectChanges();

    const component = fixture.componentInstance as unknown as {
      form: {
        controls: {
          name: { setValue: (v: string) => void };
          slug: { value: string; setValue: (v: string) => void };
          description: { setValue: (v: string) => void };
        };
      };
      onSlugManualInput: () => void;
      onSubmit: () => void;
    };

    component.form.controls.name.setValue('Toy & Kids Play!');
    expect(component.form.controls.slug.value).toBe('toy-kids-play');

    component.onSlugManualInput();
    component.form.controls.slug.setValue('toys');
    component.form.controls.name.setValue('Toys Updated');
    expect(component.form.controls.slug.value).toBe('toys');

    component.form.controls.description.setValue('Toys for children');
    component.onSubmit();

    expect(categoryServiceMock.create).toHaveBeenCalledWith({
      name: 'Toys Updated',
      slug: 'toys',
      description: 'Toys for children',
      isActive: true,
    });
    expect(successSpy).toHaveBeenCalledWith('Successfully created');
    expect(dialogRefMock.close).toHaveBeenCalledWith(true);
  });

  it('fetches latest record via getById when opened in Edit mode', async () => {
    const dialogRefMock = { close: vi.fn() };
    const categoryServiceMock = {
      create: vi.fn(),
      update: vi.fn().mockReturnValue(of({ statusCode: 200, message: 'Updated', response: null })),
      getById: vi.fn().mockReturnValue(
        of({
          id: 7,
          name: 'Furnitures',
          slug: 'furnitures',
          description: 'Furnitures for home..',
          isActive: false,
        }),
      ),
    };

    await TestBed.configureTestingModule({
      imports: [PrimaryCategoryDialogComponent],
      providers: [
        provideHttpClient(),
        { provide: MatDialogRef, useValue: dialogRefMock },
        { provide: MAT_DIALOG_DATA, useValue: { id: 7 } },
        { provide: PrimaryCategoryService, useValue: categoryServiceMock },
      ],
    }).compileComponents();

    const fixture = TestBed.createComponent(PrimaryCategoryDialogComponent);
    fixture.detectChanges();

    expect(categoryServiceMock.getById).toHaveBeenCalledWith(7);
    const component = fixture.componentInstance as unknown as {
      form: { getRawValue: () => { name: string; slug: string; description: string; isActive: boolean } };
    };
    expect(component.form.getRawValue()).toEqual({
      name: 'Furnitures',
      slug: 'furnitures',
      description: 'Furnitures for home..',
      isActive: false,
    });
  });
});
