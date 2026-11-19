import {
  AfterViewInit,
  Component,
  ElementRef,
  OnDestroy,
  booleanAttribute,
  effect,
  input,
  viewChild,
} from '@angular/core';

/** A small white pill with black text, e.g. "Due in 3 days". The text always stays on one line. */
@Component({
  selector: 'app-due-pill',
  templateUrl: './due-pill.component.html',
  styleUrl: './due-pill.component.css',
})
export class DuePillComponent implements AfterViewInit, OnDestroy {
  readonly text = input.required<string>();

  /** Heading-sized version of the pill, used on category cards. */
  readonly large = input(false, { transform: booleanAttribute });

  private readonly pill = viewChild.required<ElementRef<HTMLElement>>('pill');
  private observer?: ResizeObserver;

  constructor() {
    // Re-fit whenever the wording changes.
    effect(() => {
      this.text();
      this.large();
      queueMicrotask(() => this.fit());
    });
  }

  ngAfterViewInit(): void {
    // Re-fit when the space available changes (window resized, card edited).
    const host = this.pill().nativeElement.parentElement;
    const container = host?.parentElement;
    if (container && typeof ResizeObserver !== 'undefined') {
      this.observer = new ResizeObserver(() => this.fit());
      this.observer.observe(container);
    }
    this.fit();
  }

  ngOnDestroy(): void {
    this.observer?.disconnect();
  }

  /** Start at the normal size; if the text is wider than the pill, shrink it until it fits. */
  private fit(): void {
    const el = this.pill().nativeElement;
    el.style.fontSize = '';
    if (el.clientWidth === 0) return;
    // The padding stays put, so shrink the text a little at a time until it fits (but not below 8px).
    let size = parseFloat(getComputedStyle(el).fontSize);
    while (el.scrollWidth > el.clientWidth && size > 8) {
      size -= 0.25;
      el.style.fontSize = `${size}px`;
    }
  }
}
