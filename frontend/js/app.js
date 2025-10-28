// frontend/js/app.js
class CafeApp {
    constructor() {
        this.produtos = [];
        this.produtosFiltrados = [];
        this.carrinho = StorageManager.get('carrinho') || [];
        this.filtroAtual = 'todos';
        this.apiOnline = false;
        this.formaPagamentoSelecionada = null;
        this.init();
    }

    async init() {
        console.log('🚀 Inicializando Café App...');
        this.setupEventListeners();
        this.setupMobileMenu();
        this.setupBusca();
        this.setupPagamento();
        
        
        // Verificar conexão com API primeiro
        this.apiOnline = await this.verificarConexaoAPI();
        
        if (this.apiOnline) {
            await this.carregarProdutos();
        } else {
            this.carregarProdutosFallback();
        }
        
        this.atualizarCarrinhoUI();
    }

    setupEventListeners() {
        console.log('🔧 Configurando event listeners...');
        
        // Filtros de produtos
        document.querySelectorAll('.filtro-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                this.aplicarFiltro(e.target.dataset.tipo);
            });
        });

        // Modal do carrinho
        const btnCarrinho = document.getElementById('btn-carrinho');
        if (btnCarrinho) {
            btnCarrinho.addEventListener('click', () => {
                this.mostrarCarrinho();
            });
        }

        // Finalizar pedido
        const btnFinalizar = document.getElementById('btn-finalizar');
        if (btnFinalizar) {
            btnFinalizar.addEventListener('click', () => {
                this.finalizarPedido();
            });
        }

        // Navegação suave
        document.querySelectorAll('a[href^="#"]').forEach(anchor => {
            anchor.addEventListener('click', (e) => {
                e.preventDefault();
                const target = document.querySelector(anchor.getAttribute('href'));
                if (target) {
                    target.scrollIntoView({ behavior: 'smooth' });
                }
            });
        });
    }

    setupMobileMenu() {
        const menuBtn = document.getElementById('menu-mobile');
        const navLinks = document.querySelector('.nav-links');

        if (menuBtn && navLinks) {
            menuBtn.addEventListener('click', () => {
                navLinks.classList.toggle('active');
                menuBtn.textContent = navLinks.classList.contains('active') ? '✕' : '☰';
            });

            // Fechar menu ao clicar em um link
            document.querySelectorAll('.nav-link').forEach(link => {
                link.addEventListener('click', () => {
                    navLinks.classList.remove('active');
                    menuBtn.textContent = '☰';
                });
            });
        }
    }

    // ==================== SISTEMA DE BUSCA ====================

    setupBusca() {
        console.log('🔍 Configurando sistema de busca...');
        
        const inputBusca = document.getElementById('input-busca');
        const btnBusca = document.getElementById('btn-busca');
        const btnLimparBusca = document.getElementById('btn-limpar-busca');

        if (!inputBusca || !btnBusca) {
            console.error('❌ Elementos de busca não encontrados');
            return;
        }

        // Buscar ao clicar no botão
        btnBusca.addEventListener('click', () => {
            this.executarBusca();
        });

        // Buscar ao pressionar Enter
        inputBusca.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') {
                this.executarBusca();
            }
        });

        // Limpar busca
        if (btnLimparBusca) {
            btnLimparBusca.addEventListener('click', () => {
                this.limparBusca();
            });

        }

        console.log('✅ Sistema de busca configurado');
    }
    // ==================== SISTEMA DE PAGAMENTO ====================

// ==================== SISTEMA DE PAGAMENTO CORRIGIDO ====================

setupPagamento() {
    console.log('💳 Configurando sistema de pagamento...');
    
    // Event listeners para seleção de forma de pagamento
    document.querySelectorAll('.forma-pagamento-option').forEach(option => {
        option.addEventListener('click', (e) => {
            this.selecionarFormaPagamento(e.currentTarget.dataset.forma);
        });
    });

    // Botão para voltar ao carrinho do modal de pagamento
    const btnVoltarCarrinho = document.getElementById('btn-voltar-carrinho');
    if (btnVoltarCarrinho) {
        btnVoltarCarrinho.addEventListener('click', () => {
            this.voltarParaCarrinho();
        });
    }

    // Botão para confirmar pagamento
    const btnConfirmarPagamento = document.getElementById('btn-confirmar-pagamento');
    if (btnConfirmarPagamento) {
        btnConfirmarPagamento.addEventListener('click', () => {
            this.confirmarPagamento();
        });
    }

    // Prevenir fechamento com ESC
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && this.isModalPagamentoAberto()) {
            e.preventDefault();
            this.fecharModalPagamentoComConfirmacao();
        }
    });

    console.log('✅ Sistema de pagamento configurado');
}

// Métodos de controle do modal
abrirModalPagamento() {
    console.log('🎯 Abrindo modal de pagamento...');
    const modal = document.getElementById('modal-pagamento');
    if (modal) {
        modal.style.display = 'block';
        // Pequeno delay para garantir o render
        setTimeout(() => {
            modal.classList.add('active');
            console.log('✅ Modal de pagamento aberto com sucesso');
        }, 10);
    }
}

fecharModalPagamento() {
    console.log('🎯 Fechando modal de pagamento...');
    const modal = document.getElementById('modal-pagamento');
    if (modal) {
        modal.classList.remove('active');
        setTimeout(() => {
            modal.style.display = 'none';
        }, 300);
    }
}

fecharModalPagamentoComConfirmacao() {
    if (this.formaPagamentoSelecionada) {
        if (confirm('Tem certeza que deseja cancelar o pagamento? Sua seleção será perdida.')) {
            this.fecharModalPagamento();
        }
    } else {
        this.fecharModalPagamento();
    }
}

isModalPagamentoAberto() {
    const modal = document.getElementById('modal-pagamento');
    return modal && modal.style.display === 'block';
}

prosseguirParaPagamento() {
    if (this.carrinho.length === 0) {
        this.showNotification('Carrinho vazio', 'error');
        return;
    }

    console.log('🔄 Prosseguindo para pagamento...');
    
    // Fechar modal do carrinho se estiver aberto
    authManager.hideModal('modal-carrinho');
    
    // Pequeno delay para garantir que o modal do carrinho feche
    setTimeout(() => {
        // Calcular totais para exibir no resumo
        this.atualizarResumoPagamento();
        
        // Abrir nosso modal customizado
        this.abrirModalPagamento();
        
        // Resetar seleção de pagamento
        this.formaPagamentoSelecionada = null;
        document.querySelectorAll('.forma-pagamento-option').forEach(option => {
            option.classList.remove('selected');
        });
        
        const infoPagamento = document.getElementById('info-pagamento');
        if (infoPagamento) {
            infoPagamento.style.display = 'none';
        }
        
        this.atualizarBotaoConfirmacao();
        
        console.log('✅ Fluxo de pagamento iniciado');
    }, 100);
}

voltarParaCarrinho() {
    console.log('🔄 Voltando para carrinho...');
    this.fecharModalPagamento();
    
    // Pequeno delay para garantir a transição
    setTimeout(() => {
        this.mostrarCarrinho();
    }, 350);
}

selecionarFormaPagamento(forma) {
    console.log(`💳 Selecionando forma de pagamento: ${forma}`);
    
    // Remover seleção anterior
    document.querySelectorAll('.forma-pagamento-option').forEach(option => {
        option.classList.remove('selected');
    });

    // Adicionar seleção atual
    const optionSelecionada = document.querySelector(`[data-forma="${forma}"]`);
    if (optionSelecionada) {
        optionSelecionada.classList.add('selected');
    }

    this.formaPagamentoSelecionada = forma;
    
    // Atualizar informações específicas da forma de pagamento
    this.atualizarInfoPagamento(forma);
    
    // Habilitar/desabilitar botão de confirmação
    this.atualizarBotaoConfirmacao();
}

atualizarInfoPagamento(forma) {
    const infoPagamento = document.getElementById('info-pagamento');
    if (!infoPagamento) return;

    const infoConteudo = document.getElementById('info-pagamento-conteudo');
    if (!infoConteudo) return;

    let html = '';

    switch(forma) {
        case 'cartao':
            html = `
                <div class="form-pagamento-cartao">
                    <div class="form-group">
                        <label for="numero-cartao">Número do Cartão</label>
                        <input type="text" id="numero-cartao" placeholder="1234 5678 9012 3456" maxlength="19">
                    </div>
                    <div class="form-row">
                        <div class="form-group">
                            <label for="validade-cartao">Validade</label>
                            <input type="text" id="validade-cartao" placeholder="MM/AA" maxlength="5">
                        </div>
                        <div class="form-group">
                            <label for="cvv-cartao">CVV</label>
                            <input type="text" id="cvv-cartao" placeholder="123" maxlength="3">
                        </div>
                    </div>
                    <div class="form-group">
                        <label for="nome-cartao">Nome no Cartão</label>
                        <input type="text" id="nome-cartao" placeholder="Seu nome completo">
                    </div>
                    <div class="form-group">
                        <label for="parcelas">Parcelas</label>
                        <select id="parcelas">
                            <option value="1">1x sem juros</option>
                            <option value="2">2x sem juros</option>
                            <option value="3">3x sem juros</option>
                            <option value="4">4x sem juros</option>
                        </select>
                    </div>
                </div>
            `;
            break;

        case 'pix':
            html = `
                <div class="form-pagamento-pix">
                    <div class="pix-info">
                        <div class="pix-qr-code">
                            <div class="qr-placeholder">
                                <span>QR Code será gerado após confirmação</span>
                            </div>
                        </div>
                        <div class="pix-details">
                            <p><strong>Pagamento via PIX</strong></p>
                            <p>Escaneie o QR Code com seu app bancário</p>
                            <p>Ou copie o código PIX abaixo:</p>
                            <div class="pix-copy-code">
                                <code id="pix-code">00020126580014BR.GOV.BCB.PIX0136...</code>
                                <button class="btn-copy" onclick="app.copiarCodigoPix()">Copiar</button>
                            </div>
                        </div>
                    </div>
                </div>
            `;
            break;

        case 'boleto':
            html = `
                <div class="form-pagamento-boleto">
                    <div class="boleto-info">
                        <p><strong>Pagamento via Boleto Bancário</strong></p>
                        <p>O boleto será gerado após a confirmação do pedido</p>
                        <ul>
                            <li>Vencimento: 3 dias úteis</li>
                            <li>Pagável em qualquer banco ou lotérica</li>
                            <li>Código de barras será exibido após confirmação</li>
                        </ul>
                    </div>
                </div>
            `;
            break;

        default:
            html = '<p>Selecione uma forma de pagamento</p>';
    }

    infoConteudo.innerHTML = html;
    infoPagamento.style.display = 'block';
}

atualizarBotaoConfirmacao() {
    const btnConfirmar = document.getElementById('btn-confirmar-pagamento');
    if (btnConfirmar) {
        if (this.formaPagamentoSelecionada) {
            btnConfirmar.disabled = false;
            btnConfirmar.textContent = `Confirmar Pagamento com ${this.getNomeFormaPagamento(this.formaPagamentoSelecionada)}`;
        } else {
            btnConfirmar.disabled = true;
            btnConfirmar.textContent = 'Selecione uma forma de pagamento';
        }
    }
}

getNomeFormaPagamento(forma) {
    const formas = {
        'cartao': 'Cartão',
        'pix': 'PIX',
        'boleto': 'Boleto'
    };
    return formas[forma] || forma;
}

atualizarResumoPagamento() {
    const subtotal = this.carrinho.reduce((total, item) => total + (item.preco * item.quantidade), 0);
    const frete = 10.00; // Frete fixo por exemplo
    const total = subtotal + frete;

    // Atualizar valores no modal de pagamento
    const subtotalElement = document.getElementById('resumo-subtotal');
    const freteElement = document.getElementById('resumo-frete');
    const totalElement = document.getElementById('resumo-total');

    if (subtotalElement) subtotalElement.textContent = `R$ ${subtotal.toFixed(2)}`;
    if (freteElement) freteElement.textContent = `R$ ${frete.toFixed(2)}`;
    if (totalElement) totalElement.textContent = `R$ ${total.toFixed(2)}`;

    // Atualizar lista de itens
    const itensResumo = document.getElementById('resumo-itens');
    if (itensResumo) {
        itensResumo.innerHTML = this.carrinho.map(item => `
            <div class="resumo-item">
                <span class="resumo-item-nome">${item.nome} x${item.quantidade}</span>
                <span class="resumo-item-preco">R$ ${(item.preco * item.quantidade).toFixed(2)}</span>
            </div>
        `).join('');
    }
}

async confirmarPagamento() {
    if (!this.formaPagamentoSelecionada) {
        this.showNotification('Selecione uma forma de pagamento', 'error');
        return;
    }

    if (!this.apiOnline) {
        this.showNotification('API offline - Não é possível processar pagamento', 'error');
        return;
    }

    if (!authManager.currentUser) {
        this.showNotification('Faça login para finalizar o pedido', 'error');
        authManager.showModal('modal-login');
        return;
    }

    try {
        this.showNotification('Processando pagamento...', 'info');

        // Primeiro verificar endereços
        const enderecos = await CafeAPI.getEnderecosUsuario();
        
        if (enderecos.length === 0) {
            this.showNotification('Cadastre um endereço antes de finalizar o pedido', 'error');
            return;
        }

        const enderecoPrincipal = enderecos.find(addr => addr.principal) || enderecos[0];

        const pedidoData = {
            id_endereco: enderecoPrincipal.id_endereco,
            forma_pagamento: this.formaPagamentoSelecionada,
            itens: this.carrinho.map(item => ({
                id_cafe: item.id_cafe,
                nome: item.nome,
                quantidade: item.quantidade,
                preco: item.preco
            }))
        };

        const resultado = await CafeAPI.criarPedido(pedidoData);
        
        // Limpar carrinho após sucesso
        this.carrinho = [];
        this.salvarCarrinho();
        this.atualizarCarrinhoUI();
        this.fecharModalPagamento();
        
        this.showNotification(
            `Pedido #${resultado.pedido_id} criado com sucesso! Forma de pagamento: ${this.getNomeFormaPagamento(this.formaPagamentoSelecionada)}`, 
            'success'
        );
        
    } catch (error) {
        console.error('❌ Erro no pagamento:', error);
        this.showNotification(`Erro no pagamento: ${error.message}`, 'error');
    }
}

copiarCodigoPix() {
    const pixCode = document.getElementById('pix-code');
    if (pixCode) {
        navigator.clipboard.writeText(pixCode.textContent)
            .then(() => {
                this.showNotification('Código PIX copiado!', 'success');
            })
            .catch(() => {
                this.showNotification('Erro ao copiar código', 'error');
            });
    }
}
fecharModalPagamento() {
    authManager.hideModal('modal-pagamento');
}

// Método para evitar fechamento acidental
configurarModalPagamento() {
    const modal = document.getElementById('modal-pagamento');
    if (modal) {
        // Prevenir fechamento ao clicar no backdrop
        modal.addEventListener('click', (e) => {
            if (e.target === modal) {
                // Opcional: mostrar confirmação antes de fechar
                if (confirm('Deseja realmente cancelar o pagamento? Seu carrinho será mantido.')) {
                    this.fecharModalPagamento();
                }
            }
        });

        // Prevenir fechamento com ESC (opcional)
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape' && modal.style.display === 'block') {
                e.preventDefault();
                if (confirm('Deseja realmente cancelar o pagamento? Seu carrinho será mantido.')) {
                    this.fecharModalPagamento();
                }
            }
        });
    }
}

    async executarBusca() {
        const termo = document.getElementById('input-busca').value.trim();
        const btnLimparBusca = document.getElementById('btn-limpar-busca');
        const resultadoBusca = document.getElementById('resultado-busca');

        console.log(`🔍 Executando busca por: "${termo}"`);

        if (termo.length < 2) {
            this.showNotification('Digite pelo menos 2 caracteres para buscar', 'warning');
            return;
        }

        try {
            this.mostrarLoadingBusca(true);
            
            let produtosEncontrados = [];
            
            if (this.apiOnline) {
                produtosEncontrados = await CafeAPI.buscarProdutos(termo);
                console.log(`✅ ${produtosEncontrados.length} produtos encontrados na API`);
            } else {
                // Busca local quando API offline
                produtosEncontrados = this.buscarLocalmente(termo);
                console.log(`🔍 ${produtosEncontrados.length} produtos encontrados localmente`);
            }
            
            this.mostrarResultadoBusca(termo, produtosEncontrados);
            
            if (btnLimparBusca) {
                btnLimparBusca.style.display = 'inline-block';
            }
            
            // Adicionar classe para indicar busca ativa
            document.getElementById('produtos').classList.add('busca-ativa');
            
        } catch (error) {
            console.error('❌ Erro na busca:', error);
            
            // Tentar busca local em caso de erro
            const produtosEncontrados = this.buscarLocalmente(termo);
            this.mostrarResultadoBusca(termo, produtosEncontrados);
            
            if (btnLimparBusca) {
                btnLimparBusca.style.display = 'inline-block';
            }
            
            this.showNotification('Usando busca offline', 'warning');
        } finally {
            this.mostrarLoadingBusca(false);
        }
    }

    buscarLocalmente(termo) {
        if (!termo || termo.length < 2) return [];
        
        const termoLower = termo.toLowerCase();
        return this.produtos.filter(produto => 
            produto.nome.toLowerCase().includes(termoLower) ||
            (produto.descricao && produto.descricao.toLowerCase().includes(termoLower)) ||
            produto.tipo.toLowerCase().includes(termoLower)
        );
    }

    mostrarResultadoBusca(termo, produtos) {
        const resultadoBusca = document.getElementById('resultado-busca');
        const containerProdutos = document.getElementById('lista-produtos');
        const semProdutos = document.getElementById('sem-produtos');

        if (!resultadoBusca || !containerProdutos) {
            console.error('❌ Elementos de resultado não encontrados');
            return;
        }

        // Esconder produtos normais
        containerProdutos.style.display = 'none';
        if (semProdutos) semProdutos.style.display = 'none';
        resultadoBusca.style.display = 'block';

        if (produtos.length === 0) {
            resultadoBusca.innerHTML = `
                <div class="busca-info">
                    <p>🔍 Nenhum produto encontrado para <span class="busca-termo">"${termo}"</span></p>
                    <p>Tente usar termos diferentes ou verificar a ortografia.</p>
                </div>
            `;
        } else {
            resultadoBusca.innerHTML = `
                <div class="busca-info">
                    <p>🔍 <strong>${produtos.length}</strong> produto(s) encontrado(s) para <span class="busca-termo">"${termo}"</span></p>
                    ${!this.apiOnline ? '<p style="color: #ffa500; margin-top: 0.5rem;"><small>🔶 Modo offline</small></p>' : ''}
                </div>
                <div class="grid-produtos" style="margin-top: 1rem;">
                    ${produtos.map(produto => this.criarHTMLProdutoBusca(produto, termo)).join('')}
                </div>
            `;
        }
    }

    criarHTMLProdutoBusca(produto, termoBusca) {
        // Destacar o termo buscado no nome
        const nomeDestacado = this.destacarTermo(produto.nome, termoBusca);
        const descricaoDestacada = produto.descricao ? 
            this.destacarTermo(produto.descricao, termoBusca) : 
            'Café especial de alta qualidade';

        return `
            <div class="card-produto" data-tipo="${produto.tipo}">
                <div class="card-imagem">
                    <img src="${this.getImagemUrl(produto)}" 
                         alt="${produto.nome}" 
                         onerror="this.src='${this.getPlaceholderUrl()}'">
                </div>
                <div class="card-content">
                    <span class="tipo">${this.formatarTipo(produto.tipo)}</span>
                    <h3>${nomeDestacado}</h3>
                    <p class="descricao">${descricaoDestacada}</p>
                    <div class="preco">R$ ${produto.preco.toFixed(2)}</div>
                    <div class="estoque">${produto.estoque > 0 ? `${produto.estoque} em estoque` : 'Fora de estoque'}</div>
                    <button class="btn-adicionar" 
                            onclick="app.adicionarAoCarrinho(${produto.id_cafe})"
                            ${produto.estoque === 0 ? 'disabled' : ''}>
                        ${produto.estoque === 0 ? 'Fora de Estoque' : 'Adicionar ao Carrinho'}
                    </button>
                </div>
            </div>
        `;
    }

    getImagemUrl(produto) {
        // Se não tem imagem_url ou é inválida, usar placeholder simples
        if (!produto.imagem_url || produto.imagem_url === '' || produto.imagem_url.includes('FFFFFF?text')) {
            return this.getPlaceholderUrl();
        }
        return produto.imagem_url;
    }

    getPlaceholderUrl() {
        // Usar um placeholder SVG simples que não requer internet
        return 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMzAwIiBoZWlnaHQ9IjIwMCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj4KICA8cmVjdCB3aWR0aD0iMTAwJSIgaGVpZ2h0PSIxMDAlIiBmaWxsPSIjOEI0NTEzIi8+CiAgPHRleHQgeD0iNTAlIiB5PSI1MCUiIGZvbnQtZmFtaWx5PSJBcmlhbCwgc2Fucy1zZXJpZiIgZm9udC1zaXplPSIxOCIgZmlsbD0id2hpdGUiIHRleHQtYW5jaG9yPSJtaWRkbGUiIGR5PSIwLjNlbSI+Q2Fmw6kgR291cm1ldDwvdGV4dD4KPC9zdmc+';
    }

    destacarTermo(texto, termo) {
        if (!termo || !texto) return texto;
        
        try {
            const regex = new RegExp(`(${this.escapeRegex(termo)})`, 'gi');
            return texto.replace(regex, '<mark class="destaque-busca">$1</mark>');
        } catch (error) {
            console.error('Erro ao destacar termo:', error);
            return texto;
        }
    }

    escapeRegex(string) {
        return string.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    }

    limparBusca() {
        console.log('🧹 Limpando busca...');
        
        const inputBusca = document.getElementById('input-busca');
        const btnLimparBusca = document.getElementById('btn-limpar-busca');
        const resultadoBusca = document.getElementById('resultado-busca');
        const containerProdutos = document.getElementById('lista-produtos');

        // Limpar campo de busca
        if (inputBusca) inputBusca.value = '';
        
        // Esconder elementos de busca
        if (btnLimparBusca) btnLimparBusca.style.display = 'none';
        if (resultadoBusca) resultadoBusca.style.display = 'none';
        
        // Remover classe de busca ativa
        const produtosSection = document.getElementById('produtos');
        if (produtosSection) produtosSection.classList.remove('busca-ativa');
        
        // Mostrar produtos normais
        if (containerProdutos) containerProdutos.style.display = 'grid';
        
        // Reaplicar filtro atual se houver
        this.aplicarFiltro(this.filtroAtual);
    }

    mostrarLoadingBusca(mostrar) {
        const btnBusca = document.getElementById('btn-busca');
        
        if (btnBusca) {
            if (mostrar) {
                btnBusca.innerHTML = '⏳';
                btnBusca.disabled = true;
            } else {
                btnBusca.innerHTML = '🔍';
                btnBuspa.disabled = false;
            }
        }
    }

    async verificarConexaoAPI() {
        try {
            await CafeAPI.healthCheck();
            console.log('✅ API conectada com sucesso');
            return true;
        } catch (error) {
            console.error('❌ Erro na conexão com a API:', error);
            this.showNotification('Modo offline ativado - API não disponível', 'warning');
            return false;
        }
    }

    async carregarProdutos() {
        console.log('📦 Carregando produtos da API...');
        try {
            this.mostrarLoading(true);
            this.produtos = await CafeAPI.getProdutos();
            console.log(`✅ ${this.produtos.length} produtos carregados da API:`, this.produtos);
            this.produtosFiltrados = [...this.produtos];
            this.renderizarProdutos();
            this.mostrarLoading(false);
            
            // Salvar produtos no localStorage para uso offline
            StorageManager.set('produtos_cache', this.produtos);
            
        } catch (error) {
            console.error('❌ Erro ao carregar produtos da API:', error);
            this.mostrarLoading(false);
            
            // Tentar carregar do cache
            this.carregarProdutosFallback();
            this.showNotification('Usando dados em cache - API offline', 'warning');
        }
    }

    carregarProdutosFallback() {
        console.log('📦 Carregando produtos do cache...');
        const produtosCache = StorageManager.get('produtos_cache');
        
        if (produtosCache && produtosCache.length > 0) {
            this.produtos = produtosCache;
            this.produtosFiltrados = [...this.produtos];
            console.log(`✅ ${this.produtos.length} produtos carregados do cache`);
            this.renderizarProdutos();
        } else {
            // Dados de fallback se não há cache
            this.produtos = this.getProdutosFallback();
            this.produtosFiltrados = [...this.produtos];
            console.log(`✅ ${this.produtos.length} produtos de fallback carregados`);
            this.renderizarProdutos();
            this.showNotification('Usando dados de demonstração', 'info');
        }
    }

    getProdutosFallback() {
        // Dados de exemplo para quando a API não está disponível
        return [
            {
                id_cafe: 1,
                nome: "Café Arábica Premium",
                tipo: "grão",
                descricao: "Café especial de alta qualidade, grãos selecionados",
                preco: 24.90,
                estoque: 10,
                imagem_url: ""
            },
            {
                id_cafe: 2,
                nome: "Café Expresso Italiano",
                tipo: "moído",
                descricao: "Blend especial para espresso, moagem fina",
                preco: 19.90,
                estoque: 15,
                imagem_url: ""
            },
            {
                id_cafe: 3,
                nome: "Cápsulas Gourmet",
                tipo: "cápsula",
                descricao: "Cápsulas compatíveis com principais máquinas",
                preco: 29.90,
                estoque: 20,
                imagem_url: ""
            },
            {
                id_cafe: 4,
                nome: "Café Orgânico",
                tipo: "grão",
                descricao: "Cultivado sem agrotóxicos, sabor suave",
                preco: 27.90,
                estoque: 8,
                imagem_url: ""
            },
            {
                id_cafe: 5,
                nome: "Café Descafeinado",
                tipo: "moído",
                descricao: "Para quem prefere café sem cafeína",
                preco: 22.90,
                estoque: 12,
                imagem_url: ""
            },
            {
                id_cafe: 6,
                nome: "Cápsulas Intensas",
                tipo: "cápsula",
                descricao: "Sabor intenso e encorpado",
                preco: 31.90,
                estoque: 18,
                imagem_url: ""
            }
        ];
    }

    aplicarFiltro(tipo) {
        console.log(`🎛️ Aplicando filtro: ${tipo}`);
        
        // Atualizar botões ativos
        document.querySelectorAll('.filtro-btn').forEach(btn => {
            btn.classList.remove('active');
        });
        event.target.classList.add('active');

        this.filtroAtual = tipo;
        
        if (tipo === 'todos') {
            this.produtosFiltrados = [...this.produtos];
        } else {
            this.produtosFiltrados = this.produtos.filter(produto => 
                produto.tipo && produto.tipo.toLowerCase() === tipo.toLowerCase()
            );
        }

        console.log(`📊 ${this.produtosFiltrados.length} produtos após filtro`);
        this.renderizarProdutos();
    }

    renderizarProdutos() {
        const container = document.getElementById('lista-produtos');
        const semProdutos = document.getElementById('sem-produtos');

        if (!container) {
            console.error('❌ Container de produtos não encontrado');
            return;
        }

        if (this.produtosFiltrados.length === 0) {
            container.style.display = 'none';
            if (semProdutos) semProdutos.style.display = 'block';
            return;
        }

        container.style.display = 'grid';
        if (semProdutos) semProdutos.style.display = 'none';

        container.innerHTML = this.produtosFiltrados.map(produto => `
            <div class="card-produto" data-tipo="${produto.tipo}">
                <div class="card-imagem">
                    <img src="${this.getImagemUrl(produto)}" 
                         alt="${produto.nome}" 
                         onerror="this.src='${this.getPlaceholderUrl()}'">
                </div>
                <div class="card-content">
                    <span class="tipo">${this.formatarTipo(produto.tipo)}</span>
                    <h3>${produto.nome}</h3>
                    <p class="descricao">${produto.descricao || 'Café especial de alta qualidade'}</p>
                    <div class="preco">R$ ${produto.preco ? produto.preco.toFixed(2) : '0.00'}</div>
                    <div class="estoque">${produto.estoque > 0 ? `${produto.estoque} em estoque` : 'Fora de estoque'}</div>
                    <button class="btn-adicionar" 
                            onclick="app.adicionarAoCarrinho(${produto.id_cafe})"
                            ${!produto.estoque || produto.estoque === 0 ? 'disabled' : ''}>
                        ${!produto.estoque || produto.estoque === 0 ? 'Fora de Estoque' : 'Adicionar ao Carrinho'}
                    </button>
                </div>
            </div>
        `).join('');

        console.log('✅ Produtos renderizados');
    }

    formatarTipo(tipo) {
        if (!tipo) return 'Produto';
        
        const tipos = {
            'grão': 'Café em Grão',
            'moído': 'Café Moído',
            'cápsula': 'Cápsulas',
            'grao': 'Café em Grão',
            'moido': 'Café Moído',
            'capsula': 'Cápsulas'
        };
        return tipos[tipo.toLowerCase()] || tipo;
    }

    adicionarAoCarrinho(idProduto) {
        const produto = this.produtos.find(p => p.id_cafe === idProduto);
        
        if (!produto) {
            this.showNotification('Produto não encontrado', 'error');
            return;
        }

        if (!produto.estoque || produto.estoque === 0) {
            this.showNotification('Produto fora de estoque', 'error');
            return;
        }

        const itemExistente = this.carrinho.find(item => item.id_cafe === idProduto);

        if (itemExistente) {
            if (itemExistente.quantidade >= produto.estoque) {
                this.showNotification('Quantidade máxima em estoque atingida', 'error');
                return;
            }
            itemExistente.quantidade++;
        } else {
            this.carrinho.push({
                id_cafe: produto.id_cafe,
                nome: produto.nome,
                preco: produto.preco,
                imagem_url: produto.imagem_url,
                quantidade: 1,
                estoque: produto.estoque
            });
        }

        this.salvarCarrinho();
        this.atualizarCarrinhoUI();
        this.showNotification(`${produto.nome} adicionado ao carrinho!`, 'success');
    }

    removerDoCarrinho(idProduto) {
        this.carrinho = this.carrinho.filter(item => item.id_cafe !== idProduto);
        this.salvarCarrinho();
        this.atualizarCarrinhoUI();
        this.mostrarCarrinho(); // Atualizar modal se estiver aberto
        this.showNotification('Produto removido do carrinho', 'info');
    }

    atualizarQuantidadeCarrinho(idProduto, novaQuantidade) {
        const item = this.carrinho.find(item => item.id_cafe === idProduto);
        
        if (item && novaQuantidade > 0 && novaQuantidade <= item.estoque) {
            item.quantidade = novaQuantidade;
            this.salvarCarrinho();
            this.atualizarCarrinhoUI();
            this.mostrarCarrinho(); // Atualizar modal se estiver aberto
        } else if (novaQuantidade === 0) {
            this.removerDoCarrinho(idProduto);
        }
    }

    salvarCarrinho() {
        StorageManager.set('carrinho', this.carrinho);
    }

    atualizarCarrinhoUI() {
        const count = this.carrinho.reduce((total, item) => total + item.quantidade, 0);
        const countElement = document.getElementById('carrinho-count');
        if (countElement) {
            countElement.textContent = count;
        }
    }

    mostrarCarrinho() {
        const modal = document.getElementById('modal-carrinho');
        const itensContainer = document.getElementById('carrinho-itens');
        const vazioContainer = document.getElementById('carrinho-vazio');
        const totalContainer = document.getElementById('carrinho-total');
        const subtotalElement = document.getElementById('carrinho-subtotal');
        const totalElement = document.getElementById('carrinho-total-valor');

        if (!modal || !itensContainer) return;

        if (this.carrinho.length === 0) {
            itensContainer.innerHTML = '';
            if (vazioContainer) vazioContainer.style.display = 'block';
            if (totalContainer) totalContainer.style.display = 'none';
        } else {
            if (vazioContainer) vazioContainer.style.display = 'none';
            if (totalContainer) totalContainer.style.display = 'block';

            // Calcular totais
            const subtotal = this.carrinho.reduce((total, item) => total + (item.preco * item.quantidade), 0);
            if (subtotalElement) subtotalElement.textContent = subtotal.toFixed(2);
            if (totalElement) totalElement.textContent = subtotal.toFixed(2);

            // Renderizar itens
            itensContainer.innerHTML = this.carrinho.map(item => `
                <div class="carrinho-item">
                    <div class="carrinho-item-info">
                        <div class="carrinho-item-nome">${item.nome}</div>
                        <div class="carrinho-item-detalhes">
                            <span>R$ ${item.preco.toFixed(2)}</span>
                            <span>Estoque: ${item.estoque}</span>
                        </div>
                    </div>
                    <div class="carrinho-item-acoes">
                        <button class="quantidade-btn" 
                                onclick="app.atualizarQuantidadeCarrinho(${item.id_cafe}, ${item.quantidade - 1})"
                                ${item.quantidade <= 1 ? 'disabled' : ''}>-</button>
                        <span class="quantidade">${item.quantidade}</span>
                        <button class="quantidade-btn" 
                                onclick="app.atualizarQuantidadeCarrinho(${item.id_cafe}, ${item.quantidade + 1})"
                                ${item.quantidade >= item.estoque ? 'disabled' : ''}>+</button>
                        <button class="remover-btn" 
                                onclick="app.removerDoCarrinho(${item.id_cafe})">×</button>
                    </div>
                </div>
            `).join('');
        }

        authManager.showModal('modal-carrinho');
    }

   async finalizarPedido() {
    console.log('🎯 Finalizar pedido clicado');
    
    if (this.carrinho.length === 0) {
        this.showNotification('Carrinho vazio', 'error');
        return;
    }

    if (!authManager.currentUser) {
        this.showNotification('Faça login para finalizar o pedido', 'error');
        authManager.showModal('modal-login');
        return;
    }

    console.log('✅ Usuário autenticado, prosseguindo para pagamento...');
    
    // Em vez de finalizar diretamente, abrir modal de pagamento
    this.prosseguirParaPagamento();
}

    mostrarLoading(mostrar) {
        const loading = document.getElementById('loading');
        const lista = document.getElementById('lista-produtos');
        
        if (loading) {
            loading.style.display = mostrar ? 'block' : 'none';
        }
        if (lista) {
            lista.style.display = mostrar ? 'none' : 'grid';
        }
    }

    mostrarErroCarregamento() {
        const container = document.getElementById('lista-produtos');
        if (container) {
            container.innerHTML = `
                <div class="erro-carregamento">
                    <h3>Erro ao carregar produtos</h3>
                    <p>Não foi possível carregar os produtos. Tente novamente mais tarde.</p>
                    <button class="btn-primary" onclick="app.carregarProdutos()">Tentar Novamente</button>
                </div>
            `;
        }
    }

    showNotification(message, type = 'info') {
        authManager.showNotification(message, type);
    }
}

// Funções globais
function scrollToProdutos() {
    document.getElementById('produtos').scrollIntoView({ 
        behavior: 'smooth',
        block: 'start'
    });
}

// Inicializar aplicação quando o DOM estiver pronto
document.addEventListener('DOMContentLoaded', () => {
    window.app = new CafeApp();
    console.log('🚀 Café Gourmet inicializado!');
});

// Prevenir erros de console em navegadores antigos
if (typeof console === "undefined") {
    window.console = {
        log: function() {},
        error: function() {},
        warn: function() {}
    };
}
// Debug temporário - remover depois
document.addEventListener('click', (e) => {
    if (e.target.closest('#modal-pagamento')) {
        console.log('🎯 Click no modal de pagamento:', e.target);
    }
});

// Verificar se há event listeners conflitantes
setTimeout(() => {
    console.log('🔍 Verificando modais abertos...');
    const modalPagamento = document.getElementById('modal-pagamento');
    console.log('Modal pagamento:', modalPagamento?.style.display);
    
    // Verificar se o authManager está interferindo
    if (window.authManager) {
        console.log('AuthManager encontrado');
    }
}, 1000);