import { Component, input } from '@angular/core';
import { ChevronLeft, ChevronRight, LucideAngularModule } from 'lucide-angular';
import { ButtonDirective } from '../../directives/button.directive';
import { PaginationSource } from '../../utils/pagination-state';

@Component({
  selector: 'app-pagination',
  standalone: true,
  imports: [LucideAngularModule, ButtonDirective],
  template: `
    @if (state().totalElements() > 0) {
      <div class="flex flex-col sm:flex-row items-center justify-between gap-3 pt-4 border-t border-border">
        <p class="text-xs text-muted-foreground">
          {{ state().totalElements() }} registro(s) &bull; Página {{ state().page() + 1 }} de {{ Math.max(state().totalPages(), 1) }}
        </p>

        @if (state().totalPages() > 1) {
          <div class="flex items-center gap-2">
            <button
              appButton
              variant="outline"
              size="sm"
              (click)="state().goTo(state().page() - 1)"
              [disabled]="state().page() <= 0"
              class="flex items-center gap-1"
            >
              <lucide-icon [img]="icons.chevronLeft" [size]="16" />
              Anterior
            </button>
            <button
              appButton
              variant="outline"
              size="sm"
              (click)="state().goTo(state().page() + 1)"
              [disabled]="state().page() + 1 >= state().totalPages()"
              class="flex items-center gap-1"
            >
              Próxima
              <lucide-icon [img]="icons.chevronRight" [size]="16" />
            </button>
          </div>
        }
      </div>
    }
  `,
})
export class PaginationComponent {
  protected readonly Math = Math;
  readonly icons = { chevronLeft: ChevronLeft, chevronRight: ChevronRight };

  state = input.required<PaginationSource>();
}
