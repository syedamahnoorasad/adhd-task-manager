import { Component, booleanAttribute, input } from '@angular/core';

/** A small black pill with a white border and white text, e.g. "Due in 3 days". */
@Component({
  selector: 'app-due-pill',
  templateUrl: './due-pill.component.html',
  styleUrl: './due-pill.component.css',
})
export class DuePillComponent {
  readonly text = input.required<string>();

  /** Heading-sized version of the pill, used on category cards. */
  readonly large = input(false, { transform: booleanAttribute });
}
