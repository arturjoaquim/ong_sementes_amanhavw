import { CommonModule } from '@angular/common';
import { Component, input } from '@angular/core';
import { LucideIconData } from 'lucide-angular';

@Component({
  selector: 'app-detail-field',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="flex flex-col">
      <p class="text-xs text-muted-foreground">{{ label() }}</p>
      <p class="text-sm text-foreground mt-0.5">{{ value() }}</p>
    </div>
  `,
})
export class DetailFieldComponent {
  label = input<string>('');
  value = input<string | number | undefined | null>('');
  icon = input<LucideIconData>();
  iconBgColor = input<string>('bg-gray-50');
  iconColor = input<string>('text-gray-600');
}
