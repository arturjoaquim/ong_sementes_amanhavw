import { AnimationBuilder } from '@angular/animations';
import { TestBed } from '@angular/core/testing';
import { appConfig } from './app.config';

describe('appConfig', () => {
  it('deve registrar provideAnimationsAsync para suportar fechamento de overlays PrimeNG', () => {
    TestBed.configureTestingModule({
      providers: [...appConfig.providers],
    });

    const animationBuilder = TestBed.inject(AnimationBuilder, null, { optional: true });
    expect(animationBuilder).not.toBeNull();
  });
});
