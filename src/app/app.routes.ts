import { Routes } from '@angular/router';
import { Dashboard } from '../components/dashboard/dashboard';
import { Despesas } from '../components/despesa/despesa';
import { Categorias } from '../components/categoria/categoria';
import { Login } from '../components/login/login';
import { authGuard } from '../services/auth.guard';
import { Receita } from '../components/receita/receita';
import { Cartoes } from '../components/cartoes/cartoes';

export const routes: Routes = [
  { path: '', redirectTo: 'login', pathMatch: 'full' },
  { path: 'login', component: Login, canActivate: [authGuard] },
  { path: 'dashboard', component: Dashboard, canActivate: [authGuard] },
  { path: 'despesas', component: Despesas, canActivate: [authGuard] },
  { path: 'categorias', component: Categorias, canActivate: [authGuard] },
  { path: 'receitas', component: Receita, canActivate: [authGuard] },
  { path: 'cartoes', component: Cartoes, canActivate: [authGuard] },
  { path: '**', redirectTo: 'login' },
];
