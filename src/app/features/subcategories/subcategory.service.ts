import { Service } from '@angular/core';
import { BaseCrudService } from '../../core/services/base-crud.service';
import { Subcategory, SubcategoryRequest } from './subcategory.model';

@Service()
export class SubcategoryService extends BaseCrudService<Subcategory, SubcategoryRequest> {
  protected readonly endpoint = '/subcategories';
}
