/**
 * @title Button
 * @group Actions
 * @description One primary action per view.
 * @source ../components/Button.tsx
 */
import { Button } from '@system/components/Button'
import '../../canvas/app/styles.css'

export default function ButtonSpecimen() {
  return (
    <div class="row">
      <Button>Save</Button>
      <Button kind="secondary">Cancel</Button>
    </div>
  )
}
