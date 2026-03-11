import { Injectable, PLATFORM_ID, inject, signal } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { Observable, of, BehaviorSubject } from 'rxjs';
import { tap, catchError, map } from 'rxjs/operators';
import { environment } from '../environments/environment';

export interface Cartao {
  id: string;
  nome: string;
  bandeira: string;
  ultimos4?: string;
  limite?: number;
  vencimento?: number;
  criadoEm?: string;
}

export interface CreateCartaoDto {
  nome: string;
  bandeira: string;
  ultimos4: string;
  limite?: number;
  vencimento?: number;
}

export const BANDEIRAS = [
  { value: 'visa', label: 'Visa', cor: '#1a1f71' },
  { value: 'mastercard', label: 'Mastercard', cor: '#eb001b' },
  { value: 'elo', label: 'Elo', cor: '#00a4e0' },
  { value: 'amex', label: 'American Express', cor: '#006fcf' },
  { value: 'hipercard', label: 'Hipercard', cor: '#b3131b' },
  { value: 'diners', label: 'Diners Club', cor: '#0079be' },
  { value: 'outros', label: 'Outros', cor: '#64748b' },
];

@Injectable({
  providedIn: 'root',
})
export class CartaoService {
  private http = inject(HttpClient);
  private isBrowser: boolean;
  private cartoes = signal<Cartao[]>([]);
  private apiUrl = environment.apiUrl;
  private carregado = false;

  constructor() {
    const platformId = inject(PLATFORM_ID);
    this.isBrowser = isPlatformBrowser(platformId);
  }

  carregarCartoes(): Observable<Cartao[]> {
    return this.http.get<Cartao[]>(`${this.apiUrl}/cartoes`).pipe(
      tap((cartoes) => {
        this.cartoes.set(cartoes);
        this.carregado = true;
      }),
      catchError((error) => {
        console.error('Erro ao carregar cartões:', error);
        return of([]);
      })
    );
  }

  getCartoes(): Cartao[] {
    return this.cartoes();
  }

  getCartoesAsync(): Observable<Cartao[]> {
    if (this.carregado) {
      return of(this.cartoes());
    }
    return this.carregarCartoes();
  }

  getCartaoPorId(id: string): Cartao | undefined {
    return this.cartoes().find((item) => item.id === id);
  }

  salvarCartao(dto: CreateCartaoDto): Observable<Cartao> {
    return this.http.post<Cartao>(`${this.apiUrl}/cartoes`, dto).pipe(
      tap((cartao) => {
        this.cartoes.set([...this.cartoes(), cartao]);
      }),
      catchError((error) => {
        console.error('Erro ao salvar cartão:', error);
        throw error;
      })
    );
  }

  atualizarCartao(id: string, dto: Partial<CreateCartaoDto>): Observable<Cartao> {
    return this.http.patch<Cartao>(`${this.apiUrl}/cartoes/${id}`, dto).pipe(
      tap((cartaoAtualizado) => {
        const lista = this.cartoes().map((c) => (c.id === id ? cartaoAtualizado : c));
        this.cartoes.set(lista);
      }),
      catchError((error) => {
        console.error('Erro ao atualizar cartão:', error);
        throw error;
      })
    );
  }

  excluirCartao(id: string): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/cartoes/${id}`).pipe(
      tap(() => {
        const lista = this.cartoes().filter((c) => c.id !== id);
        this.cartoes.set(lista);
      }),
      catchError((error) => {
        console.error('Erro ao excluir cartão:', error);
        throw error;
      })
    );
  }

  getBandeiras() {
    return BANDEIRAS;
  }

  getBandeiraInfo(value: string) {
    return BANDEIRAS.find((b) => b.value === value) || BANDEIRAS[BANDEIRAS.length - 1];
  }
}
