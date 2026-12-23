import { Component, input, output } from '@angular/core';
import { Tab } from '../../types/tab.type';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-tabs',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="border-b border-border">
      <nav class="-mb-px flex space-x-8 flex-wrap" aria-label="Tabs">
        @for (tab of tabs(); track tab.id) {
          <button
            (click)="selectTab(tab.id)"
            [ngClass]="
              activeTab() === tab.id
                ? 'border-primary text-primary'
                : 'border-transparent text-muted-foreground hover:text-foreground hover:border-border'
            "
            class="whitespace-nowrap pb-3 pt-1 px-1 border-b-2 font-medium text-sm transition-colors cursor-pointer"
          >
            {{ tab.label }}
          </button>
        }
      </nav>
    </div>
  `,
})
export class TabsComponent {
  tabs = input<Tab[]>([]);
  activeTab = input<string | null>(null);
  tabChange = output<string>();

  selectTab(tabId: string): void {
    this.tabChange.emit(tabId);
  }
}
