import { Component, input, output } from '@angular/core';
import { CommonModule } from '@angular/common';
import { LucideAngularModule, ChevronDown, Pencil, Trash2 } from 'lucide-angular';

@Component({
  selector: 'app-accordion-item',
  standalone: true,
  imports: [CommonModule, LucideAngularModule],
  template: `
    <div class="border border-border rounded-md bg-card overflow-hidden">
      <div class="w-full flex items-center justify-between px-4 py-3 text-left transition-colors hover:bg-[#f2f3fd]/40">
        <button
          type="button"
          class="grow cursor-pointer text-left bg-transparent border-0 p-0 text-sm font-medium text-foreground"
          (click)="toggled.emit()"
        >
          <ng-content select="app-accordion-header"></ng-content>
        </button>

        <div class="flex items-center gap-1.5 ml-3 shrink-0">
          @if (showEditButton()) {
            <button
              type="button"
              (click)="edit.emit(); $event.stopPropagation()"
              class="p-1.5 rounded-full text-muted-foreground hover:bg-[#e8f0fe] hover:text-primary transition-colors cursor-pointer"
              title="Editar"
              aria-label="Editar"
            >
              <lucide-icon [img]="icons.pencil" [size]="15"></lucide-icon>
            </button>
          }

          @if (showRemoveButton()) {
            <button
              type="button"
              (click)="remove.emit(); $event.stopPropagation()"
              class="p-1.5 rounded-full text-muted-foreground hover:bg-red-50 hover:text-red-600 transition-colors cursor-pointer"
              title="Remover"
              aria-label="Remover"
            >
              <lucide-icon [img]="icons.trash2" [size]="15"></lucide-icon>
            </button>
          }

          <button
            type="button"
            (click)="toggled.emit()"
            class="p-1.5 rounded-full text-muted-foreground hover:bg-[#e8f0fe] hover:text-primary transition-colors cursor-pointer"
            [attr.aria-expanded]="isOpen()"
            aria-label="Expandir ou recolher"
          >
            <lucide-icon
              [img]="icons.chevronDown"
              [size]="18"
              class="transition-transform"
              [class.rotate-180]="isOpen()"
            ></lucide-icon>
          </button>
        </div>
      </div>

      @if (isOpen()) {
        <div class="p-4 border-t border-border bg-muted/20">
          <ng-content select="app-accordion-body"></ng-content>
        </div>
      }
    </div>
  `,
})
export class AccordionComponent {
  isOpen = input.required<boolean>();
  showEditButton = input<boolean>(false);
  showRemoveButton = input<boolean>(false);
  toggled = output<void>();
  edit = output<void>();
  remove = output<void>();
  icons = { chevronDown: ChevronDown, pencil: Pencil, trash2: Trash2 };
}

@Component({
  selector: 'app-accordion-header',
  standalone: true,
  imports: [CommonModule],
  template: ` <ng-content></ng-content> `,
})
export class AccordionHeaderComponent {}

@Component({
  selector: 'app-accordion-body',
  standalone: true,
  imports: [CommonModule],
  template: ` <ng-content></ng-content>`,
})
export class AccordionBodyComponent {}
