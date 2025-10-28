-- Tabela principal de usuários
CREATE TABLE IF NOT EXISTS usuarios (
    id_usuario INTEGER PRIMARY KEY AUTOINCREMENT,
    nome TEXT NOT NULL,
    email TEXT UNIQUE NOT NULL,
    senha_hash TEXT NOT NULL,
    telefone TEXT,
    data_cadastro DATETIME DEFAULT CURRENT_TIMESTAMP,
    ativo BOOLEAN DEFAULT 1
);

-- Endereços dos usuários
CREATE TABLE IF NOT EXISTS enderecos (
    id_endereco INTEGER PRIMARY KEY AUTOINCREMENT,
    id_usuario INTEGER NOT NULL,
    cep TEXT NOT NULL,
    rua TEXT NOT NULL,
    numero TEXT,
    bairro TEXT NOT NULL,
    cidade TEXT NOT NULL,
    estado TEXT NOT NULL,
    principal BOOLEAN DEFAULT 0,
    FOREIGN KEY (id_usuario) REFERENCES usuarios(id_usuario) ON DELETE CASCADE
);

-- Catálogo de produtos
CREATE TABLE IF NOT EXISTS cafes (
    id_cafe INTEGER PRIMARY KEY AUTOINCREMENT,
    nome TEXT NOT NULL,
    descricao TEXT,
    tipo TEXT CHECK(tipo IN ('moído', 'grão', 'cápsula')) NOT NULL,
    preco REAL NOT NULL CHECK(preco > 0),
    imagem_url TEXT,
    estoque INTEGER DEFAULT 0,
    ativo BOOLEAN DEFAULT 1
);

-- Pedidos
CREATE TABLE IF NOT EXISTS pedidos (
    id_pedido INTEGER PRIMARY KEY AUTOINCREMENT,
    id_usuario INTEGER NOT NULL,
    id_endereco INTEGER NOT NULL,
    data_pedido DATETIME DEFAULT CURRENT_TIMESTAMP,
    status TEXT CHECK(status IN ('pendente', 'pago', 'preparando', 'enviado', 'entregue', 'cancelado')) DEFAULT 'pendente',
    valor_total REAL NOT NULL CHECK(valor_total >= 0),
    FOREIGN KEY (id_usuario) REFERENCES usuarios(id_usuario),
    FOREIGN KEY (id_endereco) REFERENCES enderecos(id_endereco)
);

-- Itens do pedido
CREATE TABLE IF NOT EXISTS itens_pedido (
    id_item INTEGER PRIMARY KEY AUTOINCREMENT,
    id_pedido INTEGER NOT NULL,
    id_cafe INTEGER NOT NULL,
    quantidade INTEGER NOT NULL CHECK(quantidade > 0),
    preco_unitario REAL NOT NULL CHECK(preco_unitario >= 0),
    FOREIGN KEY (id_pedido) REFERENCES pedidos(id_pedido) ON DELETE CASCADE,
    FOREIGN KEY (id_cafe) REFERENCES cafes(id_cafe)
);

-- Pagamentos
CREATE TABLE IF NOT EXISTS pagamentos (
    id_pagamento INTEGER PRIMARY KEY AUTOINCREMENT,
    id_pedido INTEGER NOT NULL,
    metodo TEXT CHECK(metodo IN ('pix', 'cartao')) DEFAULT 'pix',
    status TEXT CHECK(status IN ('pendente', 'aprovado', 'recusado', 'estornado')) DEFAULT 'pendente',
    data_pagamento DATETIME,
    codigo_pix TEXT,
    FOREIGN KEY (id_pedido) REFERENCES pedidos(id_pedido)
);

-- Inserção de cafés exemplo
INSERT OR IGNORE INTO cafes (nome, descricao, tipo, preco, imagem_url, estoque) VALUES
('Café Arábica Premium', 'Grãos selecionados da região do Cerrado Mineiro', 'grão', 29.90, '/images/arabica.jpg', 50),
('Expresso Italiano', 'Blend intenso para máquinas de espresso', 'moído', 24.90, '/images/expresso.jpg', 30),
('Cápsulas Dolce Gusto', 'Compatível com sistema Dolce Gusto - intensidade 8', 'cápsula', 35.90, '/images/capsula.jpg', 100),
('Café Santos Mogiana', 'Tradicional café do interior paulista', 'grão', 19.90, '/images/mogiana.jpg', 75),
('Café Extra Forte', 'Para quem gosta de sabor intenso', 'moído', 22.90, '/images/extra-forte.jpg', 40);
