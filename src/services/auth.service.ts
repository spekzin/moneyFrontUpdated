import { Injectable, PLATFORM_ID, inject, signal } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { Observable, throwError } from 'rxjs';
import { tap, catchError, map } from 'rxjs/operators';
import { environment } from '../environments/environment';

export interface Usuario {
  id: string;
  email: string;
  nome: string;
  foto?: string;
  token: string;
}

export interface LoginResponse {
  access_token: string;
  user: {
    id: string;
    email: string;
    nome: string;
    foto?: string;
  };
}

export interface ProfileResponse {
  id: string;
  email: string;
  nome: string;
  foto?: string;
}

@Injectable({
  providedIn: 'root',
})
export class AuthService {
  private http = inject(HttpClient);
  private usuarioAtual = signal<Usuario | null>(null);
  private tokenKey = 'auth_token';
  private usuarioKey = 'auth_usuario';
  private isBrowser: boolean;
  private apiUrl = environment.apiUrl;

  constructor() {
    const platformId = inject(PLATFORM_ID);
    this.isBrowser = isPlatformBrowser(platformId);
    if (this.isBrowser) {
      this.usuarioAtual.set(this.obterUsuarioDoStorage());
    }
  }

  login(email: string, password: string): Observable<Usuario> {
    if (!email || !password) {
      return throwError(() => new Error('Email e senha obrigatórios'));
    }

    return this.http.post<LoginResponse>(`${this.apiUrl}/auth/login`, { email, password }).pipe(
      map((response) => {
        const usuario: Usuario = {
          id: response.user.id,
          email: response.user.email,
          nome: response.user.nome,
          foto: response.user.foto,
          token: response.access_token,
        };
        return usuario;
      }),
      tap((usuario) => {
        this.salvarUsuario(usuario);
        this.usuarioAtual.set(usuario);
      }),
      catchError((error) => {
        const message = error.error?.message || 'Erro ao fazer login';
        return throwError(() => new Error(message));
      })
    );
  }

  register(email: string, password: string, nome: string): Observable<any> {
    if (!email || !password || !nome) {
      return throwError(() => new Error('Email, senha e nome são obrigatórios'));
    }

    return this.http.post(`${this.apiUrl}/auth/register`, { email, password, nome }).pipe(
      catchError((error) => {
        const message = error.error?.message || 'Erro ao criar conta';
        return throwError(() => new Error(message));
      })
    );
  }

  logout(): void {
    if (this.isBrowser) {
      localStorage.removeItem(this.tokenKey);
      localStorage.removeItem(this.usuarioKey);
    }
    this.usuarioAtual.set(null);
  }

  estaAutenticado(): boolean {
    return !!this.obterToken();
  }

  obterToken(): string | null {
    if (!this.isBrowser) {
      return null;
    }
    return localStorage.getItem(this.tokenKey);
  }

  obterUsuarioAtual(): Usuario | null {
    return this.usuarioAtual();
  }

  getProfile(): Observable<ProfileResponse> {
    return this.http.get<ProfileResponse>(`${this.apiUrl}/auth/profile`);
  }

  private salvarUsuario(usuario: Usuario): void {
    if (!this.isBrowser) {
      return;
    }
    localStorage.setItem(this.tokenKey, usuario.token);
    localStorage.setItem(this.usuarioKey, JSON.stringify(usuario));
  }

  private obterUsuarioDoStorage(): Usuario | null {
    if (!this.isBrowser) {
      return null;
    }
    const usuario = localStorage.getItem(this.usuarioKey);
    try {
      return usuario ? JSON.parse(usuario) : null;
    } catch {
      return null;
    }
  }
}
