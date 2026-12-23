import { CommonModule } from '@angular/common';
import { Component, input } from '@angular/core';

@Component({
  selector: 'app-page-layout',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="space-y-6">
      <!-- Page Header (G Suite) -->
      <div class="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-4 border-b border-[#C1C6D6]">
        <div class="flex items-center gap-3.5">
          <div class="flex items-center justify-center w-10 h-10 rounded-xl bg-[#E8F0FE] text-[#005BBF] shrink-0">
            <ng-content select="[page-icon]" />
          </div>
          <div>
            <h1 class="font-display text-2xl font-semibold tracking-tight text-[#191C23]">{{ title() }}</h1>
            @if (description()) {
              <p class="text-sm text-[#414754] mt-0.5">{{ description() }}</p>
            }
          </div>
        </div>

        <!-- Page Actions (New Record, Export, etc.) -->
        <div class="flex items-center gap-2.5 self-start sm:self-auto">
          <ng-content select="[page-actions]" />
        </div>
      </div>

      <!-- Search & Filters Container (Optional projection) -->
      <div>
        <ng-content select="[page-filters]" />
      </div>

      <!-- Main Content (Table / List) -->
      <div>
        <ng-content />
      </div>
    </div>
  `,
})
export class PageLayoutComponent {
  title = input.required<string>();
  description = input<string>('');
}
