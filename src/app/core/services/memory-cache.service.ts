import { Injectable } from '@angular/core';
import { Observable, of, tap } from 'rxjs';

interface CacheEntry<T> {
  value: T;
  expiresAt: number;
}

/**
 * Cache em memoria (RAM) com TTL curto para evitar requisicoes repetidas.
 * Nunca persiste dados em localStorage/sessionStorage e deve ser limpo no logout.
 */
@Injectable({ providedIn: 'root' })
export class MemoryCacheService {
  private readonly store = new Map<string, CacheEntry<unknown>>();

  get<T>(key: string): T | null {
    const entry = this.store.get(key);
    if (!entry) {
      return null;
    }
    if (Date.now() > entry.expiresAt) {
      this.store.delete(key);
      return null;
    }
    return entry.value as T;
  }

  set<T>(key: string, value: T, ttlMs: number): void {
    if (ttlMs <= 0) {
      this.store.delete(key);
      return;
    }
    this.store.set(key, {
      value,
      expiresAt: Date.now() + ttlMs,
    });
  }

  getOrLoad<T>(key: string, ttlMs: number, loader: () => Observable<T>): Observable<T> {
    if (ttlMs <= 0) {
      return loader();
    }
    const cached = this.get<T>(key);
    if (cached !== null) {
      return of(cached);
    }
    return loader().pipe(tap((value) => this.set(key, value, ttlMs)));
  }

  invalidatePrefix(prefix: string): void {
    for (const key of this.store.keys()) {
      if (key.startsWith(prefix)) {
        this.store.delete(key);
      }
    }
  }

  clear(): void {
    this.store.clear();
  }
}
