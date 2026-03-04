const sqlite3 = require('sqlite3');
const { open } = require('sqlite');

// Função para iniciar o Banco de Dados
async function iniciarBanco() {
    const db = await open({
        filename: './banco.db',
        driver: sqlite3.Database
    });

    // Criando a tabela com as novas colunas para o cadastro do remédio
    await db.exec(`
        CREATE TABLE IF NOT EXISTS usuarios (
            id_telefone TEXT PRIMARY KEY,
            estado TEXT,
            opcao_temporaria TEXT,
            nome_remedio TEXT,
            horario_remedio TEXT
        )
    `);

    console.log('📦 Base de Dados (Versão 2.0) carregada e pronta!');
    return db;
}

module.exports = { iniciarBanco };