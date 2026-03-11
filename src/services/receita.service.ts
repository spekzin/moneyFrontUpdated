import { Injectable, PLATFORM_ID, inject, signal } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { Observable, of } from 'rxjs';
import { tap, catchError, map } from 'rxjs/operators';
import { environment } from '../environments/environment';

export interface ReceitaMensal {
  id: string;
  mes: string;
  valor: number;
  descricao?: string;
  atualizadoEm?: string;
  createdAt?: string;
}

export interface CreateReceitaDto {
  mes: string;
  valor: number;
  descricao?: string;
}

export interface TotalReceitaResponse {
  total: number;
}

@Injectable({
  providedIn: 'root',
})
export class ReceitaService {
  private http = inject(HttpClient);
  private isBrowser: boolean;
  private receitas = signal<ReceitaMensal[]>([]);
  private apiUrl = environment.apiUrl;
  private carregado = false;

  constructor() {
    const platformId = inject(PLATFORM_ID);
    this.isBrowser = isPlatformBrowser(platformId);
  }

  carregarReceitas(mes?: string): Observable<ReceitaMensal[]> {
    const url = mes ? `${this.apiUrl}/receitas?mes=${mes}` : `${this.apiUrl}/receitas`;
    return this.http.get<ReceitaMensal[]>(url).pipe(
      tap((receitas) => {
        this.receitas.set(receitas);
        this.carregado = true;
      }),
      catchError((error) => {
        console.error('Erro ao carregar receitas:', error);
        return of([]);
      })
    );
  }

  getReceitas(): ReceitaMensal[] {
    return this.receitas();
  }

  getReceitasAsync(mes?: string): Observable<ReceitaMensal[]> {
    return this.carregarReceitas(mes);
  }

  getReceita(mes: string): ReceitaMensal | undefined {
    return this.receitas().find((item) => item.mes === mes);
  }

  getReceitaPorId(id: string): ReceitaMensal | undefined {
    return this.receitas().find((item) => item.id === id);
  }

  salvarReceita(dto: CreateReceitaDto): Observable<ReceitaMensal> {
    return this.http.post<ReceitaMensal>(`${this.apiUrl}/receitas`, dto).pipe(
      tap((receita) => {
        this.receitas.set([receita, ...this.receitas()]);
      }),
      catchError((error) => {
        console.error('Erro ao salvar receita:', error);
        throw error;
      })
    );
  }

  atualizarReceita(id: string, dto: Partial<CreateReceitaDto>): Observable<ReceitaMensal> {
    return this.http.patch<ReceitaMensal>(`${this.apiUrl}/receitas/${id}`, dto).pipe(
      tap((receitaAtualizada) => {
        const lista = this.receitas().map((r) => (r.id === id ? receitaAtualizada : r));
        this.receitas.set(lista);
      }),
      catchError((error) => {
        console.error('Erro ao atualizar receita:', error);
        throw error;
      })
    );
  }

  excluirReceita(id: string): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/receitas/${id}`).pipe(
      tap(() => {
        const lista = this.receitas().filter((r) => r.id !== id);
        this.receitas.set(lista);
      }),
      catchError((error) => {
        console.error('Erro ao excluir receita:', error);
        throw error;
      })
    );
  }

  getTotalReceitasMesAsync(mes: string): Observable<number> {
    return this.http.get<TotalReceitaResponse>(`${this.apiUrl}/receitas/total?mes=${mes}`).pipe(
      map((response) => response.total),
      catchError((error) => {
        console.error('Erro ao buscar total de receitas:', error);
        return of(0);
      })
    );
  }

  // Métodos locais para compatibilidade
  getTotalReceitas(): number {
    return this.receitas().reduce((total, item) => total + item.valor, 0);
  }

  getTotalReceitasMes(mes: string): number {
    return this.receitas()
      .filter((item) => item.mes === mes)
      .reduce((total, item) => total + item.valor, 0);
  }

  getReceitasPorMes(mes: string): ReceitaMensal[] {
    return this.receitas().filter((item) => item.mes === mes);
  }

  getUltimaReceita(): ReceitaMensal | undefined {
    const lista = [...this.receitas()];
    lista.sort((a, b) => b.mes.localeCompare(a.mes));
    return lista[0];
  }
}
