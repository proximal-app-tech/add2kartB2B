import { Service } from '@angular/core';
import { BaseCrudService } from '../../core/services/base-crud.service';
import { PrimaryCategory, PrimaryCategoryRequest } from './primary-category.model';

@Service()
export class PrimaryCategoryService extends BaseCrudService<
  PrimaryCategory,
  PrimaryCategoryRequest
> {
  protected readonly endpoint = '/primaryCategories';
}
