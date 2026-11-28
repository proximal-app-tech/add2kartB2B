import { TestBed } from '@angular/core/testing';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { ConfirmDialogComponent } from './confirm-dialog';

describe('ConfirmDialogComponent', () => {
  it('renders title and message and returns confirmation boolean', async () => {
    const dialogRefMock = { close: vi.fn() };

    await TestBed.configureTestingModule({
      imports: [ConfirmDialogComponent],
      providers: [
        { provide: MatDialogRef, useValue: dialogRefMock },
        {
          provide: MAT_DIALOG_DATA,
          useValue: {
            title: 'Delete Record',
            message: 'Proceed with deletion?',
            confirmLabel: 'Delete',
          },
        },
      ],
    }).compileComponents();

    const fixture = TestBed.createComponent(ConfirmDialogComponent);
    fixture.detectChanges();

    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.querySelector('.confirm-title')?.textContent).toContain('Delete Record');
    expect(compiled.querySelector('.confirm-message')?.textContent).toContain('Proceed with deletion?');

    const confirmBtn = compiled.querySelector('.confirm-submit-btn') as HTMLButtonElement;
    confirmBtn.click();
    expect(dialogRefMock.close).toHaveBeenCalledWith(true);
  });
});
