import { Component, OnInit, inject, HostListener, PLATFORM_ID, ChangeDetectorRef } from '@angular/core';
import { CommonModule, isPlatformBrowser } from '@angular/common';
import { ReceitaService } from '../../services/receita.service';
import { DespesaService } from '../../services/despesa.service';
import { AuthService } from '../../services/auth.service';
import { BaseChartDirective } from 'ng2-charts';
import { ChartConfiguration, ChartData } from 'chart.js';
import { forkJoin } from 'rxjs';

@Component({
  selector: 'app-dashboard',
  imports: [CommonModule, BaseChartDirective],
  templateUrl: './dashboard.html',
  styleUrl: './dashboard.scss',
})
export class Dashboard implements OnInit {
  private receitaService = inject(ReceitaService);
  private despesaService = inject(DespesaService);
  private authService = inject(AuthService);
  private platformId = inject(PLATFORM_ID);
  private cdr = inject(ChangeDetectorRef);
  
  mesSelecionado = this.getMesAtual();
  anoSelecionado = new Date().getFullYear();
  dropdownAberto = false;
  receitaMes = 0;
  despesasAvulsas = 0;
  despesasRecorrentes = 0;

  mesesDoAno = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'];
  mesesCompletos = ['Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho', 'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'];

  @HostListener('document:click', ['$event'])
  onDocumentClick(event: MouseEvent): void {
    const target = event.target as HTMLElement;
    if (!target.closest('.month-picker')) {
      this.dropdownAberto = false;
    }
  }

  // Gráfico de Pizza - Classificação de Despesas
  doughnutChartData: ChartData<'doughnut'> = {
    labels: ['Saídas', 'Recorrentes'],
    datasets: [{
      data: [0, 0],
      backgroundColor: ['#f43f5e', '#fbbf24'],
      borderColor: 'transparent',
      hoverOffset: 8
    }]
  };

  doughnutChartOptions: ChartConfiguration<'doughnut'>['options'] = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        position: 'bottom',
        labels: {
          color: '#e5e7eb',
          padding: 16,
          font: { family: 'Space Grotesk', size: 12 }
        }
      }
    },
    cutout: '65%'
  };

  // Gráfico de Barras - Evolução Mensal
  barChartData: ChartData<'bar'> = {
    labels: [],
    datasets: [
      {
        label: 'Entradas',
        data: [],
        backgroundColor: '#34d399',
        borderRadius: 6
      },
      {
        label: 'Despesas',
        data: [],
        backgroundColor: '#f43f5e',
        borderRadius: 6
      }
    ]
  };

  barChartOptions: ChartConfiguration<'bar'>['options'] = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        position: 'bottom',
        labels: {
          color: '#e5e7eb',
          padding: 16,
          font: { family: 'Space Grotesk', size: 12 }
        }
      }
    },
    scales: {
      x: {
        ticks: { color: '#94a3b8' },
        grid: { color: 'rgba(148, 163, 184, 0.1)' }
      },
      y: {
        ticks: { color: '#94a3b8' },
        grid: { color: 'rgba(148, 163, 184, 0.1)' }
      }
    }
  };

  ngOnInit(): void {
    this.sincronizarAnoDoMesSelecionado();

	// Evita NG0100 em SSR/hydration ao atualizar valores no primeiro ciclo.
	queueMicrotask(() => this.atualizarDados());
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
    this.atualizarDados();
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
    this.atualizarDados();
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
    this.atualizarDados();
  }

  isMesSelecionado(mesIndex: number): boolean {
    const [ano, mes] = this.mesSelecionado.split('-').map(Number);
    return ano === this.anoSelecionado && mes === mesIndex + 1;
  }

  isMesAtual(mesIndex: number): boolean {
    const hoje = new Date();
    return hoje.getFullYear() === this.anoSelecionado && hoje.getMonth() === mesIndex;
  }

  abrirSeletorMes(input: HTMLInputElement): void {
    const picker = input as HTMLInputElement & { showPicker?: () => void };
    if (typeof picker.showPicker === 'function') {
      picker.showPicker();
      return;
    }

    input.focus();
    input.click();
  }

  atualizarMes(event: Event): void {
    const target = event.target as HTMLInputElement;
    this.mesSelecionado = target.value;
    this.atualizarDados();
  }

  get despesasTotais(): number {
    return this.despesasAvulsas + this.despesasRecorrentes;
  }

  get saldoAtual(): number {
    return this.receitaMes - this.despesasTotais;
  }

  formatarValor(valor: number): string {
    return new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'BRL',
    }).format(valor);
  }

  private atualizarDados(): void {
    // Só faz requisições se estiver no browser e autenticado
    if (!isPlatformBrowser(this.platformId) || !this.authService.estaAutenticado()) {
      return;
    }

    // Carrega dados do backend
    forkJoin({
      receitas: this.receitaService.carregarReceitas(),
      despesas: this.despesaService.carregarDespesas(this.mesSelecionado),
      totalReceitas: this.receitaService.getTotalReceitasMesAsync(this.mesSelecionado),
      totalDespesas: this.despesaService.getTotalDespesasMes(this.mesSelecionado)
    }).subscribe({
      next: (data) => {
        this.receitaMes = data.totalReceitas;
        this.despesasAvulsas = data.totalDespesas.avulsas;
        this.despesasRecorrentes = data.totalDespesas.recorrentes;
        this.atualizarGraficos();
        this.cdr.detectChanges();
      },
      error: (err) => {
        console.error('Erro ao carregar dados do dashboard:', err);
        // Fallback para dados locais
        this.receitaMes = this.receitaService.getTotalReceitasMes(this.mesSelecionado);
        this.despesasAvulsas = this.despesaService.getTotalDespesasAvulsasMes(this.mesSelecionado);
        this.despesasRecorrentes = this.despesaService.getTotalDespesasRecorrentes();
        this.atualizarGraficos();
        this.cdr.detectChanges();
      }
    });
  }

  private atualizarGraficos(): void {
    // Atualiza gráfico de pizza
    this.doughnutChartData = {
      ...this.doughnutChartData,
      datasets: [{
        ...this.doughnutChartData.datasets[0],
        data: [this.despesasAvulsas || 1, this.despesasRecorrentes || 1]
      }]
    };

    // Atualiza gráfico de barras com últimos 6 meses
    this.atualizarGraficoBarras();
  }

  private atualizarGraficoBarras(): void {
    // Só faz requisições se estiver no browser e autenticado
    if (!isPlatformBrowser(this.platformId) || !this.authService.estaAutenticado()) {
      return;
    }

    const meses = this.getUltimos6Meses();
    const requests = meses.map(mes => 
      forkJoin({
        receita: this.receitaService.getTotalReceitasMesAsync(mes.valor),
        despesa: this.despesaService.getTotalDespesasMes(mes.valor)
      })
    );

    forkJoin(requests).subscribe({
      next: (results) => {
        const entradas = results.map(r => r.receita);
        const despesas = results.map(r => r.despesa.total);

        this.barChartData = {
          labels: meses.map(m => m.label),
          datasets: [
            { ...this.barChartData.datasets[0], data: entradas },
            { ...this.barChartData.datasets[1], data: despesas }
          ]
        };
        this.cdr.detectChanges();
      },
      error: (err) => {
        console.error('Erro ao carregar dados do gráfico:', err);
        // Fallback para dados locais
        const entradas = meses.map(mes => this.receitaService.getTotalReceitasMes(mes.valor));
        const despesasLocal: number[] = [];
        meses.forEach(mes => {
          const avulsas = this.despesaService.getTotalDespesasAvulsasMes(mes.valor);
          const recorrentes = this.despesaService.getTotalDespesasRecorrentes();
          despesasLocal.push(avulsas + recorrentes);
        });

        this.barChartData = {
          labels: meses.map(m => m.label),
          datasets: [
            { ...this.barChartData.datasets[0], data: entradas },
            { ...this.barChartData.datasets[1], data: despesasLocal }
          ]
        };
        this.cdr.detectChanges();
      }
    });
  }

  private getUltimos6Meses(): { valor: string; label: string }[] {
    const meses = [];
    const [ano, mes] = this.mesSelecionado.split('-').map(Number);
    const dataReferencia = new Date(ano, mes - 1, 1);
    
    for (let i = 5; i >= 0; i--) {
      const data = new Date(dataReferencia.getFullYear(), dataReferencia.getMonth() - i, 1);
      const valor = `${data.getFullYear()}-${String(data.getMonth() + 1).padStart(2, '0')}`;
      const label = data.toLocaleDateString('pt-BR', { month: 'short' }).replace('.', '');
      meses.push({ valor, label });
    }
    
    return meses;
  }

  private getMesAtual(): string {
    const hoje = new Date();
    const mes = String(hoje.getMonth() + 1).padStart(2, '0');
    return `${hoje.getFullYear()}-${mes}`;
  }
}
