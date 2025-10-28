import sqlite3
import os

def get_db_connection():
    """Cria e retorna conexão com o banco SQLite"""
    conn = sqlite3.connect('cafe.db')
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA foreign_keys = ON")  # Ativar chaves estrangeiras
    return conn

def init_db():
    """Inicializa o banco de dados com o schema"""
    conn = get_db_connection()
    
    # Verificar se as tabelas já existem
    tables_exist = conn.execute("""
        SELECT name FROM sqlite_master 
        WHERE type='table' AND name='usuarios'
    """).fetchone()
    
    if not tables_exist:
        # Ler e executar schema.sql
        with open('schema.sql', 'r', encoding='utf-8') as f:
            schema = f.read()
        
        conn.executescript(schema)
        conn.commit()
        print("✅ Banco de dados inicializado com sucesso!")
        
        # Verificar dados inseridos
        cafes_count = conn.execute("SELECT COUNT(*) as count FROM cafes").fetchone()['count']
        print(f"📦 {cafes_count} produtos cadastrados")
    else:
        print("✅ Banco de dados já existe")
    
    conn.close()

if __name__ == '__main__':
    init_db()