import { Component, input } from '@angular/core'

@Component({
  selector: 'ui-button',
  template: `<button type="button" [class]="kind() === 'secondary' ? 'button secondary' : 'button'"><ng-content /></button>`,
})
export class ButtonComponent {
  readonly kind = input<'primary' | 'secondary'>('primary')
}
