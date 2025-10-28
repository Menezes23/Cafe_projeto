// frontend/js/api.js
class CafeAPI {
    static baseURL = 'http://127.0.0.1:5000/api';

    static async request(url, options = {}) {
        const fullURL = `${this.baseURL}${url}`;
        console.log(`🌐 Fazendo requisição para: ${fullURL}`);
        
        const config = {
            method: options.method || 'GET',
            headers: {
                'Content-Type': 'application/json',
                ...options.headers
            },
            credentials: 'include',
            body: options.body ? JSON.stringify(options.body) : undefined
        };

        console.log('🔧 Configuração da requisição:', {
            method: config.method,
            headers: config.headers,
            hasBody: !!config.body,
            credentials: config.credentials
        });
        
        try {
            const response = await fetch(fullURL, config);
            console.log(`📨 Resposta: ${response.status} ${response.statusText}`);
            console.log('🍪 Cookies enviados/recibidos');

            if (!response.ok) {
                const errorText = await response.text();
                console.error(`❌ Erro ${response.status}:`, errorText);
                
                let errorData;
                try {
                    errorData = JSON.parse(errorText);
                } catch {
                    errorData = { error: errorText || `Erro ${response.status}` };
                }
                
                throw new Error(errorData.error || `Erro ${response.status}: ${response.statusText}`);
            }

            const data = await response.json();
            console.log('✅ Requisição bem-sucedida:', data);
            return data;
            
        } catch (error) {
            console.error('💥 Erro na requisição:', error);
            
            if (error.name === 'TypeError' && error.message.includes('Failed to fetch')) {
                throw new Error('Não foi possível conectar com o servidor. Verifique se o backend está rodando.');
            }
            
            throw error;
        }
    }

    static async get(url) {
        return await this.request(url);
    }

    static async post(url, data) {
        return await this.request(url, {
            method: 'POST',
            body: data
        });
    }

    // ==================== AUTENTICAÇÃO ====================
    static async login(credenciais) {
        console.log('🔐 Tentando login...', credenciais);
        return await this.post('/auth/login', credenciais);
    }

    static async register(usuario) {
        console.log('📝 Registrando novo usuário...', usuario);
        return await this.post('/auth/register', usuario);
    }

    static async logout() {
        console.log('🚪 Fazendo logout...');
        return await this.post('/auth/logout', {});
    }

    static async getCurrentUser() {
        console.log('👤 Buscando usuário atual...');
        return await this.get('/auth/me');
    }

    // ==================== PRODUTOS ====================
    static async getProdutos() {
        console.log('📦 Buscando produtos...');
        return await this.get('/produtos');
    }

    static async getProduto(id) {
        console.log(`📦 Buscando produto ${id}...`);
        return await this.get(`/produtos/${id}`);
    }

    static async getProdutosPorTipo(tipo) {
        console.log(`📦 Buscando produtos do tipo ${tipo}...`);
        return await this.get(`/produtos/tipo/${tipo}`);
    }

    // ==================== BUSCA ====================
    static async buscarProdutos(termo) {
        console.log(`🔍 Buscando produtos por: "${termo}"`);
        return await this.get(`/produtos/busca/${encodeURIComponent(termo)}`);
    }

    // ==================== PEDIDOS ====================
    static async criarPedido(pedidoData) {
        console.log('🛒 Criando pedido...', pedidoData);
        return await this.post('/pedidos', pedidoData);
    }

    static async getPedidosUsuario() {
        console.log('📋 Buscando pedidos do usuário...');
        return await this.get('/pedidos/usuario');
    }

    static async getItensPedido(pedidoId) {
        console.log(`📦 Buscando itens do pedido ${pedidoId}...`);
        return await this.get(`/pedidos/${pedidoId}/itens`);
    }

    // ==================== ENDEREÇOS ====================
    static async criarEndereco(enderecoData) {
        console.log('🏠 Criando endereço...', enderecoData);
        return await this.post('/enderecos', enderecoData);
    }

    static async getEnderecosUsuario() {
        console.log('🏠 Buscando endereços do usuário...');
        return await this.get('/enderecos/usuario');
    }

    // ==================== USUÁRIO ====================
    static async atualizarUsuario(dados) {
        console.log('✏️ Atualizando dados do usuário...', dados);
        return await this.request('/usuarios', {
            method: 'PUT',
            body: dados
        });
    }

    // ==================== HEALTH CHECK ====================
    static async healthCheck() {
        console.log('🔍 Verificando saúde da API...');
        return await this.get('/health');
    }
}

// Utilitários para localStorage
class StorageManager {
    static get(key) {
        try {
            const item = localStorage.getItem(key);
            return item ? JSON.parse(item) : null;
        } catch (error) {
            console.error('Erro ao ler do localStorage:', error);
            return null;
        }
    }

    static set(key, value) {
        try {
            localStorage.setItem(key, JSON.stringify(value));
            return true;
        } catch (error) {
            console.error('Erro ao salvar no localStorage:', error);
            return false;
        }
    }

    static remove(key) {
        try {
            localStorage.removeItem(key);
            return true;
        } catch (error) {
            console.error('Erro ao remover do localStorage:', error);
            return false;
        }
    }

    static clear() {
        try {
            localStorage.clear();
            return true;
        } catch (error) {
            console.error('Erro ao limpar localStorage:', error);
            return false;
        }
    }
}