import { Component, signal } from '@angular/core'
import '../styles.css'

@Component({
  selector: 'app-home',
  template: `
    <main class="screen">
      <h1>Welcome back</h1>
      <p class="muted">Clicked {{ count() }} times</p>
      <button class="button" type="button" (click)="count.set(count() + 1)">Click</button>
      <a class="button secondary" href="/">Sign out</a>
    </main>
  `,
})
export default class HomeScreen {
  readonly count = signal(0)
}
