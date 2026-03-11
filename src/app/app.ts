import { Component, OnInit, signal } from '@angular/core';
import { Router, NavigationEnd } from '@angular/router';
import { RouterOutlet } from '@angular/router';
import { Sidebar } from '../components/sidebar/sidebar';
import { filter } from 'rxjs';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, Sidebar],
  templateUrl: './app.html',
  styleUrls: ['./app.scss']
})
export class App implements OnInit {
  protected readonly title = signal('money-front');
  protected readonly sidebarOpen = signal(true);
  protected readonly mostrarSidebar = signal(true);

  constructor(private router: Router) {}

  ngOnInit(): void {
    // Detecta mudanças de rota para mostrar/ocultar sidebar
    this.router.events
      .pipe(filter((event) => event instanceof NavigationEnd))
      .subscribe((event: any) => {
        this.mostrarSidebar.set(event.url !== '/login');
      });

    // Verifica rota inicial
    const url = this.router.url;
    this.mostrarSidebar.set(url !== '/login');
  }

  protected toggleSidebar(): void {
    this.sidebarOpen.update((value) => !value);
  }
}

