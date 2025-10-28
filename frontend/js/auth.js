// frontend/js/auth.js
class AuthManager {
    constructor() {
        this.currentUser = null;
        this.init();
    }

    init() {
        this.checkAuthStatus();
        this.setupAuthModals();
    }

    async checkAuthStatus() {
        try {
            console.log('🔍 Verificando status de autenticação...');
            const user = await CafeAPI.getCurrentUser();
            console.log('✅ Usuário autenticado via API:', user);
            this.setCurrentUser(user);
            this.updateUI();
        } catch (error) {
            console.log('❌ Não autenticado via API:', error.message);
            console.log('📋 Verificando localStorage...');
            
            const userLocal = StorageManager.get('currentUser');
            if (userLocal) {
                console.log('🔄 Usando dados do localStorage:', userLocal);
                this.currentUser = userLocal;
                this.updateUI();
                this.showNotification('Sessão expirada, usando dados locais', 'warning');
            } else {
                console.log('🚫 Nenhuma autenticação encontrada');
                this.clearAuth();
            }
        }
    }

    setCurrentUser(user) {
        this.currentUser = user;
        StorageManager.set('currentUser', user);
        StorageManager.set('isLoggedIn', true);
        console.log('💾 Usuário salvo no localStorage:', user);
        this.updateUI();
    }

    clearAuth() {
        this.currentUser = null;
        StorageManager.remove('currentUser');
        StorageManager.remove('isLoggedIn');
        StorageManager.remove('carrinho');
        console.log('🧹 Dados de autenticação limpos');
        this.updateUI();
    }

    async login(credenciais) {
        try {
            this.showLoading('Entrando...');
            console.log('🔐 Iniciando processo de login...', credenciais);
            
            const result = await CafeAPI.login(credenciais);
            console.log('✅ Login API bem-sucedido:', result);
            
            // AGORA TENTA BUSCAR O USUÁRIO PARA VERIFICAR A SESSÃO
            console.log('🔄 Verificando sessão após login...');
            try {
                const userInfo = await CafeAPI.getCurrentUser();
                console.log('✅ Sessão verificada com sucesso:', userInfo);
            } catch (sessionError) {
                console.warn('⚠️ Sessão não verificada, mas login foi bem-sucedido:', sessionError);
            }
            
            this.setCurrentUser(result.user);
            this.hideModal('modal-login');
            this.showNotification('Login realizado com sucesso!', 'success');
            return result;
            
        } catch (error) {
            console.error('❌ Erro no login:', error);
            this.showNotification(error.message, 'error');
            throw error;
        } finally {
            this.hideLoading();
        }
    }

    async register(usuario) {
        try {
            this.showLoading('Criando conta...');
            console.log('📝 Registrando novo usuário...', usuario);
            
            const result = await CafeAPI.register(usuario);
            console.log('✅ Registro bem-sucedido:', result);
            
            this.hideModal('modal-cadastro');
            this.showNotification('Conta criada com sucesso! Faça login para continuar.', 'success');
            
            // Mostrar modal de login após cadastro
            setTimeout(() => {
                this.showModal('modal-login');
            }, 1000);
            
            return result;
        } catch (error) {
            console.error('❌ Erro no registro:', error);
            this.showNotification(error.message, 'error');
            throw error;
        } finally {
            this.hideLoading();
        }
    }

    async logout() {
        try {
            console.log('🚪 Iniciando logout...');
            await CafeAPI.logout();
            this.clearAuth();
            this.showNotification('Logout realizado com sucesso!', 'success');
            console.log('✅ Logout completo');
        } catch (error) {
            console.error('❌ Erro no logout:', error);
            this.clearAuth(); // Limpar mesmo com erro
            this.showNotification('Sessão encerrada', 'info');
        }
    }

    updateUI() {
        const loginBtn = document.getElementById('btn-login');
        const userActions = document.querySelector('.user-actions');
        const minhaContaBtn = document.getElementById('btn-minha-conta');
        
        console.log('🎨 Atualizando UI, usuário:', this.currentUser ? 'Logado' : 'Deslogado');
        
        if (this.currentUser) {
            // Usuário logado
            if (loginBtn) {
                loginBtn.textContent = 'Sair';
                loginBtn.onclick = () => this.logout();
                loginBtn.title = 'Clique para sair';
            }
            
            // Mostrar link para minha conta
            if (minhaContaBtn) {
                minhaContaBtn.style.display = 'inline-flex';
                minhaContaBtn.innerHTML = `👤 ${this.currentUser.nome.split(' ')[0]}`;
            }
            
        } else {
            // Usuário não logado
            if (loginBtn) {
                loginBtn.textContent = 'Entrar';
                loginBtn.onclick = () => this.showModal('modal-login');
                loginBtn.title = '';
                loginBtn.style.display = 'inline-block';
            }
            
            // Esconder link para minha conta
            if (minhaContaBtn) {
                minhaContaBtn.style.display = 'none';
            }
        }
    }

    setupAuthModals() {
        console.log('⚙️ Configurando modais de autenticação...');
        
        // Modal de Login
        const loginForm = document.getElementById('form-login');
        const linkCadastro = document.getElementById('link-cadastro');
        
        if (loginForm) {
            loginForm.addEventListener('submit', async (e) => {
                e.preventDefault();
                console.log('📝 Submetendo formulário de login...');
                
                const email = document.getElementById('login-email').value;
                const senha = document.getElementById('login-senha').value;
                
                try {
                    await this.login({ email, senha });
                    loginForm.reset();
                } catch (error) {
                    // Erro já tratado no método login
                }
            });
        }

        // Modal de Cadastro
        const cadastroForm = document.getElementById('form-cadastro');
        const linkLogin = document.getElementById('link-login');
        
        if (cadastroForm) {
            cadastroForm.addEventListener('submit', async (e) => {
                e.preventDefault();
                console.log('📝 Submetendo formulário de cadastro...');
                
                const usuario = {
                    nome: document.getElementById('cadastro-nome').value,
                    email: document.getElementById('cadastro-email').value,
                    telefone: document.getElementById('cadastro-telefone').value,
                    senha: document.getElementById('cadastro-senha').value
                };
                
                try {
                    await this.register(usuario);
                    cadastroForm.reset();
                } catch (error) {
                    // Erro já tratado no método register
                }
            });
        }

        // Links entre modais
        if (linkCadastro) {
            linkCadastro.addEventListener('click', (e) => {
                e.preventDefault();
                this.hideModal('modal-login');
                this.showModal('modal-cadastro');
            });
        }

        if (linkLogin) {
            linkLogin.addEventListener('click', (e) => {
                e.preventDefault();
                this.hideModal('modal-cadastro');
                this.showModal('modal-login');
            });
        }

        // Fechar modais
        this.setupModalCloseEvents();
    }

    setupModalCloseEvents() {
        console.log('❌ Configurando eventos de fechar modal...');
        
        // Fechar modal ao clicar no X
        document.querySelectorAll('.modal .close').forEach(closeBtn => {
            closeBtn.addEventListener('click', (e) => {
                const modal = e.target.closest('.modal');
                this.hideModal(modal.id);
            });
        });

        // Fechar modal ao clicar fora
        document.querySelectorAll('.modal').forEach(modal => {
            modal.addEventListener('click', (e) => {
                if (e.target === modal) {
                    this.hideModal(modal.id);
                }
            });
        });

        // Fechar modal com ESC
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape') {
                document.querySelectorAll('.modal').forEach(modal => {
                    if (modal.style.display === 'block') {
                        this.hideModal(modal.id);
                    }
                });
            }
        });
    }

    showModal(modalId) {
        const modal = document.getElementById(modalId);
        if (modal) {
            modal.style.display = 'block';
            document.body.style.overflow = 'hidden';
            console.log(`📂 Modal aberto: ${modalId}`);
        }
    }

    hideModal(modalId) {
        const modal = document.getElementById(modalId);
        if (modal) {
            modal.style.display = 'none';
            document.body.style.overflow = '';
            console.log(`📂 Modal fechado: ${modalId}`);
        }
    }

    showLoading(message = 'Carregando...') {
        console.log(`⏳ ${message}`);
        // Poderia implementar um spinner visual aqui
    }

    hideLoading() {
        console.log('✅ Loading completo');
        // Poderia remover o spinner visual aqui
    }

    showNotification(message, type = 'info') {
        console.log(`💬 Notificação [${type}]: ${message}`);
        
        // Criar notificação toast
        const notification = document.createElement('div');
        notification.className = `notification notification-${type}`;
        notification.innerHTML = `
            <div class="notification-content">
                <span class="notification-message">${message}</span>
                <button class="notification-close">&times;</button>
            </div>
        `;

        // Estilos da notificação
        notification.style.cssText = `
            position: fixed;
            top: 20px;
            right: 20px;
            background: ${type === 'error' ? '#f44336' : type === 'success' ? '#4caf50' : '#2196f3'};
            color: white;
            padding: 1rem 1.5rem;
            border-radius: 8px;
            box-shadow: 0 4px 12px rgba(0,0,0,0.15);
            z-index: 3000;
            max-width: 400px;
            animation: slideInRight 0.3s ease;
        `;

        document.body.appendChild(notification);

        // Botão fechar
        notification.querySelector('.notification-close').onclick = () => {
            notification.remove();
        };

        // Auto-remover após 5 segundos
        setTimeout(() => {
            if (notification.parentNode) {
                notification.remove();
            }
        }, 5000);

        // Adicionar estilos de animação se não existirem
        if (!document.querySelector('#notification-styles')) {
            const styles = document.createElement('style');
            styles.id = 'notification-styles';
            styles.textContent = `
                @keyframes slideInRight {
                    from {
                        transform: translateX(100%);
                        opacity: 0;
                    }
                    to {
                        transform: translateX(0);
                        opacity: 1;
                    }
                }
                .notification-close {
                    background: none;
                    border: none;
                    color: white;
                    font-size: 1.2rem;
                    cursor: pointer;
                    margin-left: 1rem;
                }
                .notification-content {
                    display: flex;
                    align-items: center;
                    justify-content: space-between;
                }
            `;
            document.head.appendChild(styles);
        }
    }
}

// Inicializar gerenciador de autenticação
const authManager = new AuthManager();