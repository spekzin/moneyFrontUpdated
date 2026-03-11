import { CommonModule } from '@angular/common';
import { Component, EventEmitter, HostBinding, Input, Output } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';

@Component({
  selector: 'app-sidebar',
  imports: [CommonModule, RouterLink, RouterLinkActive],
  templateUrl: './sidebar.html',
  styleUrl: './sidebar.scss',
})

export class Sidebar {
  @Input() collapsed = false;
  @Output() requestToggle = new EventEmitter<void>();

  @HostBinding('class.is-collapsed')
  get isCollapsedClass(): boolean {
    return this.collapsed;
  }
}
