from flask import Flask, jsonify, request, session
from flask_cors import CORS
import sqlite3
import bcrypt
from datetime import datetime
from database import get_db_connection, init_db

app = Flask(__name__)
app.secret_key = 'cafe_gourmet_secret_key_2024_super_segura_mudar_em_producao'

# CONFIGURAÇÃO CRÍTICA DA SESSÃO
app.config.update(
    SESSION_COOKIE_SAMESITE='Lax',
    SESSION_COOKIE_SECURE=False,
    SESSION_COOKIE_HTTPONLY=True,
    SESSION_COOKIE_NAME='cafe_gourmet_session',
    PERMANENT_SESSION_LIFETIME=3600
)

# CORS CONFIGURADO CORRETAMENTE
CORS(app, 
     supports_credentials=True,
     origins=['http://127.0.0.1:5000', 'http://localhost:5000', 'http://127.0.0.1:5500', 'http://localhost:5500', 'file://'],
     methods=['GET', 'POST', 'PUT', 'DELETE'],
     allow_headers=['Content-Type', 'Authorization'],
     expose_headers=['Content-Type'])

# ==================== ROTAS DE AUTENTICAÇÃO ====================

@app.route('/api/auth/register', methods=['POST'])
def register():
    try:
        data = request.json
        required_fields = ['nome', 'email', 'senha', 'telefone']
        
        for field in required_fields:
            if field not in data or not data[field]:
                return jsonify({"error": f"Campo '{field}' é obrigatório"}), 400
        
        # Verificar se email já existe
        conn = get_db_connection()
        existing_user = conn.execute(
            'SELECT id_usuario FROM usuarios WHERE email = ?', 
            (data['email'],)
        ).fetchone()
        
        if existing_user:
            conn.close()
            return jsonify({"error": "Email já cadastrado"}), 400
        
        # Hash da senha
        hashed_password = bcrypt.hashpw(data['senha'].encode('utf-8'), bcrypt.gensalt())
        
        # Inserir usuário
        cursor = conn.execute('''
            INSERT INTO usuarios (nome, email, senha_hash, telefone) 
            VALUES (?, ?, ?, ?)
        ''', (data['nome'], data['email'], hashed_password, data['telefone']))
        
        user_id = cursor.lastrowid
        conn.commit()
        conn.close()
        
        return jsonify({
            "message": "Usuário criado com sucesso",
            "user_id": user_id
        }), 201
        
    except Exception as e:
        return jsonify({"error": str(e)}), 500

@app.route('/api/auth/login', methods=['POST'])
def login():
    try:
        data = request.json
        
        if not data or 'email' not in data or 'senha' not in data:
            return jsonify({"error": "Email e senha são obrigatórios"}), 400
        
        conn = get_db_connection()
        user = conn.execute(
            'SELECT * FROM usuarios WHERE email = ? AND ativo = 1', 
            (data['email'],)
        ).fetchone()
        conn.close()
        
        if user and bcrypt.checkpw(data['senha'].encode('utf-8'), user['senha_hash']):
            # CONFIGURAÇÃO CRÍTICA DA SESSÃO
            session.permanent = True
            session['user_id'] = user['id_usuario']
            session['user_email'] = user['email']
            
            user_dict = dict(user)
            user_dict.pop('senha_hash', None)
            
            print(f"✅ Login bem-sucedido para: {user['email']}, Sessão ID: {session.get('user_id')}")
            
            return jsonify({
                "message": "Login realizado com sucesso",
                "user": user_dict
            })
        
        return jsonify({"error": "Credenciais inválidas"}), 401
        
    except Exception as e:
        print(f"❌ Erro no login: {e}")
        return jsonify({"error": str(e)}), 500

@app.route('/api/auth/logout', methods=['POST'])
def logout():
    try:
        user_email = session.get('user_email', 'Desconhecido')
        session.clear()
        print(f"✅ Logout realizado para: {user_email}")
        return jsonify({"message": "Logout realizado com sucesso"})
    except Exception as e:
        print(f"❌ Erro no logout: {e}")
        return jsonify({"error": str(e)}), 500

@app.route('/api/auth/me', methods=['GET'])
def get_current_user():
    try:
        user_id = session.get('user_id')
        print(f"🔍 Verificando sessão - user_id: {user_id}")
        
        if not user_id:
            return jsonify({"error": "Não autenticado"}), 401
        
        conn = get_db_connection()
        user = conn.execute(
            'SELECT id_usuario, nome, email, telefone, data_cadastro FROM usuarios WHERE id_usuario = ?', 
            (user_id,)
        ).fetchone()
        conn.close()
        
        if user:
            print(f"✅ Usuário encontrado: {user['email']}")
            return jsonify(dict(user))
        else:
            print("❌ Usuário não encontrado no banco")
            return jsonify({"error": "Usuário não encontrado"}), 404
            
    except Exception as e:
        print(f"❌ Erro em /api/auth/me: {e}")
        return jsonify({"error": str(e)}), 500

# ==================== ROTAS DE PRODUTOS ====================

@app.route('/api/produtos', methods=['GET'])
def get_produtos():
    try:
        conn = get_db_connection()
        produtos = conn.execute('''
            SELECT * FROM cafes 
            WHERE ativo = 1 
            ORDER BY nome
        ''').fetchall()
        conn.close()
        
        return jsonify([dict(produto) for produto in produtos])
        
    except Exception as e:
        return jsonify({"error": str(e)}), 500

@app.route('/api/produtos/<int:id>', methods=['GET'])
def get_produto(id):
    try:
        conn = get_db_connection()
        produto = conn.execute(
            'SELECT * FROM cafes WHERE id_cafe = ? AND ativo = 1', 
            (id,)
        ).fetchone()
        conn.close()
        
        if produto:
            return jsonify(dict(produto))
        else:
            return jsonify({"error": "Produto não encontrado"}), 404
            
    except Exception as e:
        return jsonify({"error": str(e)}), 500

@app.route('/api/produtos/tipo/<string:tipo>', methods=['GET'])
def get_produtos_por_tipo(tipo):
    try:
        if tipo not in ['moído', 'grão', 'cápsula']:
            return jsonify({"error": "Tipo inválido"}), 400
            
        conn = get_db_connection()
        produtos = conn.execute(
            'SELECT * FROM cafes WHERE tipo = ? AND ativo = 1 ORDER BY nome', 
            (tipo,)
        ).fetchall()
        conn.close()
        
        return jsonify([dict(produto) for produto in produtos])
        
    except Exception as e:
        return jsonify({"error": str(e)}), 500

# ==================== ROTAS DE PEDIDOS ====================

@app.route('/api/pedidos', methods=['POST'])
def criar_pedido():
    try:
        data = request.json
        user_id = session.get('user_id')
        
        if not user_id:
            return jsonify({"error": "Autenticação necessária"}), 401
        
        required_fields = ['id_endereco', 'itens']
        for field in required_fields:
            if field not in data:
                return jsonify({"error": f"Campo '{field}' é obrigatório"}), 400
        
        if not data['itens']:
            return jsonify({"error": "Carrinho vazio"}), 400
        
        conn = get_db_connection()
        
        # Calcular valor total
        valor_total = 0
        for item in data['itens']:
            cafe = conn.execute(
                'SELECT preco, estoque FROM cafes WHERE id_cafe = ?', 
                (item['id_cafe'],)
            ).fetchone()
            
            if not cafe:
                conn.close()
                return jsonify({"error": f"Produto {item['id_cafe']} não encontrado"}), 404
            
            if cafe['estoque'] < item['quantidade']:
                conn.close()
                return jsonify({"error": f"Estoque insuficiente para {item['nome']}"}), 400
            
            valor_total += cafe['preco'] * item['quantidade']
        
        # Criar pedido
        cursor = conn.execute('''
            INSERT INTO pedidos (id_usuario, id_endereco, valor_total, status) 
            VALUES (?, ?, ?, 'pendente')
        ''', (user_id, data['id_endereco'], valor_total))
        
        pedido_id = cursor.lastrowid
        
        # Adicionar itens e atualizar estoque
        for item in data['itens']:
            cafe = conn.execute(
                'SELECT preco FROM cafes WHERE id_cafe = ?', 
                (item['id_cafe'],)
            ).fetchone()
            
            conn.execute('''
                INSERT INTO itens_pedido (id_pedido, id_cafe, quantidade, preco_unitario)
                VALUES (?, ?, ?, ?)
            ''', (pedido_id, item['id_cafe'], item['quantidade'], cafe['preco']))
            
            # Atualizar estoque
            conn.execute(
                'UPDATE cafes SET estoque = estoque - ? WHERE id_cafe = ?',
                (item['quantidade'], item['id_cafe'])
            )
        
        # Criar pagamento PIX
        conn.execute('''
            INSERT INTO pagamentos (id_pedido, metodo, status, codigo_pix)
            VALUES (?, 'pix', 'pendente', ?)
        ''', (pedido_id, f'PIX_{pedido_id}_{int(datetime.now().timestamp())}'))
        
        conn.commit()
        conn.close()
        
        return jsonify({
            "pedido_id": pedido_id, 
            "message": "Pedido criado com sucesso",
            "valor_total": valor_total
        }), 201
        
    except Exception as e:
        return jsonify({"error": str(e)}), 500

@app.route('/api/pedidos/usuario', methods=['GET'])
def get_pedidos_usuario():
    try:
        user_id = session.get('user_id')
        if not user_id:
            return jsonify({"error": "Autenticação necessária"}), 401
        
        conn = get_db_connection()
        pedidos = conn.execute('''
            SELECT p.*, e.rua, e.cidade, e.estado 
            FROM pedidos p
            JOIN enderecos e ON p.id_endereco = e.id_endereco
            WHERE p.id_usuario = ?
            ORDER BY p.data_pedido DESC
        ''', (user_id,)).fetchall()
        conn.close()
        
        return jsonify([dict(pedido) for pedido in pedidos])
        
    except Exception as e:
        return jsonify({"error": str(e)}), 500

# ==================== ROTAS DE ENDEREÇOS ====================

@app.route('/api/enderecos', methods=['POST'])
def criar_endereco():
    try:
        data = request.json
        user_id = session.get('user_id')
        
        if not user_id:
            return jsonify({"error": "Autenticação necessária"}), 401
        
        required_fields = ['cep', 'rua', 'bairro', 'cidade', 'estado']
        for field in required_fields:
            if field not in data or not data[field]:
                return jsonify({"error": f"Campo '{field}' é obrigatório"}), 400
        
        conn = get_db_connection()
        
        # Se for o primeiro endereço, definir como principal
        enderecos_existentes = conn.execute(
            'SELECT COUNT(*) as count FROM enderecos WHERE id_usuario = ?', 
            (user_id,)
        ).fetchone()
        
        principal = enderecos_existentes['count'] == 0
        
        cursor = conn.execute('''
            INSERT INTO enderecos (id_usuario, cep, rua, numero, bairro, cidade, estado, principal)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?)
        ''', (user_id, data['cep'], data['rua'], data.get('numero'), 
              data['bairro'], data['cidade'], data['estado'], principal))
        
        endereco_id = cursor.lastrowid
        conn.commit()
        conn.close()
        
        return jsonify({
            "message": "Endereço criado com sucesso",
            "endereco_id": endereco_id
        }), 201
        
    except Exception as e:
        return jsonify({"error": str(e)}), 500

@app.route('/api/enderecos/usuario', methods=['GET'])
def get_enderecos_usuario():
    try:
        user_id = session.get('user_id')
        if not user_id:
            return jsonify({"error": "Autenticação necessária"}), 401
        
        conn = get_db_connection()
        enderecos = conn.execute(
            'SELECT * FROM enderecos WHERE id_usuario = ? ORDER BY principal DESC', 
            (user_id,)
        ).fetchall()
        conn.close()
        
        return jsonify([dict(endereco) for endereco in enderecos])
        
    except Exception as e:
        return jsonify({"error": str(e)}), 500

# ==================== NOVAS ROTAS PARA USUÁRIO ====================

@app.route('/api/pedidos/<int:id>/itens', methods=['GET'])
def get_itens_pedido(id):
    try:
        user_id = session.get('user_id')
        if not user_id:
            return jsonify({"error": "Autenticação necessária"}), 401
        
        # Verificar se o pedido pertence ao usuário
        conn = get_db_connection()
        pedido = conn.execute(
            'SELECT id_pedido FROM pedidos WHERE id_pedido = ? AND id_usuario = ?',
            (id, user_id)
        ).fetchone()
        
        if not pedido:
            conn.close()
            return jsonify({"error": "Pedido não encontrado"}), 404
        
        # Buscar itens do pedido
        itens = conn.execute('''
            SELECT ip.*, c.nome, c.imagem_url 
            FROM itens_pedido ip
            JOIN cafes c ON ip.id_cafe = c.id_cafe
            WHERE ip.id_pedido = ?
        ''', (id,)).fetchall()
        
        conn.close()
        return jsonify([dict(item) for item in itens])
        
    except Exception as e:
        return jsonify({"error": str(e)}), 500

@app.route('/api/usuarios', methods=['PUT'])
def atualizar_usuario():
    try:
        user_id = session.get('user_id')
        if not user_id:
            return jsonify({"error": "Autenticação necessária"}), 401
        
        data = request.json
        conn = get_db_connection()
        
        conn.execute('''
            UPDATE usuarios 
            SET nome = ?, telefone = ?
            WHERE id_usuario = ?
        ''', (data['nome'], data.get('telefone'), user_id))
        
        conn.commit()
        
        # Buscar usuário atualizado
        usuario = conn.execute(
            'SELECT id_usuario, nome, email, telefone, data_cadastro FROM usuarios WHERE id_usuario = ?',
            (user_id,)
        ).fetchone()
        
        conn.close()
        
        return jsonify({
            "message": "Dados atualizados com sucesso",
            "user": dict(usuario)
        })
        
    except Exception as e:
        return jsonify({"error": str(e)}), 500

# ==================== ROTA HEALTH CHECK ====================

@app.route('/api/health', methods=['GET'])
def health_check():
    return jsonify({
        "status": "online",
        "message": "API Café Gourmet funcionando perfeitamente!",
        "timestamp": datetime.now().isoformat()
    })

if __name__ == '__main__':
    init_db()
    print("🚀 Servidor Café Gourmet iniciando...")
    print("📧 API disponível em: http://localhost:5000")
    print("🔍 Health Check: http://localhost:5000/api/health")
    app.run(debug=True, port=5000)
    # ==================== ROTA DE BUSCA ====================

@app.route('/api/produtos/busca/<string:termo>', methods=['GET'])
def buscar_produtos(termo):
    try:
        if not termo or len(termo.strip()) < 2:
            return jsonify({"error": "Termo de busca deve ter pelo menos 2 caracteres"}), 400
        
        conn = get_db_connection()
        
        # Buscar produtos que contenham o termo no nome ou descrição
        produtos = conn.execute('''
            SELECT * FROM cafes 
            WHERE ativo = 1 
            AND (nome LIKE ? OR descricao LIKE ?)
            ORDER BY 
                CASE 
                    WHEN nome LIKE ? THEN 1  -- Prioridade para matches no nome
                    ELSE 2 
                END,
                nome
        ''', (f'%{termo}%', f'%{termo}%', f'%{termo}%')).fetchall()
        
        conn.close()
        
        return jsonify([dict(produto) for produto in produtos])
        
    except Exception as e:
        return jsonify({"error": str(e)}), 500