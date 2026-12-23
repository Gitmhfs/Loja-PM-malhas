// ============================================================
// CONFIGURAÇÃO DA LOJA (EDITE OS PREÇOS, WHATSAPP E PLANILHA)
// ============================================================
const WHATSAPP_NUMERO = "5581989793577";

// Cole aqui o link CSV publicado da aba "Catalogo" do Google Sheets:
// (Arquivo -> Compartilhar -> Publicar na Web -> aba "Catalogo" -> CSV)
const SHEET_CSV_URL = "";

// Fallback local caso a planilha ainda não esteja configurada ou falhe:
// precoKg: valor do quilo fracionado
// precoPeca: valor do quilo na peça fechada
const MALHAS = [
    { id: "summer", nome: "Summerplex liso", imagem: "summer.png", rendimento: "3,3 metros", gramatura: "180", largura: "165cm", precoKg: 31, precoPeca: 29.90 },
    { id: "suplex", nome: "Suplex", imagem: "suplex.png", rendimento: "X metros", gramatura: "X", largura: "Xcm", precoKg: 0, precoPeca: 0 },
    { id: "suplex-estampado", nome: "Suplex Estampado", imagem: "suplex-estampado.png", rendimento: "X metros", gramatura: "X", largura: "Xcm", precoKg: 0, precoPeca: 0 },
    { id: "suplex-digital", nome: "Suplex Digital", imagem: "suplex-digital.png", rendimento: "X metros", gramatura: "X", largura: "Xcm", precoKg: 0, precoPeca: 0 },
    { id: "suede", nome: "Suede", imagem: "suede.png", rendimento: "X metros", gramatura: "X", largura: "Xcm", precoKg: 0, precoPeca: 0 },
    { id: "suede-estampado", nome: "Suede Estampado", imagem: "suede-estampado.png", rendimento: "X metros", gramatura: "X", largura: "Xcm", precoKg: 0, precoPeca: 0 },
    { id: "suede-digital", nome: "Suede Digital", imagem: "suede-digital.png", rendimento: "X metros", gramatura: "X", largura: "Xcm", precoKg: 0, precoPeca: 0 },
    { id: "moletom", nome: "Moletom", imagem: "moletom.png", rendimento: "X metros", gramatura: "X", largura: "Xcm", precoKg: 0, precoPeca: 0 },
    { id: "vogue", nome: "Malha Vogue", imagem: "vogue.png", rendimento: "X metros", gramatura: "X", largura: "Xcm", precoKg: 0, precoPeca: 0 },
    { id: "vogue-estampado", nome: "Vogue Estampado", imagem: "vogue-estampado.png", rendimento: "X metros", gramatura: "X", largura: "Xcm", precoKg: 0, precoPeca: 0 },
    { id: "vogue-digital", nome: "Vogue Digital", imagem: "vogue-digital.png", rendimento: "X metros", gramatura: "X", largura: "Xcm", precoKg: 0, precoPeca: 0 },
    { id: "algodao", nome: "Algodão", imagem: "algodao.png", rendimento: "X metros", gramatura: "X", largura: "Xcm", precoKg: 0, precoPeca: 0 },
    { id: "cacharrel", nome: "Cacharrel", imagem: "cacharrel.png", rendimento: "X metros", gramatura: "X", largura: "Xcm", precoKg: 0, precoPeca: 0 },
    { id: "cirre", nome: "Cirrê", imagem: "cirre.png", rendimento: "X metros", gramatura: "X", largura: "Xcm", precoKg: 0, precoPeca: 0 },
    { id: "malha-pp", nome: "Malha PP", imagem: "malha-pp.png", rendimento: "X metros", gramatura: "X", largura: "Xcm", precoKg: 0, precoPeca: 0 }
];

const unidadeSelecionada = {};
const coresSelecionadas = {};
MALHAS.forEach(m => {
    unidadeSelecionada[m.id] = "kg";
    coresSelecionadas[m.id] = "";
});

let carrinho = [];

function formatarMoeda(valor) {
    return valor.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}

function obterPreco(malha, unidade) {
    return unidade === "kg" ? malha.precoKg : malha.precoPeca;
}

function parsearPreco(valor) {
    if (valor === undefined || valor === null) return 0;
    const limpo = String(valor)
        .replace(/R\$/gi, "")
        .replace(/\s+/g, "")
        .replace(/\.(?=\d{3}(?:,|$))/g, "")
        .replace(",", ".");
    const num = parseFloat(limpo);
    return Number.isFinite(num) ? num : 0;
}

function parsearLinhaCSV(linha) {
    const campos = [];
    let atual = "";
    let entreAspas = false;

    for (let i = 0; i < linha.length; i++) {
        const ch = linha[i];
        if (ch === '"') {
            if (entreAspas && linha[i + 1] === '"') {
                atual += '"';
                i++;
            } else {
                entreAspas = !entreAspas;
            }
        } else if (ch === "," && !entreAspas) {
            campos.push(atual.trim());
            atual = "";
        } else {
            atual += ch;
        }
    }
    campos.push(atual.trim());
    return campos;
}

async function carregarPlanilha() {
    if (!SHEET_CSV_URL) return;

    try {
        const resp = await fetch(SHEET_CSV_URL, { cache: "no-store" });
        if (!resp.ok) throw new Error("Falha ao buscar CSV");

        const texto = await resp.text();
        const linhas = texto
            .split(/\r?\n/)
            .map(l => l.trim())
            .filter(Boolean);

        if (linhas.length < 2) return;

        const cabecalhos = parsearLinhaCSV(linhas[0]).map(h => h.toLowerCase());
        const idx = nome => cabecalhos.indexOf(nome.toLowerCase());

        const iId = idx("id");
        const iNome = idx("nome");
        const iImagem = idx("imagem");
        const iRend = idx("rendimento");
        const iGram = idx("gramatura");
        const iLarg = idx("largura");
        const iPrecoKg = idx("precokg");
        const iPrecoPeca = idx("precopeca");
        const iAtivo = idx("ativo");

        const itens = linhas.slice(1).map(linha => {
            const c = parsearLinhaCSV(linha);
            const ativoTexto = (iAtivo >= 0 ? c[iAtivo] : "SIM").toUpperCase();
            if (ativoTexto === "NÃO" || ativoTexto === "NAO" || ativoTexto === "FALSE" || ativoTexto === "0") {
                return null;
            }

            const nome = iNome >= 0 ? c[iNome] : "";
            if (!nome) return null;

            const id = (iId >= 0 && c[iId]) ? c[iId] : nome.toLowerCase().replace(/\s+/g, "-");
            const fallback = MALHAS.find(m => m.id === id) || {};

            return {
                id,
                nome,
                imagem: (iImagem >= 0 && c[iImagem]) ? c[iImagem] : (fallback.imagem || `${id}.png`),
                rendimento: (iRend >= 0 && c[iRend]) ? c[iRend] : (fallback.rendimento || "X metros"),
                gramatura: (iGram >= 0 && c[iGram]) ? c[iGram] : (fallback.gramatura || "X"),
                largura: (iLarg >= 0 && c[iLarg]) ? c[iLarg] : (fallback.largura || "Xcm"),
                precoKg: iPrecoKg >= 0 ? parsearPreco(c[iPrecoKg]) : (fallback.precoKg || 0),
                precoPeca: iPrecoPeca >= 0 ? parsearPreco(c[iPrecoPeca]) : (fallback.precoPeca || 0)
            };
        }).filter(Boolean);

        if (itens.length > 0) {
            MALHAS.length = 0;
            MALHAS.push(...itens);
            MALHAS.forEach(m => {
                if (!unidadeSelecionada[m.id]) unidadeSelecionada[m.id] = "kg";
                if (coresSelecionadas[m.id] === undefined) coresSelecionadas[m.id] = "";
            });
            renderCatalogo();
        }
    } catch (erro) {
        console.warn("Usando catálogo local (fallback):", erro);
    }
}

function selecionarUnidade(id, unidade) {
    unidadeSelecionada[id] = unidade;
    renderCatalogo();
}

function atualizarCorCard(id, valor) {
    coresSelecionadas[id] = valor;
}

function alterarQtyCard(id, delta) {
    const input = document.getElementById(`qty-${id}`);
    if (!input) return;
    let val = parseInt(input.value, 10) || 1;
    val = Math.max(1, val + delta);
    input.value = val;
}

function escaparHtml(texto) {
    return texto
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;");
}

function renderCatalogo() {
    const termo = document.getElementById("search-input").value.toLowerCase().trim();
    const filtradas = MALHAS.filter(m => m.nome.toLowerCase().includes(termo));
    const grid = document.getElementById("catalogo-grid");

    document.getElementById("total-produtos").textContent =
        `${filtradas.length} ${filtradas.length === 1 ? "malha disponível" : "malhas disponíveis"}`;

    grid.innerHTML = filtradas.map(m => {
        const unidade = unidadeSelecionada[m.id] || "kg";
        const preco = obterPreco(m, unidade);
        const textoPreco = preco > 0 ? `${formatarMoeda(preco)} / kg` : "Sob consulta";
        const classePreco = preco > 0 ? "price-value" : "price-value consulta";
        const labelUnidade = unidade === "kg" ? "Kg fracionado:" : "Kg na peça fechada:";
        const notaPeca = unidade === "peca"
            ? `<p class="peca-nota">Rolos em torno de 19–20 kg</p>`
            : "";
        const corAtual = escaparHtml(coresSelecionadas[m.id] || "");

        return `
            <section class="card">
                <div class="img-container">
                    <img src="${m.imagem}" alt="${m.nome}" onerror="this.style.display='none'; this.nextElementSibling.style.display='block';">
                    <div class="img-placeholder" style="display:none;">Foto: ${m.nome}</div>
                </div>
                <div class="card-body">
                    <h3 class="nome-malha">${m.nome}</h3>
                    <div class="info">
                        <p><strong>Rendimento:</strong> ${m.rendimento}</p>
                        <p><strong>Gramatura:</strong> ${m.gramatura}</p>
                        <p><strong>Largura:</strong> ${m.largura}</p>
                    </div>
                    <div class="unit-selector">
                        <button type="button" class="unit-btn ${unidade === "kg" ? "active" : ""}" onclick="selecionarUnidade('${m.id}', 'kg')">Quilo (Kg)</button>
                        <button type="button" class="unit-btn ${unidade === "peca" ? "active" : ""}" onclick="selecionarUnidade('${m.id}', 'peca')">Peça Fechada</button>
                    </div>
                    <div class="color-field">
                        <label for="cor-${m.id}">Cores para separar</label>
                        <input
                            type="text"
                            id="cor-${m.id}"
                            value="${corAtual}"
                            placeholder="Ex: Preto, Branco, Azul marinho"
                            oninput="atualizarCorCard('${m.id}', this.value)"
                        >
                    </div>
                    <div class="price-row">
                        <span class="price-label">${labelUnidade}</span>
                        <span class="${classePreco}">${textoPreco}</span>
                    </div>
                    ${notaPeca}
                    <div class="qty-and-add">
                        <div class="qty-control">
                            <button type="button" onclick="alterarQtyCard('${m.id}', -1)">-</button>
                            <input type="number" id="qty-${m.id}" value="1" min="1">
                            <button type="button" onclick="alterarQtyCard('${m.id}', 1)">+</button>
                        </div>
                        <button type="button" class="btn-add" onclick="adicionarAoCarrinho('${m.id}')">Adicionar</button>
                    </div>
                </div>
            </section>
        `;
    }).join("");
}

function adicionarAoCarrinho(id) {
    const malha = MALHAS.find(m => m.id === id);
    const unidade = unidadeSelecionada[id] || "kg";
    const qtyInput = document.getElementById(`qty-${id}`);
    const corInput = document.getElementById(`cor-${id}`);
    const quantidade = Math.max(1, parseInt(qtyInput ? qtyInput.value : 1, 10) || 1);
    const cores = (corInput ? corInput.value : coresSelecionadas[id] || "").trim();

    const existente = carrinho.find(
        item => item.id === id && item.unidade === unidade && item.cores.toLowerCase() === cores.toLowerCase()
    );

    if (existente) {
        existente.quantidade += quantidade;
    } else {
        carrinho.push({
            id: malha.id,
            nome: malha.nome,
            unidade,
            quantidade,
            cores,
            precoUnitario: obterPreco(malha, unidade)
        });
    }

    atualizarCarrinhoUI();
    mostrarToast(`${quantidade} Kg (${unidade === "kg" ? "fracionado" : "na peça fechada"}) de ${malha.nome} adicionado!`);
}

function atualizarCorCarrinho(index, valor) {
    carrinho[index].cores = valor;
}

function removerDoCarrinho(index) {
    carrinho.splice(index, 1);
    atualizarCarrinhoUI();
}

function atualizarQtyCarrinho(index, delta) {
    carrinho[index].quantidade = Math.max(1, carrinho[index].quantidade + delta);
    atualizarCarrinhoUI();
}

function atualizarCarrinhoUI() {
    const count = carrinho.reduce((acc, item) => acc + item.quantidade, 0);
    document.getElementById("cart-count").textContent = count;

    const container = document.getElementById("cart-items");
    if (carrinho.length === 0) {
        container.innerHTML = `<div class="empty-cart">Seu pedido ainda está vazio.<br>Escolha suas malhas no catálogo!</div>`;
        document.getElementById("cart-total-value").textContent = "R$ 0,00";
        return;
    }

    let temPrecoPendente = false;
    let total = 0;

    container.innerHTML = carrinho.map((item, idx) => {
        const unidadeTexto = item.unidade === "kg" ? "Kg (fracionado)" : "Kg (na peça fechada)";
        let precoTexto = "Sob consulta";
        if (item.precoUnitario > 0) {
            const sub = item.precoUnitario * item.quantidade;
            total += sub;
            precoTexto = formatarMoeda(sub);
        } else {
            temPrecoPendente = true;
        }

        return `
            <div class="cart-item">
                <div class="cart-item-top">
                    <div>
                        <div class="cart-item-name">${item.nome}</div>
                        <div class="cart-item-unit">${unidadeTexto}</div>
                    </div>
                    <button type="button" class="btn-remove" onclick="removerDoCarrinho(${idx})">Remover</button>
                </div>
                <div class="cart-item-colors">
                    <label for="cart-cor-${idx}">Cores para separar:</label>
                    <input
                        type="text"
                        id="cart-cor-${idx}"
                        value="${escaparHtml(item.cores || "")}"
                        placeholder="Ex: Preto, Branco, Nude"
                        oninput="atualizarCorCarrinho(${idx}, this.value)"
                    >
                </div>
                <div class="cart-item-bottom">
                    <div class="qty-control">
                        <button type="button" onclick="atualizarQtyCarrinho(${idx}, -1)">-</button>
                        <input type="number" value="${item.quantidade}" readonly>
                        <button type="button" onclick="atualizarQtyCarrinho(${idx}, 1)">+</button>
                    </div>
                    <div class="cart-item-price">${precoTexto}</div>
                </div>
            </div>
        `;
    }).join("");

    const totalEl = document.getElementById("cart-total-value");
    if (temPrecoPendente && total === 0) {
        totalEl.textContent = "Sob consulta";
    } else if (temPrecoPendente) {
        totalEl.textContent = `${formatarMoeda(total)} + itens a consultar`;
    } else {
        totalEl.textContent = formatarMoeda(total);
    }
}

function toggleCart() {
    document.getElementById("overlay").classList.toggle("open");
    document.getElementById("cart-drawer").classList.toggle("open");
}

function mostrarToast(msg) {
    const toast = document.getElementById("toast");
    toast.textContent = msg;
    toast.classList.add("show");
    setTimeout(() => toast.classList.remove("show"), 2500);
}

function enviarWhatsApp() {
    if (carrinho.length === 0) {
        alert("Adicione pelo menos uma malha ao seu pedido antes de enviar.");
        return;
    }

    const nomeCliente = document.getElementById("cliente-nome").value.trim();
    const obs = document.getElementById("cliente-obs").value.trim();

    let mensagem = `Olá, PM Malhas! Gostaria de fazer o seguinte pedido:\n\n`;
    if (nomeCliente) {
        mensagem += `*Cliente:* ${nomeCliente}\n\n`;
    }

    let total = 0;
    let temConsulta = false;

    carrinho.forEach(item => {
        const unidadeTexto = item.unidade === "kg" ? "Kg (fracionado)" : "Kg (na peça fechada)";
        const coresTexto = item.cores && item.cores.trim() ? item.cores.trim() : "A combinar";

        if (item.precoUnitario > 0) {
            const sub = item.precoUnitario * item.quantidade;
            total += sub;
            mensagem += `• ${item.nome} - ${item.quantidade} ${unidadeTexto} (${formatarMoeda(sub)})\n   Cores: ${coresTexto}\n`;
        } else {
            temConsulta = true;
            mensagem += `• ${item.nome} - ${item.quantidade} ${unidadeTexto} (Sob consulta)\n   Cores: ${coresTexto}\n`;
        }
    });

    if (total > 0) {
        mensagem += `\n*Total estimado:* ${formatarMoeda(total)}${temConsulta ? " + itens a consultar" : ""}\n`;
    }

    const temPecaFechada = carrinho.some(item => item.unidade === "peca");
    if (temPecaFechada) {
        mensagem += `\n_Obs.: peças fechadas pesam em torno de 19 a 20 kg (cobrança por kg)._\n`;
    }

    if (obs) {
        mensagem += `\n*Observações gerais:* ${obs}\n`;
    }

    const url = `https://wa.me/${WHATSAPP_NUMERO}?text=${encodeURIComponent(mensagem)}`;
    window.open(url, "_blank");
}

renderCatalogo();
atualizarCarrinhoUI();
carregarPlanilha();