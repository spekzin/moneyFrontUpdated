import { CommonModule, isPlatformBrowser } from '@angular/common';
import { Component, OnInit, inject, PLATFORM_ID, ChangeDetectorRef } from '@angular/core';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { Categoria, CategoriaService, CreateCategoriaDto } from '../../services/categoria.service';
import { AuthService } from '../../services/auth.service';

@Component({
  selector: 'app-categoria',
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './categoria.html',
  styleUrl: './categoria.scss',
})
export class Categorias implements OnInit {
  private fb = inject(FormBuilder);
  private categoriaService = inject(CategoriaService);
  private authService = inject(AuthService);
  private platformId = inject(PLATFORM_ID);
  private cdr = inject(ChangeDetectorRef);

  // Controle do modal
  modalAberto: boolean = false;
  modoEdicao: boolean = false;
  categoriaSelecionada: Categoria | null = null;

  // Formulário
  categoriaForm!: FormGroup;

  // Lista de categorias
  categorias: Categoria[] = [];
  carregando = false;
  salvando = false;

  ngOnInit(): void {
    this.inicializarFormulario();
    this.carregarCategorias();
  }

  // Inicializa o formulário com validações
  inicializarFormulario(): void {
    this.categoriaForm = this.fb.group({
      nome: ['', [Validators.required, Validators.minLength(2)]],
      icone: [''],
      cor: ['#6366f1'],
    });
  }

  // Carrega as categorias da API
  carregarCategorias(): void {
    if (!isPlatformBrowser(this.platformId) || !this.authService.estaAutenticado()) {
      return;
    }
    this.carregando = true;
    this.categoriaService.carregarCategorias().subscribe({
      next: (categorias) => {
        this.categorias = categorias;
        this.carregando = false;
        this.cdr.detectChanges();
      },
      error: (err) => {
        console.error('Erro ao carregar categorias:', err);
        this.categorias = this.categoriaService.getCategorias();
        this.carregando = false;
        this.cdr.detectChanges();
      }
    });
  }

  // Abre o modal para nova categoria
  abrirModalNovaCategoria(): void {
    this.modoEdicao = false;
    this.categoriaSelecionada = null;
    this.categoriaForm.reset();
    this.categoriaForm.patchValue({ cor: '#6366f1' });
    this.modalAberto = true;
  }

  // Abre o modal para editar categoria
  abrirModalEditarCategoria(categoria: Categoria): void {
    this.modoEdicao = true;
    this.categoriaSelecionada = categoria;

    // Preenche o formulário com os dados da categoria
    this.categoriaForm.patchValue({
      nome: categoria.nome,
      icone: categoria.icone || '',
      cor: categoria.cor || '#6366f1',
    });

    this.modalAberto = true;
  }

  // Fecha o modal
  fecharModal(): void {
    this.modalAberto = false;
    this.categoriaForm.enable();
    this.categoriaForm.reset();
    this.modoEdicao = false;
    this.categoriaSelecionada = null;
  }

  // Salva a categoria (nova ou editada)
  salvarCategoria(): void {
    if (this.categoriaForm.invalid) {
      this.marcarCamposComoTocados();
      return;
    }

    const formValues = this.categoriaForm.value;
    const dto: CreateCategoriaDto = {
      nome: formValues.nome,
      icone: formValues.icone || undefined,
      cor: formValues.cor || undefined,
    };

    this.salvando = true;

    if (this.modoEdicao && this.categoriaSelecionada) {
      // Editar categoria existente
      this.categoriaService.atualizarCategoria(this.categoriaSelecionada.id, dto).subscribe({
        next: () => {
          this.carregarCategorias();
          this.fecharModal();
          this.salvando = false;
        },
        error: (err) => {
          console.error('Erro ao atualizar categoria:', err);
          this.salvando = false;
        }
      });
    } else {
      // Nova categoria
      this.categoriaService.salvarCategoria(dto).subscribe({
        next: () => {
          this.carregarCategorias();
          this.fecharModal();
          this.salvando = false;
        },
        error: (err) => {
          console.error('Erro ao salvar categoria:', err);
          this.salvando = false;
        }
      });
    }
  }

  // Exclui uma categoria
  excluirCategoria(categoria: Categoria): void {
    if (confirm(`Tem certeza que deseja excluir a categoria "${categoria.nome}"?`)) {
      this.categoriaService.excluirCategoria(categoria.id).subscribe({
        next: () => this.carregarCategorias(),
        error: (err) => console.error('Erro ao excluir categoria:', err)
      });
    }
  }

  // Visualiza os detalhes de uma categoria
  visualizarCategoria(categoria: Categoria): void {
    this.categoriaSelecionada = categoria;
    this.modoEdicao = false;

    // Preenche o formulário apenas para visualização (desabilitado)
    this.categoriaForm.patchValue({
      nome: categoria.nome,
      icone: categoria.icone || '',
      cor: categoria.cor || '#6366f1',
    });

    this.modalAberto = true;

    // Desabilita os campos para visualização
    this.categoriaForm.disable();
  }

  // Habilita a edição a partir do modo visualização
  habilitarEdicao(): void {
    this.modoEdicao = true;
    this.categoriaForm.enable();
  }

  // Marca todos os campos como tocados para mostrar erros
  marcarCamposComoTocados(): void {
    Object.keys(this.categoriaForm.controls).forEach((key) => {
      this.categoriaForm.get(key)?.markAsTouched();
    });
  }

  // Getter para facilitar o acesso aos campos no template
  get f() {
    return this.categoriaForm.controls;
  }
}
