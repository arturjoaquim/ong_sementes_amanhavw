import { CommonModule } from '@angular/common';
import { Component, input } from '@angular/core';

@Component({
  selector: 'app-avatar',
  template: `<span
    [ngClass]="[
      hasExplicitSize() ? '' : 'size-10',
      'relative flex aspect-square shrink-0 overflow-hidden rounded-full',
      contentClass(),
    ]"
    ><ng-content></ng-content
  ></span>`,
  host: { class: 'inline-flex shrink-0' },
  standalone: true,
  imports: [CommonModule],
})
export class AvatarComponent {
  contentClass = input<string>('');

  hasExplicitSize(): boolean {
    return /\b(size-|w-|h-)/.test(this.contentClass());
  }
}

@Component({
  selector: 'app-avatar-fallback',
  template: `<span
    [ngClass]="[
      hasExplicitBg() ? '' : 'bg-muted',
      'flex size-full items-center justify-center rounded-full',
      contentClass(),
    ]"
    ><ng-content></ng-content
  ></span>`,
  host: { class: 'block size-full' },
  standalone: true,
  imports: [CommonModule],
})
export class AvatarFallbackComponent {
  contentClass = input<string>('');

  hasExplicitBg(): boolean {
    return /\bbg-/.test(this.contentClass());
  }
}
