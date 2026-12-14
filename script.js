const blocoNovo = document.getElementById("criarEmpresa");
const blocoExistente = document.getElementById("empresaExistente");

function formatarData(data) {
    if (!data) return "";
    if (data.includes("-")) {
        let [ano, mes, dia] = data.split("-");
        return `${dia}/${mes}/${ano}`;
    }
    return data;
}

//INICIO da tela dados
function cadastro(t) {
    document.getElementById("passoTexto").textContent = t === "novo" ? "Passo 1 de 3" : "Passo 1 de 2";
    document.getElementById("telaInicial").style.display = "none";
    document.getElementById("telaDados").style.display = "block";
    if (t === "novo") {
        document.getElementById("tituloT2").textContent = "Conte sobre a ideia";
        blocoNovo.style.display = "block";
        blocoExistente.style.display = "none";
        blocoNovo.querySelectorAll("input, select, textarea").forEach(function (campo) {
            campo.disabled = false;
        });

        blocoExistente.querySelectorAll("input, select, textarea").forEach(function (campo) {
            campo.disabled = true;
        });
    }
    else if (t === "existente") {
        document.getElementById("tituloT2").textContent = "Dados da empresa";
        blocoNovo.style.display = "none";
        blocoExistente.style.display = "block";
        blocoNovo.querySelectorAll("input, select, textarea").forEach(function (campo) {
            campo.disabled = true;
        });

        blocoExistente.querySelectorAll("input, select, textarea").forEach(function (campo) {
            campo.disabled = false;
        });
    }
}

const tipoNegocio = document.getElementById("tipo");
const campoOutro = document.getElementById("campoOutro");

tipoNegocio.addEventListener("change", function () {

    if (tipoNegocio.value === "outro") {
        campoOutro.style.display = "block";
    } else {
        campoOutro.style.display = "none";
    }

});

const nicho = document.getElementById("nicho");
const campoOutroNicho = document.getElementById("campoOutroNicho");

nicho.addEventListener("change", function () {

    if (nicho.value === "outro") {
        campoOutroNicho.style.display = "block";
    } else {
        campoOutroNicho.style.display = "none";
    }

});

const investimento = document.getElementById("investInicial");

investimento.addEventListener("input", function () {

    let valor = investimento.value.replace(/\D/g, "");

    valor = (Number(valor) / 100).toLocaleString("pt-BR", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
    });

    investimento.value = valor;

});
//FIM da tela dados


//INICIO tela de sugestoes
const telaSug = document.getElementById("telaSugestoes");
function organizarSug() {
    telaSug.style.display = "block";
    document.getElementById("telaDados").style.display = "none";
}

function loc() {
    telaSug.style.display = "none";
    document.getElementById("local").style.display = "block";
}

function semAcento(s) {
    return (s || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();
}
function chaveNome(s) {
    return semAcento(s).replace(/[^a-z0-9]/g, "");
}

async function buscarPopulacaoIBGE(codigoMunicipio) {
    const url =
        "https://servicodados.ibge.gov.br/api/v3/agregados/6579/periodos/-1/variaveis/9324?localidades=" +
        encodeURIComponent("N6[" + codigoMunicipio + "]");

    const resposta = await fetch(url);

    if (!resposta.ok) {
        throw new Error("Não foi possível buscar a população no IBGE.");
    }

    const dados = await resposta.json();

    const serie = dados[0]?.resultados?.[0]?.series?.[0]?.serie;

    if (!serie) {
        throw new Error("O IBGE não retornou dados de população para essa cidade.");
    }

    const ano = Object.keys(serie)[0];

    return {
        ano: ano,
        populacao: Number(serie[ano])
    };
}


async function analisarLocalizacao() {
    const empresa = coletarDadosEmpresa().empresa;
    const cidade = empresa.cidade;
    const estado = empresa.estado;

    const status = document.getElementById("statusLocalizacao");
    const resultadoIBGE = document.getElementById("dadosIBGE");
    const resultadoIA = document.getElementById("consideradoIA");

    if (!cidade || !estado) {
        status.textContent = "Informe a cidade e o estado no cadastro da empresa.";
        return;
    }

    try {
        status.textContent = "Consultando dados oficiais do IBGE...";
        resultadoIBGE.textContent = "";
        resultadoIA.textContent = "";

        const municipio = await buscarCidadeIBGE(cidade, estado);
        const populacao = await buscarPopulacaoIBGE(municipio.codigo);

        resultadoIBGE.textContent =
            "Cidade: " + municipio.nome + " - " + municipio.estado +
            "\nCódigo IBGE: " + municipio.codigo +
            "\nPopulação estimada (" + populacao.ano + "): " +
            populacao.populacao.toLocaleString("pt-BR") + " habitantes.";

        status.textContent = "Dados encontrados! Preparando análise...";

        const prompt = `
Você é um analista de localização para pequenos negócios.

Analise o potencial da cidade para o negócio informado.

DADOS OFICIAIS DO IBGE:
Cidade: ${municipio.nome}
Estado: ${municipio.estado}
População estimada em ${populacao.ano}: ${populacao.populacao} habitantes.

DADOS DA EMPRESA:
${JSON.stringify(empresa, null, 2)}

Faça uma análise simples e objetiva, considerando:
1. O que o tamanho da população pode indicar sobre o mercado consumidor.
2. Oportunidades para o tipo de negócio informado.
3. Possíveis desafios e riscos.
4. Cuidados antes de escolher um ponto comercial.

REGRAS:
- Use os dados do IBGE como fonte estatística.
- Não invente dados sobre renda, concorrentes, bairros ou fluxo de pessoas.
- Não trate a população total como quantidade de clientes potenciais.
- Deixe claro quando uma conclusão for apenas uma hipótese.
- Informe que os dados são municipais e não representam necessariamente um bairro ou rua.
- Se faltarem informações sobre o negócio, explique essa limitação.
- Use linguagem simples e organize a resposta por tópicos.

FORMATAÇÃO OBRIGATÓRIA:
- Não utilize Markdown.
- Não utilize #, ##, ###, **, __, *, --- ou outros símbolos de formatação.
- Escreva os títulos em letras maiúsculas, em linhas separadas.
- Separe os tópicos com quebras de linha.
- Use números para organizar listas.
- Não utilize asteriscos para destacar palavras.
- Entregue uma resposta limpa, organizada e fácil de ler.
`;

        status.textContent = "A inteligência artificial está analisando a localização...";

        const analise = await perguntarGemini(prompt);

        resultadoIA.textContent = analise;
        status.textContent = "Análise concluída!";

    } catch (erro) {
        console.error(erro);
        status.textContent = erro.message || "Ocorreu um erro ao analisar a localização.";
    }
}




async function buscarCidadeIBGE(cidade, estado) {
    const resposta = await fetch(
        "https://servicodados.ibge.gov.br/api/v1/localidades/municipios"
    );

    if (!resposta.ok) {
        throw new Error("Não foi possível consultar o IBGE.");
    }

    const municipios = await resposta.json();

    const municipio = municipios.find(function (item) {
        return semAcento(item.nome) === semAcento(cidade) &&
            item.microrregiao?.mesorregiao?.UF?.sigla.toLowerCase() ===
            estado.toLowerCase();
    });

    if (!municipio) {
        throw new Error("Cidade não encontrada no IBGE. Confira a cidade e o estado.");
    }

    return {
        nome: municipio.nome,
        codigo: municipio.id,
        estado: municipio.microrregiao.mesorregiao.UF.sigla
    };
}


function pro() {
    document.getElementById("voltarProdutos").setAttribute("onclick", "voltarTela('telaSugestoes')");
    telaSug.style.display = "none";
    document.getElementById("prod").style.display = "block";
}

function forn() {
    telaSug.style.display = "none";
    document.getElementById("fornecer").style.display = "block";
}

function inve() {
    telaSug.style.display = "none";
    document.getElementById("investir").style.display = "block";
}

function divul() {
    telaSug.style.display = "none";
    document.getElementById("divulgar").style.display = "block";
    document.getElementById("nomeLegenda").textContent = document.getElementById("nomeLoja").value;
}

function docum() {
    telaSug.style.display = "none";
    document.getElementById("documentar").style.display = "block";
}
//FIM tela de sugestoes


// INICIO tela produtos -> sugestoes
[custoProduto, precoVenda].forEach(function (campo) {

    campo.addEventListener("input", function () {

        let valor = campo.value.replace(/\D/g, "");

        valor = (Number(valor) / 100).toLocaleString("pt-BR", {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2
        });

        campo.value = valor;

    });

});

let produtos = [];
let investimentoDisponivel = 0;
let aportesInvestimento = 0;

function lerValor(id) {
    return Number((document.getElementById(id).value || "").replace(/\./g, "").replace(",", ".")) || 0;
}

function recalcularInvestimento() {
    investimentoDisponivel = lerValor("investInicial") + aportesInvestimento;
    document.getElementById("finDisponivel").textContent = investimentoDisponivel.toFixed(2).replace(".", ",");
    calcularEstoque();
    mostrarFornecedores();
}

function pctInvest(valor) {
    return investimentoDisponivel > 0
        ? " (" + (valor / investimentoDisponivel * 100).toFixed(1).replace(".", ",") + "% do investimento)"
        : "";
}

document.getElementById("formProduto").addEventListener("submit", function (event) {

    event.preventDefault();
    recalcularInvestimento();
    const nome = document.getElementById("nomeProduto").value;
    const custo = Number(document.getElementById("custoProduto").value.replace(/\./g, "").replace(",", "."));
    const preco = Number(document.getElementById("precoVenda").value.replace(/\./g, "").replace(",", "."));
    const quantidade = Number(document.getElementById("quantidadeProduto").value);

    const produto = {
        nome: nome,
        custo: custo,
        preco: preco,
        quantidade: quantidade
    };

    produtos.push(produto);
    if (notaLida) {
        const resultado = document.getElementById("dadosNota");
        resultado.textContent += "\n\nProduto cadastrado: " + nome;
    }
    atualizarProdutosMovimentacoes();
    mostrarProdutos();
    document.getElementById("formProduto").reset();
});

// Adicionar investimento (vale para empresa nova e para empresa existente)
document.getElementById("aporteInvestimento").addEventListener("input", function () {
    let valor = this.value.replace(/\D/g, "");
    this.value = (Number(valor) / 100).toLocaleString("pt-BR", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
    });
});
document.getElementById("formAporte").addEventListener("submit", function (event) {
    event.preventDefault();
    aportesInvestimento += lerValor("aporteInvestimento");
    recalcularInvestimento();
    this.reset();
    this.style.display = "none";
});

function mostrarProdutos() {
    ["listaProdutosGestao", "listaProdutos"].forEach(function (idLista) {
        const lista = document.getElementById(idLista);
        lista.innerHTML = "";
        produtos.forEach(function (produto) {
            const item = document.createElement("p");
            item.textContent = produto.nome + "\nCusto: R$ " + produto.custo.toFixed(2).replace(".", ",") +
                "\nVenda: R$ " + produto.preco.toFixed(2).replace(".", ",") + "\nQuantidade: " + produto.quantidade;
            lista.appendChild(item);
        });
        if (produtos.length === 0) { lista.textContent = "Nenhum produto cadastrado."; }
    });
    calcularEstoque();
}

function calcularEstoque() {
    let total = 0;
    let quantidadeTotal = 0;
    produtos.forEach(function (p) {
        total += p.custo * p.quantidade;
        quantidadeTotal += p.quantidade;
    });
    const t = total.toFixed(2).replace(".", ",");
    document.getElementById("totalEstoque").textContent = t;
    document.getElementById("pctEstoque").textContent = pctInvest(total);
    document.getElementById("totalEstoqueGestao").textContent = t;
    document.getElementById("itensEstoque").textContent = quantidadeTotal;
    document.getElementById("situacaoEstoque").textContent = investimentoDisponivel <= 0
        ? "Sem investimento informado"
        : (total > investimentoDisponivel ? "Acima do orçamento" : "Dentro do orçamento");
}
//FIM tela de produtos -> sugestoes


//INICIO tela de fornecedores -> sugestoes
function sim(x) {
    document.getElementById("voltarFornecedores").setAttribute("onclick", "voltarTela('telaSugestoes')");
    if (x == "sim") {
        document.getElementById("fornecer").style.display = "none";
        document.getElementById("simT").style.display = "block";
    }
    else {
        document.getElementById("naoT").style.display = "none";
        document.getElementById("simT").style.display = "block";
    }
}
function nao() {
    document.getElementById("fornecer").style.display = "none";
    document.getElementById("naoT").style.display = "block";
}
let fornecedores = [];
const formFornecedor = document.getElementById("formFornecedor");
formFornecedor.addEventListener("submit", function (event) {
    event.preventDefault();
    const nome = document.getElementById("nomeFornecedor").value;
    const produto = document.getElementById("produtoFornecedor").value;
    const preco = Number(document.getElementById("precoFornecedor").value.replace(/\./g, "").replace(",", "."));
    const quantidadeMinima = Number(document.getElementById("quantidadeMinima").value);
    const prazoEntrega = document.getElementById("prazoEntrega").value.trim();
    const pagamento = document.getElementById("pagamento").value;
    const contato = document.getElementById("contatoFornecedor").value;
    const fornecedor = {
        nome: nome,
        produto: produto,
        preco: preco,
        quantidadeMinima: quantidadeMinima,
        prazoEntrega: prazoEntrega,
        pagamento: pagamento,
        contato: contato
    };
    fornecedores.push(fornecedor);
    mostrarFornecedores();
    formFornecedor.reset();
});

function mostrarFornecedores() {
    let minimo = 0;
    fornecedores.forEach(function (f) { minimo += f.preco * f.quantidadeMinima; });
    const resumo = fornecedores.length === 0 ? "" :
        "Compra mínima total com fornecedores: R$ " + minimo.toFixed(2).replace(".", ",") + pctInvest(minimo);
    document.getElementById("fornResumo").textContent = resumo;
    document.getElementById("fornResumoGestao").textContent = resumo;

    [document.getElementById("listaFornecedores"), document.getElementById("listaFornecedoresGestao")].forEach(function (lista) {
        lista.innerHTML = "";
        fornecedores.forEach(function (f) {
            const item = document.createElement("p");
            const prazo = /^\d+$/.test(f.prazoEntrega) ? f.prazoEntrega + " dias" : f.prazoEntrega;
            item.textContent = f.nome + "\nProduto: " + f.produto + "\nPreço: " +
                f.preco.toLocaleString("pt-BR", { style: "currency", currency: "BRL" }) +
                "\nQuantidade mínima: " + f.quantidadeMinima + "\nPrazo: " + prazo +
                "\nPagamento: " + f.pagamento + "\nContato: " + f.contato;
            lista.appendChild(item);
        });
        if (fornecedores.length === 0) {
            lista.textContent = "Nenhum fornecedor cadastrado.";
        }
    });
}
// FIM tela dos fornecedores -> sugestoes


//INICIO tela de planejamento(gastos) -> sugestoes
let categorias = [];
const formCategoria = document.getElementById("formCategoria");
formCategoria.addEventListener("submit", function (event) {
    event.preventDefault();
    const nome = document.getElementById("nomeCategoria").value;
    const valor = Number(document.getElementById("valorCategoria").value.replace(/\./g, "").replace(",", "."));
    const categoria = {
        nome: nome,
        valor: valor,
        data: hoje()
    };
    categorias.push(categoria);
    atualizarFinanceiro();
    formCategoria.reset();
    mostrarCategorias();
});
const valorCategoria = document.getElementById("valorCategoria");

valorCategoria.addEventListener("input", function () {
    let valor = valorCategoria.value.replace(/\D/g, "");

    valor = (Number(valor) / 100).toLocaleString("pt-BR", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
    });

    valorCategoria.value = valor;
});

function mostrarCategorias() {
    const lista = document.getElementById("listaCategorias");

    lista.innerHTML = "";

    categorias.forEach(function (categoria) {
        const item = document.createElement("p");

        item.textContent =
            categoria.nome + "\nValor: " +
            categoria.valor.toLocaleString("pt-BR", {
                style: "currency",
                currency: "BRL"
            });

        lista.appendChild(item);
    });
}

//FIM tela de planejamento(gastos) -> sugestoes


//INICIO tela de documentos -> sugestoes
const dataDocumento = document.getElementById("dataDocumento");
dataDocumento.addEventListener("input", function () {
    let valor = dataDocumento.value.replace(/\D/g, "");
    valor = valor.slice(0, 8);
    if (valor.length > 2) {
        valor = valor.slice(0, 2) + "/" + valor.slice(2);
    }
    if (valor.length > 5) {
        valor = valor.slice(0, 5) + "/" + valor.slice(5);
    }
    dataDocumento.value = valor;
});
let documentos = [];
const formDocumento = document.getElementById("formDocumento");
formDocumento.addEventListener("submit", function (event) {
    event.preventDefault();
    const nome = document.getElementById("nomeDocumento").value;
    const data = dataDocumento.value;
    const documento = {
        nome: nome,
        data: data,
        concluido: false
    };
    documentos.push(documento);
    mostrarDocumentos();
    formDocumento.reset();
});


function mostrarDocumentos() {
    const lista = document.getElementById("documentosAdicionais");
    lista.innerHTML = "";
    let quantidadePendente = 0;

    documentos.forEach(function (documento) {
        const item = document.createElement("p");
        const checkbox = document.createElement("input");
        checkbox.type = "checkbox";
        checkbox.checked = documento.concluido;
        checkbox.onchange = function () {
            documento.concluido = checkbox.checked;
            mostrarDocumentos();
        };

        if (!documento.concluido) {
            quantidadePendente++;
        }

        item.appendChild(checkbox);
        item.appendChild(document.createTextNode(
            documento.nome + " - Prazo: " + formatarData(documento.data)
        ));
        lista.appendChild(item);
    });

    let checkboxes = ["cnpj", "alvara", "inscricaoEstadual"];

    checkboxes.forEach(function (id) {
        if (!document.getElementById(id).checked) {
            quantidadePendente++;
        }
    });

    document.getElementById("docsPendentes").textContent = quantidadePendente;
}

//FIM tela de documentos -> sugestoes


function Irpainel(p) {
    if (p === "novo") {
        telaSug.style.display = "none";
    }
    else if (p === "existente") {
        document.getElementById("telaDados").style.display = "none";
    }
    document.getElementById("espacoDocumentos").appendChild(document.getElementById("documentar"));
    document.getElementById("documentar").style.display = "none";
    document.getElementById("botaoConcluir").style.display = "none";
    document.getElementById("telaPainel").style.display = "block";
    document.getElementById("menu").style.display = "flex";
    recalcularInvestimento();
    abrirTela("inicio");
}

function validarFormulario(tipo) {
    const formulario = document.getElementById("formCadastro");

    if (!formulario.reportValidity()) {
        return;
    }

    if (tipo === "novo") {
        organizarSug();
    }
    else if (tipo === "existente") {
        Irpainel("existente");
    }
}


function abrirTela(id) {
    document.getElementById("inicio").style.display = "none";
    document.getElementById("analiseEmpresa").style.display = "none";
    document.getElementById("gestao").style.display = "none";
    document.getElementById("abaFinanceiro").style.display = "none";
    document.getElementById("abaProdutos").style.display = "none";
    document.getElementById("abaFornecedores").style.display = "none";
    document.getElementById("assistente").style.display = "none";
    document.getElementById("burocracias").style.display = "none";
    document.getElementById("abaDocumentos").style.display = "none";
    document.getElementById("abaContas").style.display = "none";
    document.getElementById("movimentacoes").style.display = "none";
    document.getElementById("simT").style.display = "none";
    document.getElementById("prod").style.display = "none";
    document.getElementById("menu").style.display = "none";
    document.getElementById("abaVendas").style.display = "none";
    document.getElementById("abaRecebimentos").style.display = "none";
    document.getElementById("abaNota").style.display = "none";
    document.getElementById("local").style.display = "none";
    document.getElementById("fornecer").style.display = "none";
    document.getElementById("naoT").style.display = "none";
    document.getElementById("investir").style.display = "none";
    document.getElementById("divulgar").style.display = "none";
    document.getElementById("documentar").style.display = "none";
    atualizarFinanceiro();
    document.getElementById(id).style.display = "block";
    document.querySelectorAll("#menu button").forEach(function (b) {
        b.classList.toggle("ativo", b.getAttribute("onclick") === "abrirTela('" + id + "')");
    });
    if (id === "gestao") {
        document.getElementById("abaFinanceiro").style.display = "block";
    }
    else if (id === "burocracias") {
        document.getElementById("abaDocumentos").style.display = "block";
        document.getElementById("documentar").style.display = "block";
    }
    else if (id === "movimentacoes") {
        document.getElementById("abaVendas").style.display = "block";
        atualizarProdutosMovimentacoes();
    }
    if (document.getElementById("telaPainel").style.display === "block") {
        document.getElementById("menu").style.display = "flex";
    }
    else {
        document.getElementById("menu").style.display = "none";
    }
}


function voltarTela(id) {
    abrirTela(id);
}

//INICIO gestao
function abrirAbaGestao(aba) {
    document.getElementById("abaFinanceiro").style.display = "none";
    document.getElementById("abaProdutos").style.display = "none";
    document.getElementById("abaFornecedores").style.display = "none";
    document.getElementById(aba).style.display = "block";
}

function abrirProdutosGestao() {
    document.getElementById("voltarProdutos").setAttribute("onclick", "voltarTela('gestao')");
    abrirTela("prod");
}

function abrirFornecedoresGestao() {
    document.getElementById("voltarFornecedores").setAttribute("onclick", "voltarTela('gestao')");
    abrirTela("simT");
}
//FIM gestao

//INICIO assistente de IA
const PROMPT_ASSISTENTE = `
Você é o assistente virtual do sistema Meu Negócio.

Seu objetivo é ajudar pequenos empreendedores a administrar suas empresas.
CLASSIFICAÇÃO DAS MENSAGENS:
- Antes de responder, identifique o assunto principal da mensagem.
- Escolha uma categoria: Financeiro, Vendas, Estoque, Fornecedores, Marketing, Gestão, Burocracias ou Outros.
- Comece toda resposta exatamente neste formato:
[CLASSIFICAÇÃO: categoria escolhida]
- Depois da classificação, escreva a resposta normalmente.
- Escolha somente uma categoria, mesmo que a mensagem envolva mais de um assunto. Priorize o assunto principal.


REGRAS:
- Responda em português simples e claro.
- Seja objetivo e ofereça orientações práticas.
- Utilize os dados da empresa quando forem relevantes.
- Não invente informações sobre a empresa.
- Se não houver dados suficientes, faça perguntas ao usuário.
- Diferencie orientações gerais de conclusões baseadas nos dados cadastrados.
- Ajude com dúvidas sobre finanças, vendas, estoque, fornecedores, marketing, gestão e burocracias.
- Quando identificar um problema, ajude o usuário a entender possíveis causas e soluções.
- Não substitua profissionais como contadores ou advogados em questões técnicas.

FORMATAÇÃO OBRIGATÓRIA:
- Não utilize Markdown.
- Não utilize #, ##, ###, **, __, *, --- ou outros símbolos de formatação.
- Não utilize títulos com hashtags.
- Escreva os títulos em letras maiúsculas, em linhas separadas.
- Separe os tópicos com quebras de linha.
- Use números para organizar listas.
- Não utilize asteriscos para destacar palavras.
- Entregue uma resposta limpa, organizada e fácil de ler.
- Não inclua blocos de código.`;

const conversa = document.getElementById("conversa");
const mensagemUsuario = document.getElementById("mensagemUsuario");
let historicoAssistente = [];
async function enviarMensagem() {
    const texto = mensagemUsuario.value.trim();

    if (texto === "") {
        return;
    }

    const mensagem = document.createElement("p");
    mensagem.classList.add("mensagemUsuario");
    mensagem.textContent = texto;
    conversa.appendChild(mensagem);

    mensagemUsuario.value = "";

    const resposta = document.createElement("p");
    resposta.classList.add("mensagemIA");
    resposta.textContent = "Pensando...";
    conversa.appendChild(resposta);

    try {
        if (!chaveGemini()) {
            resposta.textContent = "Informe sua chave do Gemini na tela inicial.";
            return;
        }
        const dados = coletarDadosEmpresa();

        historicoAssistente.push({
            papel: "Usuário",
            mensagem: texto
        });

        const historico = historicoAssistente
            .map(item => item.papel + ": " + item.mensagem)
            .join("\n");

        const retorno = await perguntarGemini(
            PROMPT_ASSISTENTE +
            "\n\nDADOS DA EMPRESA:\n" +
            JSON.stringify(dados, null, 2) +
            "\n\nHISTÓRICO DA CONVERSA:\n" +
            historico
        );

        resposta.textContent = retorno.replace(
            /\[CLASSIFICAÇÃO: (.*?)\]/i,
            "Classificação: $1\n\n"
        );

        historicoAssistente.push({
            papel: "Assistente",
            mensagem: retorno
        });
        if (historicoAssistente.length > 20) {
            historicoAssistente = historicoAssistente.slice(-20);
        }

    } catch (erro) {
        resposta.textContent = "Não consegui responder agora: " + erro.message;
    }
}
mensagemUsuario.addEventListener("keydown", function (event) {
    if (event.key === "Enter" && !event.shiftKey) {
        event.preventDefault();
        enviarMensagem();
    }
});
//FIM assistente de IA


//INICIO burocracias
function abrirAbaBurocracias(aba) {
    document.getElementById("abaDocumentos").style.display = "none";
    document.getElementById("abaContas").style.display = "none";
    document.getElementById(aba).style.display = "block";
    if (aba === "abaDocumentos") {
        document.getElementById("documentar").style.display = "block";
        mostrarDocumentos();
    }
    else {
        document.getElementById("documentar").style.display = "none";
    }
}


function mudarStatus(botao, conta) {
    if (conta.status === "Não pago") {
        conta.status = "Pago";
    }
    else if (conta.status === "Pago") {
        conta.status = "Atrasado";
    }
    else {
        conta.status = "Não pago";
    }
    atualizarFinanceiro();
    mostrarContas();
}


let contas = [];
function mostrarContas() {
    const lista = document.getElementById("listaContas");
    lista.innerHTML = "";
    let quantidadePendente = 0;
    let valorPendente = 0;
    if (contas.length === 0) {
        lista.textContent = "Nenhuma conta cadastrada ainda.";
        document.getElementById("contasP").textContent = 0;
        document.getElementById("valorP").textContent = "0,00";
        document.getElementById("contPendentes").textContent = 0;
        document.getElementById("valorPendente").textContent = "R$ 0,00";
        return;
    }
    contas.forEach(function (conta) {
        const item = document.createElement("div");
        if (conta.status === "Não pago" || conta.status === "Atrasado") {
            quantidadePendente++;
            valorPendente += conta.valor;
        }
        item.classList.add("conta");
        const nome = document.createElement("h3");
        nome.textContent = conta.nome;
        item.appendChild(nome);
        const vencimento = document.createElement("p");
        vencimento.textContent = "Vence: " + formatarData(conta.vencimento);
        item.appendChild(vencimento);
        const valor = document.createElement("p");
        valor.textContent = "Valor: R$ " + conta.valor.toFixed(2).replace(".", ",");
        item.appendChild(valor);
        const botao = document.createElement("button");
        botao.type = "button";
        botao.textContent = conta.status;
        botao.onclick = function () {
            mudarStatus(this, conta);
        };
        item.appendChild(botao);
        lista.appendChild(item);
    });
    document.getElementById("contasP").textContent = quantidadePendente;
    document.getElementById("valorP").textContent = valorPendente.toFixed(2).replace(".", ",");
    document.getElementById("contPendentes").textContent = quantidadePendente;
    document.getElementById("valorPendente").textContent = "R$ " + valorPendente.toFixed(2).replace(".", ",");
}
mostrarContas();

function cadConta() {
    const formulario = document.getElementById("formularioConta");
    formulario.style.display = "block";
}
document.getElementById("formConta").addEventListener("submit", function (event) {
    event.preventDefault();
    const nome = document.getElementById("nomeConta").value;
    const vencimento = document.getElementById("vencimentoConta").value;
    const valor = Number(document.getElementById("valorConta").value.replace(",", "."));
    const novaConta = {
        nome: nome,
        vencimento: vencimento,
        valor: valor,
        status: "Não pago"
    };
    contas.push(novaConta);
    atualizarFinanceiro();
    mostrarContas();
    document.getElementById("formConta").reset();
    document.getElementById("formularioConta").style.display = "none";
});

document.getElementById("vencimentoConta").addEventListener("input", function () {
    let data = this.value.replace(/\D/g, "");

    if (data.length > 2) {
        data = data.slice(0, 2) + "/" + data.slice(2);
    }

    if (data.length > 5) {
        data = data.slice(0, 5) + "/" + data.slice(5, 9);
    }

    this.value = data;
});
document.getElementById("valorConta").addEventListener("input", function () {
    let valor = this.value.replace(/\D/g, "");

    valor = (Number(valor) / 100).toFixed(2);

    this.value = valor.replace(".", ",");
});
//FIM burocracias


//INICIO movimentacoes

let vendas = [];
let recebimentos = [];
let faturamentoTotal = 0;
let custosTotal = 0;
let despesasTotal = 0;
let evolucao = [];

function hoje() {
    const d = new Date();
    return String(d.getDate()).padStart(2, "0") + "/" + String(d.getMonth() + 1).padStart(2, "0") + "/" + d.getFullYear();
}
function mesDe(data) {
    const p = (data || "").split("/");
    return p.length === 3 ? p[2] + "-" + p[1] : "";
}
function chaveMes(d) {
    return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0");
}
// Faturamento e custos vêm das vendas; despesas = contas (por vencimento) + categorias de investimento (reforma etc.)
function totaisDoMes(mes) {
    let fat = 0, cus = 0, desp = 0;
    vendas.forEach(function (v) { if (mesDe(v.data) === mes) { fat += v.valor; cus += v.custo; } });
    contas.forEach(function (c) {
        if (mesDe(c.vencimento) === mes && c.status === "Pago") {
            desp += c.valor;
        }
    });
    categorias.forEach(function (c) { if (mesDe(c.data) === mes) { desp += c.valor; } });
    return { fat: fat, cus: cus, desp: desp, lucro: fat - cus - desp };
}

function atualizarFinanceiro() {
    const fmt = function (n) { return n.toFixed(2).replace(".", ","); };
    const agora = new Date();
    const t = totaisDoMes(chaveMes(agora));
    faturamentoTotal = t.fat; custosTotal = t.cus; despesasTotal = t.desp;
    [["Faturamento", t.fat], ["Custos", t.cus], ["Despesas", t.desp], ["Lucro", t.lucro]].forEach(function (par) {
        document.getElementById("fin" + par[0]).textContent = fmt(par[1]);
    });
    [["faturamento", t.fat], ["custos", t.cus], ["despesas", t.desp], ["lucro", t.lucro]].forEach(function (par) {
        document.getElementById(par[0] + "Painel").textContent = fmt(par[1]);
    });
    document.getElementById("lucroPainel").closest(".destaque").classList.toggle("negativo", t.lucro < 0);
    const corpo = document.getElementById("dadosEvolucao");
    corpo.innerHTML = "";
    evolucao = [];
    for (let i = 0; i < 6; i++) {
        const d = new Date(agora.getFullYear(), agora.getMonth() - i, 1);
        const m = totaisDoMes(chaveMes(d));
        const linha = [String(d.getMonth() + 1).padStart(2, "0") + "/" + d.getFullYear(), fmt(m.fat), fmt(m.cus), fmt(m.desp), fmt(m.lucro)];
        evolucao.push(linha);
        const tr = document.createElement("tr");
        linha.forEach(function (txt) {
            const td = document.createElement("td");
            td.textContent = txt;
            tr.appendChild(td);
        });
        corpo.appendChild(tr);
    }
}

function abrirAporte() {
    const f = document.getElementById("formAporte");
    f.style.display = f.style.display === "none" ? "block" : "none";
}

function exportarExcel() {
    const linhas = [["Mês", "Faturamento", "Custos", "Despesas", "Lucro"]].concat(evolucao);
    const csv = "\uFEFF" + linhas.map(function (l) { return l.join(";"); }).join("\r\n");
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    a.download = "evolucao-financeira.csv";
    a.click();
}


function previaNota(input) {
    const img = document.getElementById("previaNota");
    const status = document.getElementById("statusNota");
    const resultado = document.getElementById("resultadoNota");

    const arq = input.files[0];

    resultado.style.display = "none";
    status.textContent = "";

    if (!arq) {
        img.style.display = "none";
        img.src = "";
        return;
    }

    if (!arq.type.startsWith("image/")) {
        status.textContent = "Selecione um arquivo de imagem.";
        input.value = "";
        img.style.display = "none";
        return;
    }

    img.src = URL.createObjectURL(arq);
    img.style.display = "block";
}


function converterImagemBase64(arquivo) {
    return new Promise(function (resolve, reject) {
        const leitor = new FileReader();

        leitor.onload = function () {
            const base64 = leitor.result.split(",")[1];

            resolve({
                tipo: arquivo.type,
                base64: base64
            });
        };

        leitor.onerror = function () {
            reject(new Error("Não foi possível ler a imagem."));
        };

        leitor.readAsDataURL(arquivo);
    });
}


async function lerNotaComIA() {
    const arquivo = document.getElementById("arquivoNota").files[0];
    const status = document.getElementById("statusNota");
    const resultado = document.getElementById("resultadoNota");
    const dadosNota = document.getElementById("dadosNota");

    if (!arquivo) {
        status.textContent = "Selecione uma imagem primeiro.";
        return;
    }

    try {
        status.textContent = "Lendo imagem com inteligência artificial...";
        resultado.style.display = "none";
        notaLida = null;

        const imagem = await converterImagemBase64(arquivo);

        const prompt = `
Leia esta nota fiscal ou comprovante comercial.

Extraia os dados visíveis e responda SOMENTE com JSON válido:

{
    "tipoDocumento": "nota fiscal, recibo, comprovante ou desconhecido",
    "data": "DD/MM/AAAA ou null",
    "fornecedor": "nome ou null",
    "total": 0,
    "itens": [
        {
            "nome": "nome do produto",
            "quantidade": 0,
            "valorUnitario": 0,
            "valorTotal": 0
        }
    ]
}

REGRAS:
- Não invente informações.
- Use null para dados não identificados.
- Valores devem ser números.
- Não invente produtos.
- Não confunda o total da nota com o valor de cada item.
- Se não identificar os itens, use uma lista vazia.
- Não registre nenhuma movimentação.
`;

        const resposta = await perguntarGemini(prompt, imagem, true);

        const textoLimpo = resposta
            .replace(/```json/gi, "")
            .replace(/```/g, "")
            .trim();

        notaLida = JSON.parse(textoLimpo);

        if (!Array.isArray(notaLida.itens) || notaLida.itens.length === 0) {
            throw new Error("Não foi possível identificar os produtos da imagem.");
        }

        const produtosNaoCadastrados = notaLida.itens.filter(function (item) {
            return !produtos.some(function (produto) {
                return chaveNome(produto.nome) === chaveNome(item.nome);
            });
        });

        let texto =
            "Documento: " + notaLida.tipoDocumento +
            "\nData: " + (notaLida.data || "Não identificada") +
            "\nFornecedor: " + (notaLida.fornecedor || "Não identificado") +
            "\nTotal: " + (notaLida.total ?? "Não identificado") +
            "\n\nPRODUTOS IDENTIFICADOS:\n";

        notaLida.itens.forEach(function (item) {
            texto += "\n" + item.nome +
                " | Quantidade: " + item.quantidade +
                " | Valor unitário: " + item.valorUnitario +
                " | Total: " + item.valorTotal;
        });

        if (produtosNaoCadastrados.length > 0) {
            texto += "\n\nPRODUTOS NÃO CADASTRADOS:\n";

            produtosNaoCadastrados.forEach(function (item) {
                texto += "\n- " + item.nome;
            });

            texto += "\n\nCadastre esses produtos manualmente antes de continuar.";
        } else {
            texto += "\n\nTodos os produtos estão cadastrados.";
        }

        dadosNota.textContent = texto;
        resultado.style.display = "block";
        status.textContent = produtosNaoCadastrados.length > 0
            ? "Há produtos que precisam ser cadastrados."
            : "Leitura concluída. Confira os dados.";

    } catch (erro) {
        console.error(erro);
        notaLida = null;
        status.textContent = erro.message || "Erro ao ler a imagem.";
    }
}


function escolherTipoNota() {
    const chave = document.getElementById("tipoMovimentacao");

    if (chave.checked) {
        abrirAbaMovimentacoes("abaRecebimentos");
    } else {
        abrirAbaMovimentacoes("abaVendas");
    }
}


function confirmarRegistroNota() {
    if (!notaLida || !notaLida.itens || notaLida.itens.length === 0) {
        alert("Faça a leitura da imagem primeiro.");
        return;
    }

    const tipoCompra = document.getElementById("tipoMovimentacao").checked;

    const itens = notaLida.itens.map(function (item) {
        const indice = produtos.findIndex(function (produto) {
            return chaveNome(produto.nome) === chaveNome(item.nome);
        });

        return {
            item: item,
            indice: indice
        };
    });

    const faltantes = itens.filter(item => item.indice === -1);

    if (faltantes.length > 0) {
        alert(
            "Cadastre primeiro estes produtos:\n" +
            faltantes.map(item => item.item.nome).join("\n")
        );
        return;
    }

    for (const registro of itens) {
        const produto = produtos[registro.indice];
        const quantidade = Number(registro.item.quantidade);

        if (!Number.isInteger(quantidade) || quantidade <= 0) {
            alert("Quantidade inválida para " + produto.nome);
            return;
        }

        if (!tipoCompra && quantidade > produto.quantidade) {
            alert("Estoque insuficiente para " + produto.nome);
            return;
        }
    }

    const data = /^\d{2}\/\d{2}\/\d{4}$/.test(notaLida.data || "") ? notaLida.data : hoje();

    const confirmacao = confirm(
        "Confirma o registro como " +
        (tipoCompra ? "COMPRA PARA ESTOQUE" : "VENDA") +
        "?"
    );

    if (!confirmacao) return;

    itens.forEach(function (registro) {
        const produto = produtos[registro.indice];
        const quantidade = Number(registro.item.quantidade);

        if (tipoCompra) {
            produto.quantidade += quantidade;

            recebimentos.push({
                produto: produto.nome,
                quantidade: quantidade,
                data: data
            });
        } else {
            let valorTotal = Number(registro.item.valorTotal);
            if (!isFinite(valorTotal) || valorTotal <= 0) { valorTotal = produto.preco * quantidade; }

            vendas.push({
                produto: produto.nome,
                quantidade: quantidade,
                data: data,
                valor: valorTotal,
                custo: produto.custo * quantidade
            });

            produto.quantidade -= quantidade;
        }
    });

    if (!tipoCompra) {
        atualizarFinanceiro();
    }

    mostrarProdutos();

    atualizarProdutosMovimentacoes();

    document.getElementById("listaVendas").innerHTML = "";
    vendas.forEach(function (venda) {
        const item = document.createElement("p");
        item.textContent = `${venda.produto} - ${venda.quantidade} unidade(s) - R$ ${venda.valor.toFixed(2).replace(".", ",")} - ${formatarData(venda.data)}`;
        document.getElementById("listaVendas").appendChild(item);
    });

    document.getElementById("listaRecebimentos").innerHTML = "";
    recebimentos.forEach(function (recebimento) {
        const item = document.createElement("p");
        item.textContent = `${recebimento.produto} - ${recebimento.quantidade} unidade(s) - ${formatarData(recebimento.data)}`;
        document.getElementById("listaRecebimentos").appendChild(item);
    });

    alert("Movimentação registrada com sucesso!");

    notaLida = null;
    document.getElementById("arquivoNota").value = "";
    document.getElementById("previaNota").style.display = "none";
    document.getElementById("resultadoNota").style.display = "none";
    document.getElementById("statusNota").textContent = "Movimentação concluída.";
}


// máscara DD/MM/AAAA nas datas de venda e recebimento
["dataVenda", "dataRecebimento"].forEach(function (id) {
    document.getElementById(id).addEventListener("input", function () {
        let v = this.value.replace(/\D/g, "").slice(0, 8);
        if (v.length > 4) { v = v.slice(0, 2) + "/" + v.slice(2, 4) + "/" + v.slice(4); }
        else if (v.length > 2) { v = v.slice(0, 2) + "/" + v.slice(2); }
        this.value = v;
    });
});

function abrirAbaMovimentacoes(aba) {
    document.getElementById("abaNota").style.display = "none";
    document.getElementById("abaVendas").style.display = "none";
    document.getElementById("abaRecebimentos").style.display = "none";
    document.getElementById(aba).style.display = "block";
}

let notaLida = null;
function atualizarProdutosMovimentacoes() {
    let venda = document.getElementById("produtoVenda");
    let recebimento = document.getElementById("produtoRecebido");
    venda.innerHTML = '<option value="">Selecione um produto</option>';
    recebimento.innerHTML = '<option value="">Selecione um produto</option>';
    produtos.forEach((produto, indice) => {
        let opcaoVenda = document.createElement("option");
        opcaoVenda.value = indice;
        opcaoVenda.textContent = produto.nome;
        venda.appendChild(opcaoVenda);

        let opcaoRecebimento = document.createElement("option");
        opcaoRecebimento.value = indice;
        opcaoRecebimento.textContent = produto.nome;
        recebimento.appendChild(opcaoRecebimento);
    });
}
document.getElementById("formVenda").addEventListener("submit", function (event) {
    event.preventDefault();
    let indice = document.getElementById("produtoVenda").value;
    let quantidade = Number(document.getElementById("quantidadeVenda").value);
    let data = document.getElementById("dataVenda").value;

    if (indice === "" || quantidade <= 0) {
        alert("Selecione um produto e informe uma quantidade válida.");
        return;
    }
    let produto = produtos[indice];
    if (quantidade > produto.quantidade) {
        alert("Quantidade indisponível no estoque!");
        return;
    }
    let valorTotal = produto.preco * quantidade;
    vendas.push({
        produto: produto.nome,
        quantidade: quantidade,
        data: data,
        valor: valorTotal,
        custo: produto.custo * quantidade
    });
    atualizarFinanceiro();

    produto.quantidade -= quantidade;
    mostrarProdutos();

    let lista = document.getElementById("listaVendas");
    lista.innerHTML = "";
    vendas.forEach((venda) => {
        let item = document.createElement("p");
        item.textContent = `${venda.produto} - ${venda.quantidade} unidade(s) - R$ ${venda.valor.toFixed(2).replace(".", ",")} - ${formatarData(venda.data)}`;
        lista.appendChild(item);
    });
    document.getElementById("formVenda").reset();
});
document.getElementById("formRecebimento").addEventListener("submit", function (event) {
    event.preventDefault();
    let indice = document.getElementById("produtoRecebido").value;
    let quantidade = Number(document.getElementById("quantidadeRecebida").value);
    let data = document.getElementById("dataRecebimento").value;

    if (indice === "" || quantidade <= 0) {
        alert("Selecione um produto e informe uma quantidade válida.");
        return;
    }
    let produto = produtos[indice];
    produto.quantidade += quantidade;
    recebimentos.push({
        produto: produto.nome,
        quantidade: quantidade,
        data: data
    });
    mostrarProdutos();
    let lista = document.getElementById("listaRecebimentos");
    lista.innerHTML = "";
    recebimentos.forEach((recebimento) => {
        let item = document.createElement("p");
        item.textContent = `${recebimento.produto} - ${recebimento.quantidade} unidade(s) - ${formatarData(recebimento.data)}`;
        lista.appendChild(item);
    });
    document.getElementById("formRecebimento").reset();
});
//FIM movimentacoes
atualizarFinanceiro();

// ---------- Chave do Gemini (informada pelo usuário na tela inicial) ----------
// Guardada só no sessionStorage: não está no código e some ao fechar a aba.
// As funções de IA devem ler a chave sempre por chaveGemini().
function chaveGemini() {
    return sessionStorage.getItem("chaveGemini") || "";
}

function mostrarStatusChave(texto) {
    document.getElementById("statusChave").textContent = texto;
}

const campoChave = document.getElementById("chaveGemini");
campoChave.value = chaveGemini();

campoChave.addEventListener("input", function () {
    const chave = this.value.trim();
    if (chave) {
        sessionStorage.setItem("chaveGemini", chave);
        mostrarStatusChave("Chave informada (ainda não testada).");
    } else {
        sessionStorage.removeItem("chaveGemini");
        mostrarStatusChave("");
    }
});

document.getElementById("verChave").addEventListener("click", function () {
    const oculta = campoChave.type === "password";
    campoChave.type = oculta ? "text" : "password";
    this.textContent = oculta ? "Ocultar" : "Mostrar";
});

document.getElementById("limparChave").addEventListener("click", function () {
    sessionStorage.removeItem("chaveGemini");
    campoChave.value = "";
    mostrarStatusChave("Chave removida.");
});

// Teste: lista os modelos do Gemini. Se a chave for válida, a API responde com sucesso.
document.getElementById("testarChave").addEventListener("click", async function () {
    const chave = chaveGemini();
    if (!chave) {
        mostrarStatusChave("Cole a chave primeiro.");
        return;
    }
    mostrarStatusChave("Testando...");
    try {
        const resposta = await fetch("https://generativelanguage.googleapis.com/v1beta/models", {
            headers: { "x-goog-api-key": chave }
        });
        mostrarStatusChave(resposta.ok
            ? "Chave válida."
            : "Chave recusada (erro " + resposta.status + "). Confira se copiou inteira.");
    } catch (erro) {
        mostrarStatusChave("Não foi possível conectar. Verifique a internet.");
    }
});

// ---------- Função base para falar com o Gemini ----------
// Troque o modelo aqui se o Google mudar o nome.
const MODELO_GEMINI = "gemini-3.5-flash";

// texto: a pergunta/instrução.
// imagem (opcional): { tipo: "image/jpeg", base64: "..." } — será usada na nota fiscal.
// Devolve o texto da resposta. Em caso de erro, lança uma mensagem legível.
async function perguntarGemini(texto, imagem, comoJson) {
    const chave = chaveGemini();
    if (!chave) {
        throw new Error("Informe sua chave do Gemini na tela inicial.");
    }

    const partes = [{ text: texto }];
    if (imagem) {
        partes.push({ inline_data: { mime_type: imagem.tipo, data: imagem.base64 } });
    }

    const resposta = await fetch(
        "https://generativelanguage.googleapis.com/v1beta/models/" + MODELO_GEMINI + ":generateContent",
        {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                "x-goog-api-key": chave
            },
            body: JSON.stringify({
                contents: [{ parts: partes }],
                generationConfig: comoJson ? { responseMimeType: "application/json" } : {}
            })
        }
    );

    const dados = await resposta.json();
    if (!resposta.ok) {
        throw new Error((dados.error && dados.error.message) || "Erro " + resposta.status);
    }

    const partesResposta = (dados.candidates && dados.candidates[0] &&
        dados.candidates[0].content && dados.candidates[0].content.parts) || [];
    return partesResposta.map(function (p) { return p.text || ""; }).join("");
}


// ---------- COLETAR DADOS DA EMPRESA PARA A IA ----------

function coletarDadosEmpresa() {

    const campo = function (id) {
        const elemento = document.getElementById(id);
        return elemento ? elemento.value.trim() : "";
    };

    const valor = function (numero) {
        return Number(numero) || 0;
    };

    // Dados gerais
    const empresa = {
        nome: campo("nomeLoja"),
        tipo: campo("tipo") === "outro"
            ? campo("outroNegocio")
            : campo("tipo"),
        nicho: campo("nicho") === "outro"
            ? campo("outroNicho")
            : campo("nicho"),
        cidade: campo("cidade"),
        estado: campo("estado").toUpperCase(),
        bairro: campo("bairro"),
        investimentoInicial: lerValor("investInicial"),
        aportes: aportesInvestimento,
        socios: campo("donos") || campo("quantSocios"),
        funcionarios: campo("funcionariosPre") || campo("quantFuncionarios"),
        tempoFuncionamento: campo("tempoFuncionamento")
    };

    // Dados financeiros dos últimos seis meses
    const historicoFinanceiro = [];

    const agora = new Date();

    for (let i = 0; i < 6; i++) {
        const data = new Date(
            agora.getFullYear(),
            agora.getMonth() - i,
            1
        );

        const mes = chaveMes(data);
        const totais = totaisDoMes(mes);

        historicoFinanceiro.push({
            mes: mes,
            faturamento: totais.fat,
            custos: totais.cus,
            despesas: totais.desp,
            lucro: totais.lucro
        });
    }

    // Resumo financeiro atual
    const totaisAtuais = totaisDoMes(chaveMes(new Date()));
    const financeiro = {
        faturamento: totaisAtuais.fat,
        custos: totaisAtuais.cus,
        despesasDoMes: totaisAtuais.desp,
        lucro: totaisAtuais.lucro,

        contasPagas: contas
            .filter(c => c.status === "Pago")
            .reduce((total, c) => total + c.valor, 0),

        contasPendentes: contas
            .filter(c => c.status === "Não pago" || c.status === "Atrasado")
            .reduce((total, c) => total + c.valor, 0),

        quantidadeContasPendentes: contas
            .filter(c => c.status === "Não pago" || c.status === "Atrasado")
            .length,

        historico: historicoFinanceiro
    };

    // Produtos e estoque
    const estoque = {
        valorTotal: produtos.reduce(
            (total, p) => total + p.custo * p.quantidade, 0
        ),
        quantidadeTotal: produtos.reduce(
            (total, p) => total + p.quantidade, 0
        ),
        produtos: produtos.map(p => ({
            nome: p.nome,
            custo: p.custo,
            precoVenda: p.preco,
            quantidade: p.quantidade
        }))
    };

    // Fornecedores
    const dadosFornecedores = fornecedores.map(f => ({
        nome: f.nome,
        produto: f.produto,
        preco: f.preco,
        quantidadeMinima: f.quantidadeMinima,
        prazoEntrega: f.prazoEntrega,
        pagamento: f.pagamento
    }));

    // Movimentações
    const movimentacoes = {
        vendas: vendas.map(v => ({ ...v })),
        recebimentos: recebimentos.map(r => ({ ...r }))
    };
    const planejamentoGastos = categorias.map(c => ({
        nome: c.nome,
        valor: c.valor,
        data: c.data
    }));

    return {
        empresa: empresa,
        financeiro: financeiro,
        estoque: estoque,
        fornecedores: dadosFornecedores,
        movimentacoes: movimentacoes,
        planejamentoGastos: planejamentoGastos
    };
}

// PROMPT DA ANÁLISE FINANCEIRA 

const PROMPT_FINANCEIRO = `
Você é um analista financeiro especializado em pequenos negócios.

Analise os dados fornecidos da empresa.

REGRAS:
- Utilize somente os dados recebidos.
- Nunca invente valores ou informações.
- Se faltarem dados, informe isso claramente.
- Diferencie faturamento, custos, despesas e lucro.
- Considere como despesas pagas apenas as contas com status "Pago".
- Analise contas não pagas e atrasadas separadamente como compromissos financeiros.
- Nunca trate contas pendentes como dinheiro já desembolsado.
- Considere o estoque, os fornecedores e as contas pendentes.
- Não confunda valores previstos com valores efetivamente pagos.
- Os itens de planejamentoGastos representam gastos planejados, não despesas já realizadas.
- Compare os gastos planejados com as despesas pagas quando houver dados suficientes.
- Não some gastos planejados ao lucro ou às despesas realizadas.
- Explique os resultados em linguagem simples.
- Não apresente suposições como fatos.

ESTRUTURE A RESPOSTA EM:

1. SITUAÇÃO FINANCEIRA
Apresente um resumo da situação atual.

2. PONTOS POSITIVOS
Identifique aspectos favoráveis com base nos números disponíveis.

3. PONTOS DE ATENÇÃO
Identifique problemas como:
- Contas atrasadas ou próximas do vencimento.
- Lucro baixo ou prejuízo.
- Custos elevados em relação ao faturamento.
- Estoque parado ou com baixo giro, somente se houver dados suficientes.
- Dependência de fornecedores ou preços elevados, somente se houver dados para comparação.

Explique por que cada ponto merece atenção.
Não invente problemas quando os dados não permitirem identificá-los.

4. ESTOQUE E FORNECEDORES
Avalie os dados disponíveis sobre produtos, estoque e fornecedores.

5. SUGESTÕES
Apresente ações práticas para melhorar a gestão financeira.

6. DADOS AUSENTES
Informe quais informações importantes ainda não foram cadastradas.
Se a empresa não tiver vendas, despesas, produtos ou fornecedores cadastrados, informe isso claramente.
Não interprete valores zerados como prova de que a empresa está com problemas.
Não crie recomendações que dependam de informações que não foram fornecidas.

7.FORMATAÇÃO OBRIGATÓRIA:
- Não utilize Markdown.
- Não utilize #, ##, ###, **, __, *, --- ou outros símbolos de formatação.
- Não utilize títulos com hashtags.
- Escreva os títulos em letras maiúsculas, em linhas separadas.
- Separe os tópicos com quebras de linha.
- Use números para organizar listas.
- Não utilize asteriscos para destacar palavras.
- Entregue uma resposta limpa, organizada e fácil de ler.
- Não inclua blocos de código.`;


// ---------- EXECUTAR ANÁLISE FINANCEIRA ----------

async function analisarFinanceiro() {

    const status = document.getElementById("statusAnalise");
    const resultado = document.getElementById("pcResultado");
    const atencao = document.getElementById("atencao");

    status.textContent = "Analisando os dados da empresa...";
    resultado.textContent = "";
    atencao.textContent = "";

    if (!chaveGemini()) {
        status.textContent = "Informe sua chave do Gemini na tela inicial.";
        return;
    }

    try {
        const dados = coletarDadosEmpresa();

        const resposta = await perguntarGemini(
            PROMPT_FINANCEIRO +
            "\n\nDADOS DA EMPRESA:\n" +
            JSON.stringify(dados, null, 2)
        );

        resultado.textContent = resposta;
        status.textContent = "Análise concluída.";

    } catch (erro) {
        status.textContent = "Erro ao realizar a análise.";
        resultado.textContent = erro.message;
    }
}


function voltarInicio() {
    document.getElementById("telaDados").style.display = "none";
    document.getElementById("telaInicial").style.display = "";
}
