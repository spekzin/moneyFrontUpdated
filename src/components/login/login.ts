import { Component, OnInit, inject } from '@angular/core';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { AuthService } from '../../services/auth.service';

@Component({
  selector: 'app-login',
  imports: [ReactiveFormsModule],
  templateUrl: './login.html',
  styleUrl: './login.scss',
})
export class Login implements OnInit {
  private fb = inject(FormBuilder);
  private authService = inject(AuthService);
  private router = inject(Router);

  loginForm!: FormGroup;
  registerForm!: FormGroup;
  carregando = false;
  erro: string | null = null;
  mostrarCadastro = false;
  carregandoCadastro = false;
  cadastroMensagem: string | null = null;
  cadastroSucesso = false;

  ngOnInit(): void {
    this.inicializarFormulario();
    this.inicializarCadastro();
  }

  inicializarFormulario(): void {
    this.loginForm = this.fb.group({
      email: ['', [Validators.required, Validators.email]],
      password: ['', [Validators.required, Validators.minLength(6)]],
    });
  }

  inicializarCadastro(): void {
    this.registerForm = this.fb.group({
      nome: ['', [Validators.required, Validators.minLength(2)]],
      email: ['', [Validators.required, Validators.email]],
      password: ['', [Validators.required, Validators.minLength(6)]],
    });
  }

  fazerLogin(): void {
    if (this.loginForm.invalid) {
      return;
    }

    this.carregando = true;
    this.erro = null;

    const { email, password } = this.loginForm.value;

    this.authService.login(email, password).subscribe({
      next: () => {
        this.router.navigate(['/dashboard']);
      },
      error: (err) => {
        this.erro = err.message || 'Erro ao fazer login';
        this.carregando = false;
      },
    });
  }

  toggleCadastro(): void {
    this.mostrarCadastro = !this.mostrarCadastro;
    this.cadastroMensagem = null;
    this.cadastroSucesso = false;
  }

  criarConta(): void {
    if (this.registerForm.invalid) {
      return;
    }

    this.carregandoCadastro = true;
    this.cadastroMensagem = null;

    const { nome, email, password } = this.registerForm.value;

    this.authService.register(email, password, nome).subscribe({
      next: () => {
        this.cadastroSucesso = true;
        this.cadastroMensagem = 'Conta criada com sucesso! Faça login.';
        this.carregandoCadastro = false;
        this.registerForm.reset();
      },
      error: (err) => {
        this.cadastroSucesso = false;
        this.cadastroMensagem = err.message || 'Erro ao criar conta';
        this.carregandoCadastro = false;
      },
    });
  }

  esqueceuSenha(): void {
    alert('Funcionalidade ainda não implementada');
  }
}
