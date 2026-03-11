import { Injectable, PLATFORM_ID, inject, signal } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { Observable, of } from 'rxjs';
import { tap, catchError } from 'rxjs/operators';
import { environment } from '../environments/environment';

export interface Categoria {
  id: string;
  nome: string;
  icone?: string;
  cor?: string;
  createdAt?: string;
}

export interface CreateCategoriaDto {
  nome: string;
  icone?: string;
  cor?: string;
}

@Injectable({
  providedIn: 'root',
})
export class CategoriaService {
  private http = inject(HttpClient);
  private isBrowser: boolean;
  private categorias = signal<Categoria[]>([]);
  private apiUrl = environment.apiUrl;
  private carregado = false;

  constructor() {
    const platformId = inject(PLATFORM_ID);
    this.isBrowser = isPlatformBrowser(platformId);
  }

  carregarCategorias(): Observable<Categoria[]> {
    return this.http.get<Categoria[]>(`${this.apiUrl}/categorias`).pipe(
      tap((categorias) => {
        this.categorias.set(categorias);
        this.carregado = true;
      }),
      catchError((error) => {
        console.error('Erro ao carregar categorias:', error);
        return of([]);
      })
    );
  }

  getCategorias(): Categoria[] {
    return this.categorias();
  }

  getCategoriasAsync(): Observable<Categoria[]> {
    if (this.carregado) {
      return of(this.categorias());
    }
    return this.carregarCategorias();
  }

  getCategoriaPorId(id: string): Categoria | undefined {
    return this.categorias().find((item) => item.id === id);
  }

  salvarCategoria(dto: CreateCategoriaDto): Observable<Categoria> {
    return this.http.post<Categoria>(`${this.apiUrl}/categorias`, dto).pipe(
      tap((categoria) => {
        this.categorias.set([...this.categorias(), categoria]);
      }),
      catchError((error) => {
        console.error('Erro ao salvar categoria:', error);
        throw error;
      })
    );
  }

  atualizarCategoria(id: string, dto: Partial<CreateCategoriaDto>): Observable<Categoria> {
    return this.http.patch<Categoria>(`${this.apiUrl}/categorias/${id}`, dto).pipe(
      tap((categoriaAtualizada) => {
        const lista = this.categorias().map((c) => (c.id === id ? categoriaAtualizada : c));
        this.categorias.set(lista);
      }),
      catchError((error) => {
        console.error('Erro ao atualizar categoria:', error);
        throw error;
      })
    );
  }

  excluirCategoria(id: string): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/categorias/${id}`).pipe(
      tap(() => {
        const lista = this.categorias().filter((c) => c.id !== id);
        this.categorias.set(lista);
      }),
      catchError((error) => {
        console.error('Erro ao excluir categoria:', error);
        throw error;
      })
    );
  }
}
