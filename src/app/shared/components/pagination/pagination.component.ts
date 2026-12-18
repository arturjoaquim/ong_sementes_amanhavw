import { Component, input, output } from '@angular/core';
import { ChevronLeft, ChevronRight, LucideAngularModule } from 'lucide-angular';
import { ButtonDirective } from '../../directives/button.directive';

@Component({
  selector: 'app-pagination',
  standalone: true,
  imports: [LucideAngularModule, ButtonDirective],
  template: `
    @if (totalElements() > 0) {
      <div class="flex flex-col sm:flex-row items-center justify-between gap-3 pt-4 border-t border-border">
        <p class="text-xs text-muted-foreground">
          {{ totalElements() }} registro(s) &bull; Página {{ page() + 1 }} de {{ Math.max(totalPages(), 1) }}
        </p>

        @if (totalPages() > 1) {
          <div class="flex items-center gap-2">
            <button
              appButton
              variant="outline"
              size="sm"
              (click)="goTo(page() - 1)"
              [disabled]="page() <= 0"
              class="flex items-center gap-1"
            >
              <lucide-icon [img]="icons.chevronLeft" [size]="16" />
              Anterior
            </button>
            <button
              appButton
              variant="outline"
              size="sm"
              (click)="goTo(page() + 1)"
              [disabled]="page() + 1 >= totalPages()"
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

  page = input<number>(0);
  totalElements = input<number>(0);
  totalPages = input<number>(0);

  pageChange = output<number>();

  goTo(nextPage: number): void {
    if (nextPage < 0 || nextPage >= this.totalPages()) {
      return;
    }
    this.pageChange.emit(nextPage);
  }
}
