// frontend/js/user.js
class UserApp {
    constructor() {
        this.currentUser = null;
        this.pedidos = [];
        this.enderecos = [];
        this.enderecoEditando = null;
        this.init();
    }

    async init() {
        await this.verificarAutenticacao();
        this.setupEventListeners();
        this.setupModals();
        await this.carregarDadosUsuario();
        this.carregarConteudoInicial();
    }

    async verificarAutenticacao() {
        try {
            this.currentUser = await CafeAPI.getCurrentUser();
            this.atualizarUIUsuario();
        } catch (error) {
            console.error('Usuário não autenticado:', error);
            this.redirecionarParaLogin();
        }
    }

    redirecionarParaLogin() {
    this.showNotification('Faça login para acessar sua conta', 'error');
    
    // Salvar a página atual para redirecionar depois do login
    StorageManager.set('redirectAfterLogin', 'user.html');
    
    setTimeout(() => {
        window.location.href = 'index.html';
    }, 2000);
}
    atualizarUIUsuario() {
        if (this.currentUser) {
            document.getElementById('user-name').textContent = this.currentUser.nome;
            document.getElementById('user-email').textContent = this.currentUser.email;
            
            if (this.currentUser.data_cadastro) {
                const dataCadastro = new Date(this.currentUser.data_cadastro);
                document.getElementById('user-since').textContent = 
                    dataCadastro.toLocaleDateString('pt-BR');
            }

            // Atualizar formulário de dados pessoais
            document.getElementById('dados-nome').value = this.currentUser.nome;
            document.getElementById('dados-email').value = this.currentUser.email;
            document.getElementById('dados-telefone').value = this.currentUser.telefone || '';
        }
    }

    setupEventListeners() {
        // Navegação entre abas
        document.querySelectorAll('.tab-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                this.mudarAba(e.target.dataset.tab);
            });
        });

        // Logout
        document.getElementById('btn-logout').addEventListener('click', () => {
            this.logout();
        });

        // Formulário de dados pessoais
        document.getElementById('form-dados').addEventListener('submit', (e) => {
            e.preventDefault();
            this.salvarDadosPessoais();
        });

        // Formulário de endereço
        document.getElementById('form-endereco').addEventListener('submit', (e) => {
            e.preventDefault();
            this.salvarEndereco();
        });

        // Formulário de senha
        document.getElementById('form-senha').addEventListener('submit', (e) => {
            e.preventDefault();
            this.alterarSenha();
        });

        // Menu mobile
        this.setupMobileMenu();
    }

    setupMobileMenu() {
        const menuBtn = document.getElementById('menu-mobile');
        const navLinks = document.querySelector('.nav-links');

        if (menuBtn && navLinks) {
            menuBtn.addEventListener('click', () => {
                navLinks.classList.toggle('active');
                menuBtn.textContent = navLinks.classList.contains('active') ? '✕' : '☰';
            });
        }
    }

    setupModals() {
        // Fechar modais
        document.querySelectorAll('.modal .close').forEach(closeBtn => {
            closeBtn.addEventListener('click', (e) => {
                const modal = e.target.closest('.modal');
                this.fecharModal(modal.id);
            });
        });

        // Fechar modal ao clicar fora
        document.querySelectorAll('.modal').forEach(modal => {
            modal.addEventListener('click', (e) => {
                if (e.target === modal) {
                    this.fecharModal(modal.id);
                }
            });
        });

        // Fechar com ESC
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape') {
                document.querySelectorAll('.modal').forEach(modal => {
                    if (modal.style.display === 'block') {
                        this.fecharModal(modal.id);
                    }
                });
            }
        });
    }

    mudarAba(aba) {
        // Atualizar botões ativos
        document.querySelectorAll('.tab-btn').forEach(btn => {
            btn.classList.remove('active');
        });
        document.querySelector(`[data-tab="${aba}"]`).classList.add('active');

        // Mostrar conteúdo da aba
        document.querySelectorAll('.tab-pane').forEach(pane => {
            pane.classList.remove('active');
        });
        document.getElementById(`tab-${aba}`).classList.add('active');

        // Carregar conteúdo específico da aba
        switch(aba) {
            case 'pedidos':
                this.carregarPedidos();
                break;
            case 'enderecos':
                this.carregarEnderecos();
                break;
            case 'dados':
                // Dados já carregados no init
                break;
        }
    }

    async carregarDadosUsuario() {
        try {
            // Carregar pedidos para calcular estatísticas
            await this.carregarPedidos();
            this.atualizarEstatisticas();
        } catch (error) {
            console.error('Erro ao carregar dados do usuário:', error);
        }
    }

    carregarConteudoInicial() {
        // Por padrão, carrega a aba de pedidos
        this.carregarPedidos();
    }

    async carregarPedidos() {
        try {
            this.mostrarLoading('pedidos', true);
            
            this.pedidos = await CafeAPI.getPedidosUsuario();
            this.renderizarPedidos();
            this.atualizarEstatisticas();
            
            this.mostrarLoading('pedidos', false);
        } catch (error) {
            console.error('Erro ao carregar pedidos:', error);
            this.mostrarLoading('pedidos', false);
            this.mostrarErro('pedidos', 'Erro ao carregar pedidos');
        }
    }

    renderizarPedidos() {
        const container = document.getElementById('pedidos-container');
        const semPedidos = document.getElementById('sem-pedidos');

        if (this.pedidos.length === 0) {
            container.innerHTML = '';
            semPedidos.style.display = 'block';
            return;
        }

        semPedidos.style.display = 'none';
        container.innerHTML = this.pedidos.map(pedido => this.criarHTMLPedido(pedido)).join('');
    }

    criarHTMLPedido(pedido) {
        const dataPedido = new Date(pedido.data_pedido).toLocaleDateString('pt-BR');
        const horaPedido = new Date(pedido.data_pedido).toLocaleTimeString('pt-BR');
        
        // Buscar itens do pedido (em uma implementação real, isso viria da API)
        const itensPedido = this.simularItensPedido(pedido.id_pedido);

        return `
            <div class="pedido-card">
                <div class="pedido-header">
                    <div class="pedido-info">
                        <h3>Pedido #${pedido.id_pedido}</h3>
                        <div class="pedido-meta">
                            <span>📅 ${dataPedido} às ${horaPedido}</span>
                            <span>📍 ${pedido.cidade} - ${pedido.estado}</span>
                            <span>💰 R$ ${pedido.valor_total.toFixed(2)}</span>
                        </div>
                    </div>
                    <div class="pedido-status">
                        <span class="status-${pedido.status.toLowerCase()} pedido-status">
                            ${this.formatarStatus(pedido.status)}
                        </span>
                    </div>
                </div>
                
                <div class="pedido-itens">
                    ${itensPedido.map(item => `
                        <div class="pedido-item">
                            <div class="item-info">
                                <div class="item-imagem">
                                    ${item.imagem_url ? 
                                        `<img src="${item.imagem_url}" alt="${item.nome}" style="width: 100%; height: 100%; object-fit: cover; border-radius: 8px;">` : 
                                        '☕'
                                    }
                                </div>
                                <div class="item-detalhes">
                                    <h4>${item.nome}</h4>
                                    <p>Quantidade: ${item.quantidade} × R$ ${item.preco_unitario.toFixed(2)}</p>
                                </div>
                            </div>
                            <div class="item-total">
                                R$ ${(item.quantidade * item.preco_unitario).toFixed(2)}
                            </div>
                        </div>
                    `).join('')}
                </div>
                
                <div class="pedido-total">
                    Total: R$ ${pedido.valor_total.toFixed(2)}
                </div>
            </div>
        `;
    }

    simularItensPedido(pedidoId) {
        // Em uma implementação real, isso viria da API
        // Aqui estamos simulando dados para demonstração
        const produtosSimulados = [
            { id_cafe: 1, nome: "Café Arábica Premium", preco_unitario: 29.90, quantidade: 2 },
            { id_cafe: 2, nome: "Expresso Italiano", preco_unitario: 24.90, quantidade: 1 }
        ];
        
        return produtosSimulados;
    }

    formatarStatus(status) {
        const statusMap = {
            'pendente': 'Pendente',
            'pago': 'Pago',
            'preparando': 'Preparando',
            'enviado': 'Enviado',
            'entregue': 'Entregue',
            'cancelado': 'Cancelado'
        };
        return statusMap[status.toLowerCase()] || status;
    }

    async carregarEnderecos() {
        try {
            this.mostrarLoading('enderecos', true);
            
            this.enderecos = await CafeAPI.getEnderecosUsuario();
            this.renderizarEnderecos();
            
            this.mostrarLoading('enderecos', false);
        } catch (error) {
            console.error('Erro ao carregar endereços:', error);
            this.mostrarLoading('enderecos', false);
            this.mostrarErro('enderecos', 'Erro ao carregar endereços');
        }
    }

    renderizarEnderecos() {
        const container = document.getElementById('enderecos-container');
        const semEnderecos = document.getElementById('sem-enderecos');

        if (this.enderecos.length === 0) {
            container.innerHTML = '';
            semEnderecos.style.display = 'block';
            return;
        }

        semEnderecos.style.display = 'none';
        container.innerHTML = this.enderecos.map(endereco => this.criarHTMLEndereco(endereco)).join('');
    }

    criarHTMLEndereco(endereco) {
        return `
            <div class="endereco-card ${endereco.principal ? 'principal' : ''}">
                ${endereco.principal ? '<div class="endereco-badge">Principal</div>' : ''}
                
                <div class="endereco-info">
                    <h4>${endereco.principal ? 'Endereço Principal' : 'Endereço de Entrega'}</h4>
                    <div class="endereco-detalhes">
                        <p><strong>${endereco.rua}, ${endereco.numero}</strong></p>
                        <p>${endereco.bairro}</p>
                        <p>${endereco.cidade} - ${endereco.estado}</p>
                        <p>CEP: ${this.formatarCEP(endereco.cep)}</p>
                    </div>
                </div>
                
                <div class="endereco-actions">
                    ${!endereco.principal ? `
                        <button class="endereco-btn principal" 
                                onclick="userApp.definirComoPrincipal(${endereco.id_endereco})">
                            Tornar Principal
                        </button>
                    ` : ''}
                    <button class="endereco-btn" 
                            onclick="userApp.editarEndereco(${endereco.id_endereco})">
                        Editar
                    </button>
                    ${!endereco.principal ? `
                        <button class="endereco-btn excluir" 
                                onclick="userApp.excluirEndereco(${endereco.id_endereco})">
                            Excluir
                        </button>
                    ` : ''}
                </div>
            </div>
        `;
    }

    formatarCEP(cep) {
        return cep.replace(/(\d{5})(\d{3})/, '$1-$2');
    }

    async salvarDadosPessoais() {
        try {
            const dados = {
                nome: document.getElementById('dados-nome').value,
                telefone: document.getElementById('dados-telefone').value
            };

            // Em uma implementação real, aqui chamaria a API para atualizar
            this.showNotification('Dados atualizados com sucesso!', 'success');
            
            // Atualizar dados locais
            this.currentUser.nome = dados.nome;
            this.currentUser.telefone = dados.telefone;
            this.atualizarUIUsuario();
            
        } catch (error) {
            this.showNotification('Erro ao atualizar dados: ' + error.message, 'error');
        }
    }

    mostrarModalEndereco(endereco = null) {
        this.enderecoEditando = endereco;
        const modal = document.getElementById('modal-endereco');
        const titulo = document.getElementById('modal-endereco-titulo');
        const form = document.getElementById('form-endereco');

        if (endereco) {
            titulo.textContent = 'Editar Endereço';
            // Preencher formulário com dados do endereço
            document.getElementById('endereco-cep').value = endereco.cep;
            document.getElementById('endereco-rua').value = endereco.rua;
            document.getElementById('endereco-numero').value = endereco.numero || '';
            document.getElementById('endereco-bairro').value = endereco.bairro;
            document.getElementById('endereco-cidade').value = endereco.cidade;
            document.getElementById('endereco-estado').value = endereco.estado;
            document.getElementById('endereco-principal').checked = endereco.principal;
        } else {
            titulo.textContent = 'Novo Endereço';
            form.reset();
        }

        this.mostrarModal('modal-endereco');
    }

    fecharModalEndereco() {
        this.fecharModal('modal-endereco');
        this.enderecoEditando = null;
    }

    async salvarEndereco() {
        try {
            const enderecoData = {
                cep: document.getElementById('endereco-cep').value,
                rua: document.getElementById('endereco-rua').value,
                numero: document.getElementById('endereco-numero').value,
                bairro: document.getElementById('endereco-bairro').value,
                cidade: document.getElementById('endereco-cidade').value,
                estado: document.getElementById('endereco-estado').value,
                principal: document.getElementById('endereco-principal').checked
            };

            if (this.enderecoEditando) {
                // Editar endereço existente
                // Em implementação real: await CafeAPI.atualizarEndereco(this.enderecoEditando.id_endereco, enderecoData);
                this.showNotification('Endereço atualizado com sucesso!', 'success');
            } else {
                // Criar novo endereço
                await CafeAPI.criarEndereco(enderecoData);
                this.showNotification('Endereço criado com sucesso!', 'success');
            }

            this.fecharModalEndereco();
            await this.carregarEnderecos(); // Recarregar lista
            
        } catch (error) {
            this.showNotification('Erro ao salvar endereço: ' + error.message, 'error');
        }
    }

    async definirComoPrincipal(idEndereco) {
        try {
            // Em implementação real: await CafeAPI.definirEnderecoPrincipal(idEndereco);
            this.showNotification('Endereço definido como principal!', 'success');
            await this.carregarEnderecos();
        } catch (error) {
            this.showNotification('Erro ao definir endereço principal: ' + error.message, 'error');
        }
    }

    async excluirEndereco(idEndereco) {
        if (!confirm('Tem certeza que deseja excluir este endereço?')) {
            return;
        }

        try {
            // Em implementação real: await CafeAPI.excluirEndereco(idEndereco);
            this.showNotification('Endereço excluído com sucesso!', 'success');
            await this.carregarEnderecos();
        } catch (error) {
            this.showNotification('Erro ao excluir endereço: ' + error.message, 'error');
        }
    }

    editarEndereco(idEndereco) {
        const endereco = this.enderecos.find(addr => addr.id_endereco === idEndereco);
        if (endereco) {
            this.mostrarModalEndereco(endereco);
        }
    }

    mostrarModalSenha() {
        document.getElementById('form-senha').reset();
        this.mostrarModal('modal-senha');
    }

    fecharModalSenha() {
        this.fecharModal('modal-senha');
    }

    async alterarSenha() {
        try {
            const senhaAtual = document.getElementById('senha-atual').value;
            const novaSenha = document.getElementById('nova-senha').value;
            const confirmarSenha = document.getElementById('confirmar-senha').value;

            if (novaSenha !== confirmarSenha) {
                throw new Error('As senhas não coincidem');
            }

            if (novaSenha.length < 6) {
                throw new Error('A nova senha deve ter pelo menos 6 caracteres');
            }

            // Em implementação real: await CafeAPI.alterarSenha(senhaAtual, novaSenha);
            this.showNotification('Senha alterada com sucesso!', 'success');
            this.fecharModalSenha();
            
        } catch (error) {
            this.showNotification('Erro ao alterar senha: ' + error.message, 'error');
        }
    }

    cancelarEdicao() {
        // Restaurar valores originais
        document.getElementById('dados-nome').value = this.currentUser.nome;
        document.getElementById('dados-telefone').value = this.currentUser.telefone || '';
        this.showNotification('Alterações canceladas', 'info');
    }

    async logout() {
        try {
            await authManager.logout();
            window.location.href = 'index.html';
        } catch (error) {
            console.error('Erro no logout:', error);
            window.location.href = 'index.html';
        }
    }

    async recarregarPedidos() {
        await this.carregarPedidos();
    }

    atualizarEstatisticas() {
        const totalPedidos = this.pedidos.length;
        const totalGasto = this.pedidos.reduce((total, pedido) => total + pedido.valor_total, 0);

        document.getElementById('total-pedidos').textContent = totalPedidos;
        document.getElementById('total-gasto').textContent = `R$ ${totalGasto.toFixed(2)}`;
    }

    mostrarLoading(tipo, mostrar) {
        const loadingElement = document.getElementById(`${tipo}-loading`);
        const containerElement = document.getElementById(`${tipo}-container`);

        if (mostrar) {
            loadingElement.style.display = 'block';
            if (containerElement) containerElement.style.display = 'none';
        } else {
            loadingElement.style.display = 'none';
            if (containerElement) containerElement.style.display = 
                tipo === 'enderecos' ? 'grid' : 'block';
        }
    }

    mostrarErro(tipo, mensagem) {
        const container = document.getElementById(`${tipo}-container`);
        container.innerHTML = `
            <div class="empty-state">
                <span>⚠️</span>
                <h3>Erro</h3>
                <p>${mensagem}</p>
                <button class="btn-primary" onclick="userApp.carregar${tipo.charAt(0).toUpperCase() + tipo.slice(1)}()">
                    Tentar Novamente
                </button>
            </div>
        `;
    }

    mostrarModal(modalId) {
        const modal = document.getElementById(modalId);
        if (modal) {
            modal.style.display = 'block';
            document.body.style.overflow = 'hidden';
        }
    }

    fecharModal(modalId) {
        const modal = document.getElementById(modalId);
        if (modal) {
            modal.style.display = 'none';
            document.body.style.overflow = '';
        }
    }

    showNotification(message, type = 'info') {
        // Reutilizar o sistema de notificação do authManager
        if (window.authManager) {
            authManager.showNotification(message, type);
        } else {
            // Fallback simples
            alert(`${type.toUpperCase()}: ${message}`);
        }
    }
}

// Inicializar aplicação quando o DOM estiver pronto
document.addEventListener('DOMContentLoaded', () => {
    window.userApp = new UserApp();
    console.log('👤 User App inicializado!');
});

// Adicionar máscara para CEP
document.addEventListener('DOMContentLoaded', function() {
    const cepInput = document.getElementById('endereco-cep');
    if (cepInput) {
        cepInput.addEventListener('input', function(e) {
            let value = e.target.value.replace(/\D/g, '');
            if (value.length > 5) {
                value = value.substring(0, 5) + '-' + value.substring(5, 8);
            }
            e.target.value = value;
        });
    }
});