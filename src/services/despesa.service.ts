import { Injectable, PLATFORM_ID, inject, signal } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { Observable, of } from 'rxjs';
import { tap, catchError, map } from 'rxjs/operators';
import { environment } from '../environments/environment';

export interface Despesa {
  id: string;
  nome: string;
  descricao?: string;
  formaPagamento: string;
  cartaoId?: string;
  cartao?: any;
  categoria?: any;
  valor: number;
  valorParcela?: number;
  parcelas?: number;
  parcelaAtual?: number;
  dataCompra: string;
  mes: string;
  recorrente: boolean;
  criadoEm?: string;
  createdAt?: string;
}

export interface CreateDespesaDto {
  nome: string;
  descricao?: string;
  formaPagamento: string;
  cartaoId?: string;
  valor: number;
  valorParcela?: number;
  parcelas?: number;
  parcelaAtual?: number;
  dataCompra: string;
  mes: string;
  recorrente?: boolean;
  categoriaId?: string;
}

export interface TotalDespesasResponse {
  avulsas: number;
  recorrentes: number;
  total: number;
}

@Injectable({
  providedIn: 'root',
})
export class DespesaService {
  private http = inject(HttpClient);
  private isBrowser: boolean;
  private despesas = signal<Despesa[]>([]);
  private apiUrl = environment.apiUrl;
  private carregado = false;

  constructor() {
    const platformId = inject(PLATFORM_ID);
    this.isBrowser = isPlatformBrowser(platformId);
  }

  carregarDespesas(mes?: string): Observable<Despesa[]> {
    const url = mes ? `${this.apiUrl}/despesas?mes=${mes}` : `${this.apiUrl}/despesas`;
    return this.http.get<Despesa[]>(url).pipe(
      tap((despesas) => {
        this.despesas.set(despesas);
        this.carregado = true;
      }),
      catchError((error) => {
        console.error('Erro ao carregar despesas:', error);
        return of([]);
      })
    );
  }

  getDespesas(): Despesa[] {
    return this.despesas();
  }

  getDespesasAsync(mes?: string): Observable<Despesa[]> {
    return this.carregarDespesas(mes);
  }

  getDespesasPorMes(mes: string): Despesa[] {
    return this.despesas().filter((item) => item.mes === mes || item.recorrente);
  }

  salvarDespesa(dto: CreateDespesaDto): Observable<Despesa> {
    return this.http.post<Despesa>(`${this.apiUrl}/despesas`, dto).pipe(
      tap((despesa) => {
        this.despesas.set([despesa, ...this.despesas()]);
      }),
      catchError((error) => {
        console.error('Erro ao salvar despesa:', error);
        throw error;
      })
    );
  }

  atualizarDespesa(id: string, dto: Partial<CreateDespesaDto>): Observable<Despesa> {
    return this.http.patch<Despesa>(`${this.apiUrl}/despesas/${id}`, dto).pipe(
      tap((despesaAtualizada) => {
        const lista = this.despesas().map((d) => (d.id === id ? despesaAtualizada : d));
        this.despesas.set(lista);
      }),
      catchError((error) => {
        console.error('Erro ao atualizar despesa:', error);
        throw error;
      })
    );
  }

  excluirDespesa(id: string): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/despesas/${id}`).pipe(
      tap(() => {
        const lista = this.despesas().filter((d) => d.id !== id);
        this.despesas.set(lista);
      }),
      catchError((error) => {
        console.error('Erro ao excluir despesa:', error);
        throw error;
      })
    );
  }

  getTotalDespesasMes(mes: string): Observable<TotalDespesasResponse> {
    return this.http.get<TotalDespesasResponse>(`${this.apiUrl}/despesas/total?mes=${mes}`).pipe(
      catchError((error) => {
        console.error('Erro ao buscar total de despesas:', error);
        return of({ avulsas: 0, recorrentes: 0, total: 0 });
      })
    );
  }

  // Métodos locais para compatibilidade
  getTotalDespesas(): number {
    return this.despesas().reduce((total, item) => total + item.valor, 0);
  }

  getTotalDespesasAvulsasMes(mes: string): number {
    return this.despesas()
      .filter((item) => item.mes === mes && !item.recorrente)
      .reduce((total, item) => total + item.valor, 0);
  }

  getTotalDespesasRecorrentes(): number {
    return this.despesas()
      .filter((item) => item.recorrente)
      .reduce((total, item) => total + item.valor, 0);
  }
}
