import { Component, signal } from '@angular/core';
import { bootstrapApplication } from '@angular/platform-browser';
@Component({
  selector:'#editor',
  standalone:true,
  template:`
    <input id="title" maxlength="100">
    <textarea id="body" maxlength="15890" spellcheck="false"></textarea>
    <button [attr.aria-pressed]="focus()" (click)="focus.set(!focus())">Angular · <span class="focus-label"></span></button>`
})
class Editor {
  readonly focus = signal(false);
}
bootstrapApplication(Editor);
