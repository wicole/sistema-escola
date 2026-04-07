const nomeUsuario = localStorage.getItem('nomeUsuario');
const projetoId = localStorage.getItem('projetoAtualId');
const projetoNome = localStorage.getItem('projetoAtualNome');

document.getElementById('nome-exibicao').innerText = nomeUsuario || "Usuário";
if (projetoNome) {
    document.getElementById('titulo-projeto-atual').innerText = "Projeto: " + projetoNome;
}

const API_URL = 'http://localhost:3000/tarefas';
let usuarioId = localStorage.getItem('usuarioLogado');

if (!usuarioId || usuarioId === "undefined" || !projetoId) {
    window.location.href = 'dashboard.html'; 
}

async function excluirTarefa(id) {
    if (!confirm("Tem certeza que deseja excluir esta tarefa?")) return;
    await fetch(`${API_URL}/${id}`, { method: 'DELETE' });
    carregarTarefas();
}

async function carregarTarefas() {
    try {
        const resposta = await fetch(`${API_URL}?projetoId=${projetoId}`);
        const tarefas = await resposta.json();
        
        const colunas = {
            'A fazer': document.getElementById('coluna-pendente'),
            'Em andamento': document.getElementById('coluna-fazendo'),
            'Concluído': document.getElementById('coluna-feito')
        };
        
        Object.values(colunas).forEach(c => { if(c) c.innerHTML = ''; });

        const hoje = new Date().toISOString().split('T')[0];

        tarefas.forEach(tarefa => {
            let corPrazo = (tarefa.prazo && tarefa.prazo < hoje && tarefa.status !== 'Concluído') ? 'red' : '#666';
            
            const card = document.createElement('div');
            card.className = 'card';
            card.innerHTML = `
                <strong>${tarefa.titulo}</strong>
                <p style="font-size: 0.85em; color: ${corPrazo}; margin: 5px 0;">
                    📅 Prazo: ${tarefa.prazo ? tarefa.prazo : 'Sem data'}
                </p>
                <div class="acoes">
                    <button onclick="moverTarefa(${tarefa.id}, '${tarefa.status}')">➔</button>
                    <button onclick="excluirTarefa(${tarefa.id})" style="background: #ff4d4d; margin-left: 5px;">X</button>
                </div>
            `;
            const destino = colunas[tarefa.status];
            if (destino) destino.appendChild(card);
        });
    } catch (erro) {
        console.error("Erro ao carregar tarefas:", erro);
    }
}

async function salvarTarefa() {
    const input = document.getElementById('inputTarefa');
    const inputPrazo = document.getElementById('inputPrazo');
    const titulo = input.value;
    const prazo = inputPrazo.value;
    
    if (!titulo) return alert("Digite o nome da tarefa!");

    const resposta = await fetch(API_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
            titulo: titulo, 
            status: 'A fazer',
            usuarioId: usuarioId,
            projetoId: projetoId,
            prazo: prazo
        })
    });

    if (resposta.ok) {
        input.value = '';
        inputPrazo.value = '';
        carregarTarefas();
    } else {
        alert("Erro ao salvar tarefa.");
    }
}

async function moverTarefa(id, statusAtual) {
    let novoStatus = '';
    if (statusAtual === 'A fazer') novoStatus = 'Em andamento';
    else if (statusAtual === 'Em andamento') novoStatus = 'Concluído';
    else return;

    await fetch(`${API_URL}/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: novoStatus })
    });
    carregarTarefas();
}

function sair() {
    localStorage.clear();
    window.location.href = 'login.html';
}

function voltarAoDashboard() {
    localStorage.removeItem('projetoAtualId');
    localStorage.removeItem('projetoAtualNome');
    window.location.href = 'dashboard.html';
}

carregarTarefas();