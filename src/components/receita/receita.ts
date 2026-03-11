import { CommonModule, isPlatformBrowser } from '@angular/common';
import { Component, OnInit, inject, HostListener, PLATFORM_ID, ChangeDetectorRef } from '@angular/core';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { ReceitaMensal, ReceitaService, CreateReceitaDto } from '../../services/receita.service';
import { AuthService } from '../../services/auth.service';

@Component({
  selector: 'app-receita',
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './receita.html',
  styleUrl: './receita.scss',
})
export class Receita implements OnInit {
  private fb = inject(FormBuilder);
  private receitaService = inject(ReceitaService);
  private authService = inject(AuthService);
  private platformId = inject(PLATFORM_ID);
  private cdr = inject(ChangeDetectorRef);

  receitaForm!: FormGroup;
  receitas: ReceitaMensal[] = [];
  private valorNumerico = 0;
  modoEdicao = false;
  receitaSelecionada: ReceitaMensal | null = null;
  carregando = false;
  salvando = false;
  totalReceitasMes = 0;

  // Month picker
  mesSelecionado = this.getMesAtual();
  anoSelecionado = new Date().getFullYear();
  dropdownAberto = false;
  mesesDoAno = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'];
  mesesCompletos = [
    'Janeiro',
    'Fevereiro',
    'Março',
    'Abril',
    'Maio',
    'Junho',
    'Julho',
    'Agosto',
    'Setembro',
    'Outubro',
    'Novembro',
    'Dezembro',
  ];

  @HostListener('document:click', ['$event'])
  onDocumentClick(event: MouseEvent): void {
    const target = event.target as HTMLElement;
    if (!target.closest('.month-picker')) {
      this.dropdownAberto = false;
    }
  }

  ngOnInit(): void {
    this.inicializarFormulario();
    this.carregarReceitas();
    this.sincronizarAnoDoMesSelecionado();
  }

  private sincronizarAnoDoMesSelecionado(): void {
    const [ano] = this.mesSelecionado.split('-');
    this.anoSelecionado = parseInt(ano, 10);
  }

  getMesFormatado(): string {
    const [ano, mes] = this.mesSelecionado.split('-');
    const mesIndex = parseInt(mes, 10) - 1;
    return `${this.mesesCompletos[mesIndex]} de ${ano}`;
  }

  toggleMonthDropdown(): void {
    this.dropdownAberto = !this.dropdownAberto;
  }

  mesAnterior(): void {
    const [ano, mes] = this.mesSelecionado.split('-').map(Number);
    let novoMes = mes - 1;
    let novoAno = ano;
    if (novoMes < 1) {
      novoMes = 12;
      novoAno--;
    }
    this.mesSelecionado = `${novoAno}-${String(novoMes).padStart(2, '0')}`;
    this.anoSelecionado = novoAno;
    this.atualizarMesFormulario();
    this.carregarReceitas();
  }

  proximoMes(): void {
    const [ano, mes] = this.mesSelecionado.split('-').map(Number);
    let novoMes = mes + 1;
    let novoAno = ano;
    if (novoMes > 12) {
      novoMes = 1;
      novoAno++;
    }
    this.mesSelecionado = `${novoAno}-${String(novoMes).padStart(2, '0')}`;
    this.anoSelecionado = novoAno;
    this.atualizarMesFormulario();
    this.carregarReceitas();
  }

  anoAnterior(): void {
    this.anoSelecionado--;
  }

  proximoAno(): void {
    this.anoSelecionado++;
  }

  selecionarMes(mesIndex: number): void {
    this.mesSelecionado = `${this.anoSelecionado}-${String(mesIndex + 1).padStart(2, '0')}`;
    this.dropdownAberto = false;
    this.atualizarMesFormulario();
    this.carregarReceitas();
    this.atualizarMesFormulario();
  }

  isMesSelecionado(mesIndex: number): boolean {
    const [ano, mes] = this.mesSelecionado.split('-').map(Number);
    return ano === this.anoSelecionado && mes === mesIndex + 1;
  }

  isMesAtual(mesIndex: number): boolean {
    const hoje = new Date();
    return hoje.getFullYear() === this.anoSelecionado && hoje.getMonth() === mesIndex;
  }

  private atualizarMesFormulario(): void {
    this.receitaForm.patchValue({ mes: this.mesSelecionado });
  }

  inicializarFormulario(): void {
    const mesAtual = this.getMesAtual();
    this.receitaForm = this.fb.group({
      mes: [mesAtual, Validators.required],
      valor: ['', [Validators.required]],
      descricao: [''],
    });
  }

  salvarReceita(): void {
    if (this.receitaForm.invalid || this.valorNumerico <= 0) {
      this.receitaForm.get('valor')?.setErrors({ required: true });
      this.receitaForm.markAllAsTouched();
      return;
    }

    const { mes, descricao } = this.receitaForm.value;
    
    const dto: CreateReceitaDto = {
      mes,
      valor: this.valorNumerico,
      descricao: descricao || undefined,
    };

    this.salvando = true;
    
    if (this.modoEdicao && this.receitaSelecionada) {
      this.receitaService.atualizarReceita(this.receitaSelecionada.id, dto).subscribe({
        next: () => {
          this.carregarReceitas();
          this.limparFormulario();
          this.salvando = false;
        },
        error: (err) => {
          console.error('Erro ao atualizar receita:', err);
          this.salvando = false;
        }
      });
    } else {
      this.receitaService.salvarReceita(dto).subscribe({
        next: () => {
          this.carregarReceitas();
          this.limparFormulario();
          this.salvando = false;
        },
        error: (err) => {
          console.error('Erro ao salvar receita:', err);
          this.salvando = false;
        }
      });
    }
  }

  editarReceita(receita: ReceitaMensal): void {
    this.modoEdicao = true;
    this.receitaSelecionada = receita;
    this.valorNumerico = receita.valor;
    
    const formatted = new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'BRL',
    }).format(receita.valor);
    
    this.receitaForm.patchValue({
      mes: receita.mes,
      valor: formatted,
      descricao: receita.descricao ?? '',
    });
  }

  cancelarEdicao(): void {
    this.modoEdicao = false;
    this.receitaSelecionada = null;
    this.limparFormulario();
  }

  limparFormulario(): void {
    this.valorNumerico = 0;
    this.modoEdicao = false;
    this.receitaSelecionada = null;
    this.receitaForm.patchValue({
      valor: '',
      descricao: '',
    });
    this.receitaForm.markAsUntouched();
    this.receitaForm.markAsPristine();
  }

  formatarValorInput(event: Event): void {
    const input = event.target as HTMLInputElement;
    const digits = input.value.replace(/\D/g, '');

    if (!digits) {
      input.value = '';
      this.valorNumerico = 0;
      this.receitaForm.patchValue({ valor: '' }, { emitEvent: false });
      return;
    }

    const value = Number(digits) / 100;
    this.valorNumerico = value;
    const formatted = new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'BRL',
    }).format(value);

    input.value = formatted;
    this.receitaForm.patchValue({ valor: formatted }, { emitEvent: false });
  }

  usarUltimaReceita(): void {
    const ultima = this.receitaService.getUltimaReceita();
    if (!ultima) {
      return;
    }
    this.valorNumerico = ultima.valor;
    const formatted = new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'BRL',
    }).format(ultima.valor);
    this.receitaForm.patchValue({
      valor: formatted,
      descricao: ultima.descricao ?? '',
    });
  }

  excluirReceita(id: string): void {
    if (confirm('Tem certeza que deseja excluir esta receita?')) {
      this.receitaService.excluirReceita(id).subscribe({
        next: () => this.carregarReceitas(),
        error: (err) => console.error('Erro ao excluir receita:', err)
      });
    }
  }

  carregarReceitas(): void {
    if (!isPlatformBrowser(this.platformId) || !this.authService.estaAutenticado()) {
      return;
    }
    this.carregando = true;
    this.receitaService.carregarReceitas(this.mesSelecionado).subscribe({
      next: (receitas) => {
        this.receitas = receitas.filter(r => r.mes === this.mesSelecionado);
        this.carregando = false;
        this.cdr.detectChanges();
      },
      error: (err) => {
        console.error('Erro ao carregar receitas:', err);
        this.receitas = this.receitaService.getReceitasPorMes(this.mesSelecionado);
        this.carregando = false;
        this.cdr.detectChanges();
      }
    });

    // Carregar total
    this.receitaService.getTotalReceitasMesAsync(this.mesSelecionado).subscribe({
      next: (total) => {
        this.totalReceitasMes = total;
        this.cdr.detectChanges();
      },
      error: (err) => {
        console.error('Erro ao carregar total:', err);
        this.totalReceitasMes = this.receitaService.getTotalReceitasMes(this.mesSelecionado);
        this.cdr.detectChanges();
      }
    });
  }

  get totalReceitas(): number {
    return this.totalReceitasMes;
  }

  formatarValor(valor: number): string {
    return new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'BRL',
    }).format(valor);
  }

  private getMesAtual(): string {
    const hoje = new Date();
    const mes = String(hoje.getMonth() + 1).padStart(2, '0');
    return `${hoje.getFullYear()}-${mes}`;
  }
}
