import { Component, input } from '@angular/core'
import { useTheme } from '@design/runtime'
import '../styles.css'

@Component({
  selector: 'app-login',
  template: `
    <main class="screen">
      <h1>Sign in</h1>
      <p class="muted">Angular screen, {{ theme() }} theme</p>
      <label class="field">Email <input type="email" [value]="email()" /></label>
      <a class="button" href="/home">Continue</a>
    </main>
  `,
})
export default class LoginScreen {
  readonly email = input('')
  readonly theme = useTheme()
}
