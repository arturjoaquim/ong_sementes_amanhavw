import { provideZonelessChangeDetection } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { MemoryCacheService } from './memory-cache.service';

describe('MemoryCacheService', () => {
  let service: MemoryCacheService;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideZonelessChangeDetection()],
    });
    service = TestBed.inject(MemoryCacheService);
  });

  it('deve retornar valor em cache dentro do TTL e evitar nova chamada ao loader', () => {
    let calls = 0;
    const loader = () => {
      calls += 1;
      return of({ ok: true });
    };

    service.getOrLoad('search:artur', 30_000, loader).subscribe();
    service.getOrLoad('search:artur', 30_000, loader).subscribe();

    expect(calls).toBe(1);
  });

  it('deve invalidar por prefixo e limpar tudo no clear()', () => {
    service.set('students:q=ma', [1], 30_000);
    service.set('workshops:q=in', [2], 30_000);

    service.invalidatePrefix('students:');
    expect(service.get('students:q=ma')).toBeNull();
    expect(service.get('workshops:q=in')).toEqual([2]);

    service.clear();
    expect(service.get('workshops:q=in')).toBeNull();
  });

  it('deve ignorar cache quando ttlMs for menor ou igual a zero', () => {
    let calls = 0;
    const loader = () => {
      calls += 1;
      return of({ ok: true });
    };

    service.getOrLoad('disabled:key', 0, loader).subscribe();
    service.getOrLoad('disabled:key', 0, loader).subscribe();

    expect(calls).toBe(2);
    expect(service.get('disabled:key')).toBeNull();
  });
});
