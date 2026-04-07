const express = require('express');
const sqlite3 = require('sqlite3');
const { open } = require('sqlite');
const cors = require('cors');

const app = express();
app.use(cors());
app.use(express.json());

let db;

(async () => {
    db = await open({
        filename: './database.sqlite',
        driver: sqlite3.Database
    });

    await db.exec(`
        CREATE TABLE IF NOT EXISTS usuarios (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            username TEXT UNIQUE,
            senha TEXT
        );

        CREATE TABLE IF NOT EXISTS projetos (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            nome TEXT,
            usuario_id INTEGER,
            FOREIGN KEY (usuario_id) REFERENCES usuarios(id)
        );

        CREATE TABLE IF NOT EXISTS tarefas (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            titulo TEXT,
            status TEXT DEFAULT 'A fazer',
            prazo TEXT, 
            usuario_id INTEGER,
            projeto_id INTEGER,
            FOREIGN KEY (usuario_id) REFERENCES usuarios(id),
            FOREIGN KEY (projeto_id) REFERENCES projetos(id) ON DELETE CASCADE
        );
    `);
    console.log("--- BANCO DE DADOS PRONTO E CONECTADO ---");
})();

app.post('/registrar', async (req, res) => {
    const { username, senha } = req.body;
    try {
        await db.run('INSERT INTO usuarios (username, senha) VALUES (?, ?)', [username, senha]);
        res.json({ mensagem: "Usuário criado!" });
    } catch (e) { res.status(400).json({ erro: "Usuário já existe!" }); }
});

app.post('/login', async (req, res) => {
    const { username, senha } = req.body;
    const usuario = await db.get('SELECT * FROM usuarios WHERE username = ? AND senha = ?', [username, senha]);
    if (usuario) res.json({ usuarioId: usuario.id });
    else res.status(401).json({ erro: "Login incorreto!" });
});

app.post('/projetos', async (req, res) => {
    const { nome, usuarioId } = req.body;
    await db.run('INSERT INTO projetos (nome, usuario_id) VALUES (?, ?)', [nome, usuarioId]);
    res.json({ mensagem: "Projeto criado!" });
});

app.get('/projetos', async (req, res) => {
    const { usuarioId } = req.query;
    const projetos = await db.all('SELECT * FROM projetos WHERE usuario_id = ?', [usuarioId]);
    res.json(projetos);
});

app.get('/tarefas', async (req, res) => {
    const { projetoId } = req.query;
    const tarefas = await db.all('SELECT * FROM tarefas WHERE projeto_id = ?', [projetoId]);
    res.json(tarefas);
});

app.post('/tarefas', async (req, res) => {
    const { titulo, status, usuarioId, projetoId, prazo } = req.body;
    try {
        await db.run(
            'INSERT INTO tarefas (titulo, status, usuario_id, projeto_id, prazo) VALUES (?, ?, ?, ?, ?)', 
            [titulo, status || 'A fazer', usuarioId, projetoId, prazo]
        );
        res.json({ mensagem: "Tarefa salva!" });
    } catch (erro) {
        res.status(500).json({ erro: "Erro ao salvar" });
    }
});

app.put('/tarefas/:id', async (req, res) => {
    const { id } = req.params;
    const { status } = req.body;
    await db.run('UPDATE tarefas SET status = ? WHERE id = ?', [status, id]);
    res.json({ mensagem: "Atualizado!" });
});

app.delete('/tarefas/:id', async (req, res) => {
    const { id } = req.params;
    await db.run('DELETE FROM tarefas WHERE id = ?', [id]);
    res.json({ mensagem: "Excluído!" });
});

app.listen(3000, () => { console.log("Servidor em http://localhost:3000"); });