import { Service } from '@angular/core';
import { BaseCrudService } from '../../core/services/base-crud.service';
import { ProductCategory, ProductCategoryRequest } from './product-category.model';

@Service()
export class ProductCategoryService extends BaseCrudService<
  ProductCategory,
  ProductCategoryRequest
> {
  protected readonly endpoint = '/ProductCategories';
}
