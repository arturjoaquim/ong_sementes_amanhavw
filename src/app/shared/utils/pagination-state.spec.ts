import { of } from 'rxjs';
import { createPaginationState } from './pagination-state';
import { PagedResponse } from '../types/paged-response.type';

describe('PaginationState', () => {
  it('should update computed signals when setResult is called', () => {
    const pagination = createPaginationState<string>({ pageSize: 5 });
    const response: PagedResponse<string> = {
      content: ['a', 'b'],
      page: 1,
      size: 5,
      totalElements: 12,
      totalPages: 3,
    };

    pagination.setResult(response);

    expect(pagination.items()).toEqual(['a', 'b']);
    expect(pagination.page()).toBe(1);
    expect(pagination.size()).toBe(5);
    expect(pagination.totalElements()).toBe(12);
    expect(pagination.totalPages()).toBe(3);
    expect(pagination.first()).toBe(5);
  });

  it('should fetch and update state when fetcher is provided', () => {
    const fetcher = jasmine.createSpy('fetcher').and.returnValue(
      of({
        content: ['item-1'],
        page: 2,
        size: 10,
        totalElements: 25,
        totalPages: 3,
      }),
    );

    const pagination = createPaginationState<string>({ fetcher });
    pagination.loadPage(2);

    expect(fetcher).toHaveBeenCalledWith(2, 10);
    expect(pagination.items()).toEqual(['item-1']);
    expect(pagination.page()).toBe(2);
  });

  it('should guard out-of-bounds navigation in goTo', () => {
    const onPageChange = jasmine.createSpy('onPageChange');
    const pagination = createPaginationState<string>({ onPageChange });
    pagination.setResult({
      content: ['a'],
      page: 0,
      size: 10,
      totalElements: 15,
      totalPages: 2,
    });

    pagination.goTo(-1);
    pagination.goTo(2);
    expect(onPageChange).not.toHaveBeenCalled();

    pagination.goTo(1);
    expect(onPageChange).toHaveBeenCalledWith(1, 10);
  });
});
