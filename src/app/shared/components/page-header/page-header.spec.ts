import { TestBed } from '@angular/core/testing';
import { PageHeaderComponent } from './page-header';

describe('PageHeaderComponent', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [PageHeaderComponent],
    }).compileComponents();
  });

  it('renders title, subtitle, and emits actionClick on button click', () => {
    const fixture = TestBed.createComponent(PageHeaderComponent);
    fixture.componentRef.setInput('title', 'Primary Categories');
    fixture.componentRef.setInput('subtitle', 'Manage root categories');
    fixture.componentRef.setInput('actionLabel', 'Add New');
    fixture.detectChanges();

    let clicked = false;
    fixture.componentInstance.actionClick.subscribe(() => {
      clicked = true;
    });

    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.querySelector('h1')?.textContent).toContain('Primary Categories');
    expect(compiled.querySelector('.page-subtitle')?.textContent).toContain('Manage root categories');

    const button = compiled.querySelector('.page-action-btn') as HTMLButtonElement;
    button.click();
    expect(clicked).toBe(true);
  });
});
