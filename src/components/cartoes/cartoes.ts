import { CommonModule, isPlatformBrowser } from '@angular/common';
import { Component, OnInit, inject, PLATFORM_ID, ChangeDetectorRef } from '@angular/core';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { Cartao, CartaoService, BANDEIRAS, CreateCartaoDto } from '../../services/cartao.service';
import { AuthService } from '../../services/auth.service';

@Component({
  selector: 'app-cartoes',
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './cartoes.html',
  styleUrl: './cartoes.scss',
})
export class Cartoes implements OnInit {
  private fb = inject(FormBuilder);
  private cartaoService = inject(CartaoService);
  private authService = inject(AuthService);
  private platformId = inject(PLATFORM_ID);
  private cdr = inject(ChangeDetectorRef);

  cartaoForm!: FormGroup;
  cartoes: Cartao[] = [];
  bandeiras = BANDEIRAS;
  modalAberto = false;
  modoEdicao = false;
  cartaoEditandoId: string | null = null;
  private limiteNumerico = 0;
  carregando = false;
  salvando = false;

  ngOnInit(): void {
    this.inicializarFormulario();
    this.carregarCartoes();
  }

  inicializarFormulario(): void {
    this.cartaoForm = this.fb.group({
      nome: ['', [Validators.required, Validators.minLength(2)]],
      bandeira: ['', Validators.required],
      ultimos4: ['', [Validators.required, Validators.minLength(4), Validators.maxLength(4)]],
      limite: [''],
      vencimento: ['', [Validators.min(1), Validators.max(31)]],
    });
  }

  abrirModal(): void {
    this.modoEdicao = false;
    this.cartaoEditandoId = null;
    this.limiteNumerico = 0;
    this.cartaoForm.reset();
    this.modalAberto = true;
  }

  abrirModalEdicao(cartao: Cartao): void {
    this.modoEdicao = true;
    this.cartaoEditandoId = cartao.id;
    this.limiteNumerico = cartao.limite || 0;
    this.cartaoForm.patchValue({
      nome: cartao.nome,
      bandeira: cartao.bandeira,
      ultimos4: cartao.ultimos4 || '',
      limite: cartao.limite ? this.formatarValor(cartao.limite) : '',
      vencimento: cartao.vencimento || '',
    });
    this.modalAberto = true;
  }

  fecharModal(): void {
    this.modalAberto = false;
    this.cartaoForm.reset();
    this.modoEdicao = false;
    this.cartaoEditandoId = null;
    this.limiteNumerico = 0;
  }

  salvarCartao(): void {
    if (this.cartaoForm.invalid) {
      this.cartaoForm.markAllAsTouched();
      return;
    }

    const { nome, bandeira, ultimos4, vencimento } = this.cartaoForm.value;

    const dto: CreateCartaoDto = {
      nome,
      bandeira,
      ultimos4,
      limite: this.limiteNumerico || undefined,
      vencimento: vencimento ? Number(vencimento) : undefined,
    };

    this.salvando = true;

    if (this.modoEdicao && this.cartaoEditandoId) {
      this.cartaoService.atualizarCartao(this.cartaoEditandoId, dto).subscribe({
        next: () => {
          this.carregarCartoes();
          this.fecharModal();
          this.salvando = false;
        },
        error: (err) => {
          console.error('Erro ao atualizar cartão:', err);
          this.salvando = false;
        }
      });
    } else {
      this.cartaoService.salvarCartao(dto).subscribe({
        next: () => {
          this.carregarCartoes();
          this.fecharModal();
          this.salvando = false;
        },
        error: (err) => {
          console.error('Erro ao salvar cartão:', err);
          this.salvando = false;
        }
      });
    }
  }

  excluirCartao(cartao: Cartao): void {
    if (confirm(`Tem certeza que deseja excluir o cartão "${cartao.nome}"?`)) {
      this.cartaoService.excluirCartao(cartao.id).subscribe({
        next: () => this.carregarCartoes(),
        error: (err) => console.error('Erro ao excluir cartão:', err)
      });
    }
  }

  formatarLimiteInput(event: Event): void {
    const input = event.target as HTMLInputElement;
    const digits = input.value.replace(/\D/g, '');

    if (!digits) {
      input.value = '';
      this.limiteNumerico = 0;
      this.cartaoForm.patchValue({ limite: '' }, { emitEvent: false });
      return;
    }

    const value = Number(digits) / 100;
    this.limiteNumerico = value;
    const formatted = new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'BRL',
    }).format(value);

    input.value = formatted;
    this.cartaoForm.patchValue({ limite: formatted }, { emitEvent: false });
  }

  carregarCartoes(): void {
    if (!isPlatformBrowser(this.platformId) || !this.authService.estaAutenticado()) {
      return;
    }
    this.carregando = true;
    this.cartaoService.carregarCartoes().subscribe({
      next: (cartoes) => {
        this.cartoes = cartoes;
        this.carregando = false;
        this.cdr.detectChanges();
      },
      error: (err) => {
        console.error('Erro ao carregar cartões:', err);
        this.cartoes = this.cartaoService.getCartoes();
        this.carregando = false;
        this.cdr.detectChanges();
      }
    });
  }

  getBandeiraInfo(value: string) {
    return this.cartaoService.getBandeiraInfo(value);
  }

  formatarValor(valor: number): string {
    return new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'BRL',
    }).format(valor);
  }
}
