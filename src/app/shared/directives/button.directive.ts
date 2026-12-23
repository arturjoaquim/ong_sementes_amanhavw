import { computed, Directive, input } from '@angular/core';
import { cva, VariantProps } from 'class-variance-authority';
import { cn } from '../utils/cn.util';

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-full text-sm font-medium transition-colors disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg:not([class*='size-'])]:size-4 shrink-0 [&_svg]:shrink-0 outline-none focus-visible:border-ring focus-visible:ring-ring/50 focus-visible:ring-[3px] aria-invalid:ring-destructive/20 dark:aria-invalid:ring-destructive/40 aria-invalid:border-destructive cursor-pointer",
  {
    variants: {
      variant: {
        default: 'bg-primary text-primary-foreground hover:bg-[#005bbf]',
        destructive:
          'bg-destructive text-white hover:bg-destructive/90 focus-visible:ring-destructive/20 dark:focus-visible:ring-destructive/40 dark:bg-destructive/60',
        outline: 'border border-border bg-card text-primary hover:bg-[#e8f0fe]',
        secondary: 'border border-border bg-card text-foreground hover:bg-[#f2f3fd]',
        ghost: 'hover:bg-[#e8f0fe] hover:text-primary dark:hover:bg-accent/50',
        link: 'text-primary underline-offset-4 hover:underline',
      },
      size: {
        default: 'h-9 px-4 py-2 has-[>svg]:px-3',
        sm: 'h-8 rounded-full gap-1.5 px-3 has-[>svg]:px-2.5',
        lg: 'h-10 rounded-full px-6 has-[>svg]:px-4',
        icon: 'size-9 rounded-full',
      },
    },
    defaultVariants: {
      variant: 'default',
      size: 'default',
    },
  },
);

@Directive({
  selector: '[appButton]',
  standalone: true,
  host: {
    '[class]': 'computedClass()',
  },
})
export class ButtonDirective {
  variant = input<VariantProps<typeof buttonVariants>['variant']>('default');
  size = input<VariantProps<typeof buttonVariants>['size']>('default');
  userClass = input<string>('', { alias: 'class' });

  computedClass = computed(() => {
    return cn(
      buttonVariants({ variant: this.variant(), size: this.size() }),
      this.userClass()
    );
  });
}
