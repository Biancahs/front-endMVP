const API_BASE_URL = 'http://localhost:5000';

const formGasto = document.getElementById('form-gasto');
const tabelaGastosBody = document.getElementById('tabela-gastos-body');
const totalGeralElem = document.getElementById('total-geral');
const totalEssencialElem = document.getElementById('total-essencial');
const totalNaoEssencialElem = document.getElementById('total-nao-essencial');
const contadorGastosElem = document.getElementById('contador-gastos');

let modalDetalhesBS = null;

function formatarMoedaBR(valor) {
    const num = Number(valor) || 0;
    return num.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

function formatarDataHora(dataHora) {
    if (!dataHora) return 'N/A';

    const data = new Date(dataHora.replace(' ', 'T') + 'Z');

    return data.toLocaleString('pt-BR', {
        timeZone: 'America/Sao_Paulo',
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit'
    });
}

function converterParaNumero(val) {
    if (typeof val === 'number') return val;
    if (!val) return NaN;
    let str = String(val).trim();
    if (str.includes(',')) {
        str = str.replace(/\./g, '').replace(',', '.');
    }
    return parseFloat(str);
}

document.addEventListener('DOMContentLoaded', () => {
    document.getElementById('data').valueAsDate = new Date();
    modalDetalhesBS = new bootstrap.Modal(document.getElementById('modalDetalhes'));
    carregarGastos();
    formGasto.addEventListener('submit', cadastrarGasto);
});

async function carregarGastos() {
    try {
        const response = await fetch(`${API_BASE_URL}/gastos`);
        if (!response.ok) throw new Error('Erro na API');

        const data = await response.json();
        totalGeralElem.textContent = formatarMoedaBR(data.total_geral);
        totalEssencialElem.textContent = formatarMoedaBR(data.total_essencial);
        totalNaoEssencialElem.textContent = formatarMoedaBR(data.total_nao_essencial);
        contadorGastosElem.textContent = `${data.quantidade} item(ns)`;

        renderizarTabela(data.gastos);
    } catch (error) {
        console.error('Erro ao buscar gastos:', error);
        tabelaGastosBody.innerHTML = `
            <tr>
                <td colspan="5" class="text-center text-danger py-4 fw-bold">
                    ⚠️ Erro ao carregar dados da API. Inicie o Flask em <code>http://localhost:5000</code>.
                </td>
            </tr>
        `;
    }
}

function renderizarTabela(gastos) {
    if (!gastos || gastos.length === 0) {
        tabelaGastosBody.innerHTML = `
            <tr>
                <td colspan="5" class="text-center text-muted py-4">
                    Nenhum gasto cadastrado ainda.
                </td>
            </tr>
        `;
        return;
    }

    tabelaGastosBody.innerHTML = '';

    gastos.forEach(gasto => {
        const partesData = gasto.data.split('-');
        const dataFormatada = partesData.length === 3 ? `${partesData[2]}/${partesData[1]}/${partesData[0]}` : gasto.data;
        const badgeClass = gasto.essencial === 'Sim' ? 'badge-essencial' : 'badge-nao-essencial';

        const tr = document.createElement('tr');
        tr.innerHTML = `
            <td class="fw-semibold">${dataFormatada}</td>
            <td class="fw-bold text-dark">${gasto.descricao}</td>
            <td class="fw-bold text-primary">${formatarMoedaBR(gasto.valor)}</td>
            <td><span class="${badgeClass}">${gasto.essencial}</span></td>
            <td class="text-center">
                <button class="btn btn-outline-info btn-sm me-1" onclick="verDetalhes(${gasto.id})">👁️ Ver</button>
                <button class="btn btn-outline-danger btn-sm" onclick="deletarGasto(${gasto.id})">🗑️ Excluir</button>
            </td>
        `;
        tabelaGastosBody.appendChild(tr);
    });
}

async function cadastrarGasto(event) {
    event.preventDefault();

    const descricao = document.getElementById('descricao').value.trim();
    const valorRaw = document.getElementById('valor').value;
    const valor = converterParaNumero(valorRaw);
    const essencial = document.getElementById('essencial').value;
    const dataGasto = document.getElementById('data').value;

    if (!descricao || isNaN(valor) || valor <= 0 || !dataGasto) {
        alert('Por favor, preencha todos os campos corretamente com um valor válido!');
        return;
    }

    const novoGasto = { descricao, valor, essencial, data: dataGasto };

    try {
        const response = await fetch(`${API_BASE_URL}/gasto`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(novoGasto)
        });

        if (response.status === 201) {
            formGasto.reset();
            document.getElementById('data').valueAsDate = new Date();
            carregarGastos();
        } else {
            const erroData = await response.json();
            alert(`Erro ao cadastrar: ${erroData.erro || 'Verifique os dados.'}`);
        }
    } catch (error) {
        console.error('Erro ao cadastrar gasto:', error);
        alert('Erro de conexão com o servidor da API.');
    }
}

async function verDetalhes(id) {
    try {
        const response = await fetch(`${API_BASE_URL}/gasto/${id}`);
        if (!response.ok) {
            alert('Gasto não encontrado!');
            return;
        }

        const data = await response.json();
        const gasto = data.gasto;

        document.getElementById('modal-id').textContent = gasto.id;
        document.getElementById('modal-descricao').textContent = gasto.descricao;
        document.getElementById('modal-valor').textContent = formatarMoedaBR(gasto.valor);
        document.getElementById('modal-categoria').textContent = gasto.essencial;
        
        const partesData = gasto.data.split('-');
        document.getElementById('modal-data').textContent = partesData.length === 3 ? `${partesData[2]}/${partesData[1]}/${partesData[0]}` : gasto.data;
        document.getElementById('modal-criacao').textContent = formatarDataHora(gasto.data_criacao);
        
        modalDetalhesBS.show();
    } catch (error) {
        console.error('Erro ao buscar detalhes:', error);
    }
}

async function deletarGasto(id) {
    if (!confirm(`Tem certeza que deseja excluir o gasto ID #${id}?`)) return;

    try {
        const response = await fetch(`${API_BASE_URL}/gasto/${id}`, { method: 'DELETE' });
        if (response.ok) {
            carregarGastos();
        } else {
            alert('Erro ao deletar o gasto.');
        }
    } catch (error) {
        console.error('Erro ao deletar:', error);
    }
}
