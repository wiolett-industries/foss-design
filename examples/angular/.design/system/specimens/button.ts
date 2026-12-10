/**
 * @title Button
 * @group Actions
 * @description One primary action per view.
 * @source ../components/button.ts
 */
import { Component } from '@angular/core'
import { ButtonComponent } from '@system/components/button'
import '../../canvas/app/styles.css'

@Component({
  selector: 'button-specimen',
  imports: [ButtonComponent],
  template: `
    <div class="row">
      <ui-button>Save</ui-button>
      <ui-button kind="secondary">Cancel</ui-button>
    </div>
  `,
})
export default class ButtonSpecimen {}
