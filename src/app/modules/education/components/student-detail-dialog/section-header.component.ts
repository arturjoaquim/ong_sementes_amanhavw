import { Component, input, output } from '@angular/core';
import { CommonModule } from '@angular/common';
import { LucideAngularModule, Pencil } from 'lucide-angular';

@Component({
  selector: 'app-section-header',
  standalone: true,
  imports: [CommonModule, LucideAngularModule],
  template: `
    <div class="flex items-center justify-between mb-4">
      <h4 class="text-base font-semibold text-foreground">
        <ng-content></ng-content>
      </h4>
      @if (showEditButton()) {
        <button
          type="button"
          (click)="edit.emit()"
          class="inline-flex items-center gap-1.5 text-sm text-primary font-medium px-3 py-1 rounded-full hover:bg-[#e8f0fe] transition-colors cursor-pointer"
        >
          <lucide-icon [img]="icons.pencil" [size]="14"></lucide-icon>
          <span>Editar</span>
        </button>
      }
    </div>
  `,
})
export class SectionHeaderComponent {
  showEditButton = input<boolean>(true);
  edit = output<void>();
  icons = {
    pencil: Pencil,
  };
}
