import { CommonModule, isPlatformBrowser } from '@angular/common';
import { Component, OnInit, inject, HostListener, PLATFORM_ID, ChangeDetectorRef } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { Cartao, CartaoService } from '../../services/cartao.service';
import { Despesa, DespesaService, CreateDespesaDto } from '../../services/despesa.service';
import { AuthService } from '../../services/auth.service';

@Component({
  selector: 'app-despesa',
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './despesa.html',
  styleUrl: './despesa.scss',
})
export class Despesas implements OnInit {
  private cartaoService = inject(CartaoService);
  private despesaService = inject(DespesaService);
  private authService = inject(AuthService);
  private platformId = inject(PLATFORM_ID);
  private cdr = inject(ChangeDetectorRef);

  // Month picker
  mesSelecionado = this.getMesAtual();
  anoSelecionado = new Date().getFullYear();
  dropdownAberto = false;
  mesesDoAno = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'];
  mesesCompletos = [
    'Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho',
    'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'
  ];

  modalAberto: boolean = false;
  modoEdicao: boolean = false;
  despesaSelecionada: Despesa | null = null;
  carregando = false;
  salvando = false;

  despesaForm!: FormGroup;
  despesas: Despesa[] = [];
  cartoes: Cartao[] = [];
  
  // Totais
  totalAvulsas = 0;
  totalRecorrentes = 0;

  @HostListener('document:click', ['$event'])
  onDocumentClick(event: MouseEvent): void {
    const target = event.target as HTMLElement;
    if (!target.closest('.month-picker')) {
      this.dropdownAberto = false;
    }
  }

  constructor() {
    this.inicializarFormulario();
  }

  ngOnInit(): void {
    this.carregarDespesas();
    this.carregarCartoes();
    this.sincronizarAnoDoMesSelecionado();
    this.despesaForm.get('formaPagamento')?.valueChanges.subscribe((value) => {
      this.atualizarParcelasControl(value);
    });
    this.atualizarParcelasControl(this.despesaForm.get('formaPagamento')?.value);
  }

  // Month picker methods
  private getMesAtual(): string {
    const hoje = new Date();
    const mes = String(hoje.getMonth() + 1).padStart(2, '0');
    return `${hoje.getFullYear()}-${mes}`;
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
    this.carregarDespesas();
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
    this.carregarDespesas();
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
    this.carregarDespesas();
  }

  isMesSelecionado(mesIndex: number): boolean {
    const [ano, mes] = this.mesSelecionado.split('-').map(Number);
    return ano === this.anoSelecionado && mes === mesIndex + 1;
  }

  isMesAtual(mesIndex: number): boolean {
    const hoje = new Date();
    return hoje.getFullYear() === this.anoSelecionado && hoje.getMonth() === mesIndex;
  }

  // Totais
  get totalDespesas(): number {
    return this.totalAvulsas + this.totalRecorrentes;
  }

  get totalDespesasAvulsas(): number {
    return this.totalAvulsas;
  }

  get totalDespesasRecorrentes(): number {
    return this.totalRecorrentes;
  }

  formatarValor(valor: number): string {
    return new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'BRL',
    }).format(valor);
  }

  inicializarFormulario(): void {
    this.despesaForm = new FormGroup({
      nome: new FormControl('', [Validators.required, Validators.minLength(3)]),
      descricao: new FormControl(''),
      formaPagamento: new FormControl('', [Validators.required]),
      cartaoId: new FormControl(''),
      valor: new FormControl('', [Validators.required, Validators.min(1.0)]),
      parcelas: new FormControl(1, [Validators.min(1)]),
      dataCompra: new FormControl('', [Validators.required]),
      recorrente: new FormControl(false),
    });
  }

  carregarCartoes(): void {
    if (!isPlatformBrowser(this.platformId) || !this.authService.estaAutenticado()) {
      return;
    }
    this.cartaoService.carregarCartoes().subscribe({
      next: (cartoes) => this.cartoes = cartoes,
      error: (err) => {
        console.error('Erro ao carregar cartões:', err);
        this.cartoes = this.cartaoService.getCartoes();
      }
    });
  }

  getCartaoNome(cartaoId: string): string {
    const cartao = this.cartaoService.getCartaoPorId(cartaoId);
    return cartao?.nome ?? 'Cartão não encontrado';
  }

  carregarDespesas(): void {
    if (!isPlatformBrowser(this.platformId) || !this.authService.estaAutenticado()) {
      return;
    }
    this.carregando = true;
    this.despesaService.carregarDespesas(this.mesSelecionado).subscribe({
      next: (despesas) => {
        this.despesas = despesas;
        this.carregando = false;
        this.cdr.detectChanges();
      },
      error: (err) => {
        console.error('Erro ao carregar despesas:', err);
        this.despesas = this.despesaService.getDespesasPorMes(this.mesSelecionado);
        this.carregando = false;
        this.cdr.detectChanges();
      }
    });

    // Carregar totais
    this.despesaService.getTotalDespesasMes(this.mesSelecionado).subscribe({
      next: (totais) => {
        this.totalAvulsas = totais.avulsas;
        this.totalRecorrentes = totais.recorrentes;
        this.cdr.detectChanges();
      },
      error: (err) => {
        console.error('Erro ao carregar totais:', err);
        this.totalAvulsas = this.despesaService.getTotalDespesasAvulsasMes(this.mesSelecionado);
        this.totalRecorrentes = this.despesaService.getTotalDespesasRecorrentes();
        this.cdr.detectChanges();
      }
    });
  }
  abrirModalNovaDespesa(): void {
    this.modoEdicao = false;
    this.despesaSelecionada = null;
    this.despesaForm.reset();
    this.despesaForm.patchValue({ parcelas: 1, cartaoId: '' });
    this.carregarCartoes();
    this.atualizarParcelasControl(this.despesaForm.get('formaPagamento')?.value);
    this.modalAberto = true;
  }
  abrirModalEditarDespesa(despesa: Despesa): void {
    this.modoEdicao = true;
    this.despesaSelecionada = despesa;
    this.despesaForm.enable();
    this.carregarCartoes();
    this.despesaForm.patchValue({
      nome: despesa.nome,
      descricao: despesa.descricao ?? '',
      formaPagamento: despesa.formaPagamento,
      cartaoId: despesa.cartaoId ?? '',
      valor: despesa.valor,
      parcelas: despesa.parcelas ?? 1,
      dataCompra: despesa.dataCompra,
      recorrente: despesa.recorrente,
    });
    this.atualizarParcelasControl(this.despesaForm.get('formaPagamento')?.value);
    this.modalAberto = true;
  }
  visualizarDespesa(despesa: Despesa): void {
    this.modoEdicao = false;
    this.despesaSelecionada = despesa;
    this.carregarCartoes();
    this.despesaForm.patchValue({
      nome: despesa.nome,
      descricao: despesa.descricao ?? '',
      formaPagamento: despesa.formaPagamento,
      cartaoId: despesa.cartaoId ?? '',
      valor: despesa.valor,
      parcelas: despesa.parcelas ?? 1,
      dataCompra: despesa.dataCompra,
      recorrente: despesa.recorrente,
    });
    this.atualizarParcelasControl(this.despesaForm.get('formaPagamento')?.value);
    this.modalAberto = true;
    this.despesaForm.disable();
  }
  fecharModal(): void {
    this.modalAberto = false;
    this.despesaForm.enable();
    this.despesaForm.reset();
    this.despesaForm.patchValue({ cartaoId: '' });
    this.modoEdicao = false;
    this.despesaSelecionada = null;
    this.atualizarParcelasControl(this.despesaForm.get('formaPagamento')?.value);
  }
  salvarDespesa(): void {
    if (this.despesaForm.invalid) {
      this.marcarCamposComoTocados();
      return;
    }

    const formValue = this.despesaForm.value;
    const dataCompra = formValue.dataCompra;
    const [ano, mes] = dataCompra.split('-');
    const mesDespesa = `${ano}-${mes}`;

    const despesaData: CreateDespesaDto = {
      nome: formValue.nome,
      descricao: formValue.descricao || undefined,
      formaPagamento: formValue.formaPagamento,
      cartaoId: formValue.cartaoId || undefined,
      valor: Number(formValue.valor),
      valorParcela: this.calcularValorParcela(formValue.valor, formValue.parcelas),
      parcelas: formValue.parcelas ?? 1,
      dataCompra: dataCompra,
      mes: mesDespesa,
      recorrente: formValue.recorrente ?? false,
    };

    this.salvando = true;

    if (this.modoEdicao && this.despesaSelecionada) {
      this.despesaService.atualizarDespesa(this.despesaSelecionada.id, despesaData).subscribe({
        next: () => {
          this.carregarDespesas();
          this.fecharModal();
          this.salvando = false;
        },
        error: (err) => {
          console.error('Erro ao atualizar despesa:', err);
          this.salvando = false;
        }
      });
    } else {
      this.despesaService.salvarDespesa(despesaData).subscribe({
        next: () => {
          this.carregarDespesas();
          this.fecharModal();
          this.salvando = false;
        },
        error: (err) => {
          console.error('Erro ao salvar despesa:', err);
          this.salvando = false;
        }
      });
    }
  }

  excluirDespesa(despesa: Despesa): void {
    if (confirm(`Tem certeza que deseja excluir a despesa "${despesa.nome}"?`)) {
      this.despesaService.excluirDespesa(despesa.id).subscribe({
        next: () => this.carregarDespesas(),
        error: (err) => console.error('Erro ao excluir despesa:', err)
      });
    }
  }
  habilitarEdicao(): void {
    this.modoEdicao = true;
    this.despesaForm.enable();
  }
  // Marca todos os campos como tocados para mostrar erros
  marcarCamposComoTocados(): void {
    Object.keys(this.despesaForm.controls).forEach((key) => {
      this.despesaForm.get(key)?.markAsTouched();
    });
  }

  private formatDateInput(value: Date): string {
    const date = new Date(value);
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }

  // Getter para facilitar o acesso aos campos no template
  get f() {
    return this.despesaForm.controls;
  }

  get mostrarParcelas(): boolean {
    return this.despesaForm.get('formaPagamento')?.value === 'Cartão de Crédito';
  }

  private atualizarParcelasControl(formaPagamento: string | null | undefined): void {
    const parcelasControl = this.despesaForm.get('parcelas');
    if (!parcelasControl) {
      return;
    }

    if (formaPagamento === 'Cartão de Crédito') {
      parcelasControl.enable();
      parcelasControl.setValidators([Validators.required, Validators.min(1)]);
    } else {
      parcelasControl.reset(1);
      parcelasControl.clearValidators();
      parcelasControl.disable();
    }

    parcelasControl.updateValueAndValidity({ emitEvent: false });
  }

  private calcularValorParcela(valor: number, parcelas?: number): number | undefined {
    if (!this.mostrarParcelas || !parcelas || parcelas < 1) {
      return undefined;
    }

    const valorNormalizado = Number(valor) || 0;
    return Number((valorNormalizado / parcelas).toFixed(2));
  }
}
