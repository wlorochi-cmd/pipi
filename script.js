let colaboradores = JSON.parse(localStorage.getItem('colaboradores')) || {};
let candidatos = JSON.parse(localStorage.getItem('candidatos')) || [];
let votos = JSON.parse(localStorage.getItem('votos_data')) || [];
let votantes = JSON.parse(localStorage.getItem('votantes')) || [];
let fiscais = JSON.parse(localStorage.getItem('fiscais')) || {};
let matriculaAtiva = "", votoEscolhido = null, fotoBase64 = "", acaoPendente = "", tipoImpressao = "";

function iniciarSistema(){
    const p = new URLSearchParams(window.location.search);
    if(p.has('admin')){
        if(sessionStorage.getItem('adminLogado')==='true'){ mostrar('tela-admin-res'); carregarResultados(); listarFiscais(); atualizarContadores(); atualizarDataHora(); setInterval(atualizarDataHora, 1000); }
        else mostrar('tela-login-admin');
    } else if(p.has('fiscal')) {
        mostrar('tela-login-fiscal');
    } else {
        setInterval(ouvirUrna, 1000);
    }
}

function atualizarContadores() {
    const total = Object.keys(colaboradores).length;
    const jaVotaram = votantes.length;
    if(document.getElementById('total-base')){
        document.getElementById('total-base').textContent = total;
        document.getElementById('total-votaram-dash').textContent = jaVotaram;
        document.getElementById('total-restante-dash').textContent = total - jaVotaram;
    }
}

function atualizarDataHora() {
    const agora = new Date();
    const diasSemana = ['Domingo', 'Segunda-feira', 'Terça-feira', 'Quarta-feira', 'Quinta-feira', 'Sexta-feira', 'Sábado'];
    const meses = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
    const diaSemana = diasSemana[agora.getDay()];
    const dia = agora.getDate();
    const mes = meses[agora.getMonth()];
    const ano = agora.getFullYear();
    const hora = agora.toLocaleTimeString('pt-BR');
    const dataHoraFormatada = `${diaSemana}, ${dia} de ${mes} de ${ano} - ${hora}`;
    const elemento = document.getElementById('data-hora-admin');
    if(elemento) elemento.textContent = dataHoraFormatada;
}

function getDataHoraFormatada() {
    const agora = new Date();
    const diasSemana = ['Domingo', 'Segunda-feira', 'Terça-feira', 'Quarta-feira', 'Quinta-feira', 'Sexta-feira', 'Sábado'];
    const meses = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
    const diaSemana = diasSemana[agora.getDay()];
    const dia = agora.getDate();
    const mes = meses[agora.getMonth()];
    const ano = agora.getFullYear();
    const hora = agora.toLocaleTimeString('pt-BR');
    return `${diaSemana}, ${dia} de ${mes} de ${ano} - ${hora}`;
}

function abrirModalEleitores() {
    const modal = document.getElementById('modal-eleitores');
    const corpo = document.getElementById('corpo-tabela-eleitores');
    corpo.innerHTML = "";
    
    const lista = Object.entries(colaboradores);
    if(lista.length === 0) {
        corpo.innerHTML = "<tr><td colspan='2' style='text-align:center'>Nenhum eleitor importado</td></tr>";
    } else {
        lista.forEach(([mat, nome]) => {
            corpo.innerHTML += `<tr><td>${mat}</td><td>${nome}</td></tr>`;
        });
    }
    modal.style.display = 'flex';
}

function abrirModalFiscais(){ document.getElementById('modal-fiscais').style.display='flex'; listarFiscais(); }
function fecharModalFiscais(){ document.getElementById('modal-fiscais').style.display='none'; }

function addFiscal(){
    const u = document.getElementById('cad-f-user').value.trim();
    const s = document.getElementById('cad-f-pass').value.trim();
    if(u && s){ fiscais[u] = s; localStorage.setItem('fiscais', JSON.stringify(fiscais)); document.getElementById('cad-f-user').value = ""; document.getElementById('cad-f-pass').value = ""; listarFiscais(); }
}

function excluirFiscal(user){
    if(confirm(`Deseja remover o acesso de ${user}?`)){ delete fiscais[user]; localStorage.setItem('fiscais', JSON.stringify(fiscais)); listarFiscais(); }
}

function listarFiscais(){
    const d = document.getElementById('lista-fiscais'); d.innerHTML = "";
    Object.keys(fiscais).forEach(u => { d.innerHTML += `<div class="item-fiscal"><span>👤 ${u}</span><button class="btn-del-fiscal" onclick="excluirFiscal('${u}')">X</button></div>`; });
}

function autenticarFiscal(){
    const u = document.getElementById('user-fiscal').value, s = document.getElementById('pass-fiscal').value;
    if(fiscais[u] && fiscais[u] === s){ 
        sessionStorage.setItem('fiscalAtivo', u);
        document.getElementById('nome-fiscal-ativo').textContent = "Operador: " + u; 
        mostrar('tela-fiscal-op'); 
    } else alert("Acesso negado!");
}

function logoutFiscal(){ sessionStorage.removeItem('fiscalAtivo'); location.reload(); }

function imprimir(tipo) {
    document.getElementById('print-data-hora').textContent = '';
    const titulo = document.querySelector('#area-impressao h1');
    titulo.innerHTML = `RELATÓRIO DE APURAÇÃO - CIPA UNIMED VITORIA 2026/2027<br>${getDataHoraFormatada()}`;
    let ranking = candidatos.map((c, i) => ({...c, qtd: votos.filter(v => v === i).length})).sort((a,b) => b.qtd - a.qtd);
    const corpoTabela = document.getElementById('print-tabela-corpo'); corpoTabela.innerHTML = "";
    ranking.forEach((c, i) => { corpoTabela.innerHTML += `<tr><td>${i+1}º</td><td>${c.nome}</td><td>${c.numero}</td><td>${c.qtd}</td></tr>`; });
    const areaVisual = document.getElementById('print-visual'); areaVisual.innerHTML = "";
    ranking.forEach(c => { areaVisual.innerHTML += `<div class="print-card"><img src="${c.foto}"><br><b>${c.nome}</b><br>${c.qtd} Votos</div>`; });
    document.getElementById('p-bra').textContent = votos.filter(v => v === 'B').length;
    document.getElementById('p-nul').textContent = votos.filter(v => v === 'N').length;
    document.getElementById('p-total').textContent = votantes.length;
    if(tipo === 'tabela') document.body.classList.add('modo-tabela'); else document.body.classList.remove('modo-tabela');
    window.print();
}

function buscarColaborador(){
    const m = document.getElementById('mat-fiscal').value.trim();
    const d = document.getElementById('display-colaborador'), b = document.getElementById('btn-liberar');
    if(!m) { d.textContent = ""; b.style.display = "none"; return; }
    const jaVotou = votantes.some(v => v.matricula === m || (typeof v === 'string' && v === m));
    if(jaVotou){ d.textContent="❌ JÁ VOTOU"; d.style.color="red"; b.style.display="none"; }
    else if(colaboradores[m]){ d.textContent="👤 " + colaboradores[m]; d.style.color="green"; b.style.display="block"; }
    else { d.textContent="❓ NÃO LOCALIZADO"; d.style.color="orange"; b.style.display="none"; }
}

function liberar(){
    const mat = document.getElementById('mat-fiscal').value.trim();
    const fiscal = sessionStorage.getItem('fiscalAtivo') || "Desconhecido";
    localStorage.setItem("liberado", JSON.stringify({ matricula: mat, fiscal: fiscal }));
    document.getElementById('display-colaborador').innerHTML = "<span style='color:green'>LIBERADO!</span>";
    setTimeout(()=>{ document.getElementById('mat-fiscal').value = ""; document.getElementById('display-colaborador').textContent = ""; document.getElementById('btn-liberar').style.display = 'none'; }, 1000);
}

function ouvirUrna(){
    const libData = localStorage.getItem("liberado");
    if(libData && !matriculaAtiva){
        const info = JSON.parse(libData);
        const jaVotou = votantes.some(v => v.matricula === info.matricula);
        if(jaVotou) { localStorage.removeItem("liberado"); return; }
        matriculaAtiva = info.matricula;
        document.getElementById('nome-eleitor-entrada').textContent = colaboradores[info.matricula] || info.matricula; 
        mostrar('tela-entrada-confirm');
    }
}

function registrarVoto(){
    const libData = JSON.parse(localStorage.getItem("liberado"));
    const novoVotante = {
        matricula: matriculaAtiva,
        nome: colaboradores[matriculaAtiva] || "N/A",
        fiscal: libData ? libData.fiscal : "N/A",
        data: new Date().toLocaleString('pt-BR')
    };
    votos.push(votoEscolhido); 
    votantes.push(novoVotante);
    localStorage.setItem('votos_data', JSON.stringify(votos)); 
    localStorage.setItem('votantes', JSON.stringify(votantes));
    localStorage.removeItem("liberado"); 
    document.getElementById('somUrna').play();
    mostrar('tela-fim');
    setTimeout(()=>{ location.reload(); }, 3000);
}

function exportarVotantes(){
    if(votantes.length === 0) return alert("Nenhum voto registrado.");
    let csv = "\ufeffMatricula;Nome;Fiscal que Liberou;Data/Hora\n";
    votantes.forEach(v => {
        const m = v.matricula || v;
        const n = v.nome || colaboradores[m] || "N/A";
        const f = v.fiscal || "N/A";
        const d = v.data || "N/A";
        csv += `${m};${n};${f};${d}\n`;
    });
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = "lista_votantes_cipa.csv";
    link.click();
}

function autenticarAdmin(){
    if(document.getElementById('senha-admin').value === "admin1234"){ sessionStorage.setItem('adminLogado','true'); location.reload(); }
    else alert("Incorreta");
}
function logoutAdmin(){ sessionStorage.clear(); window.location.href = window.location.pathname; }

function salvarNovoColab(){
    const m = document.getElementById('new-mat').value.trim(), n = document.getElementById('new-nome').value.trim();
    if(m && n){ colaboradores[m] = n; localStorage.setItem('colaboradores', JSON.stringify(colaboradores)); fecharModalColab(); document.getElementById('mat-fiscal').value = m; buscarColaborador(); atualizarContadores(); }
}
function abrirModalColab(){ document.getElementById('modal-colab').style.display = 'flex'; }
function fecharModalColab(){ document.getElementById('modal-colab').style.display = 'none'; }

function salvarCandidato(){
    const num = document.getElementById('c-num').value.trim();
    const nome = document.getElementById('c-nome').value.trim();
    const fotoInput = document.getElementById('c-foto');

    if(num === "" || nome === "" || !fotoInput.files[0]){
        alert("Preencha todos os campos e selecione a foto!");
        return;
    }

    const existe = candidatos.some(c => String(c.numero) === String(num));
    if(existe){
        alert("ERRO: Já existe um candidato com o número " + num);
        return;
    }

    const reader = new FileReader();
    reader.onload = () => {
        candidatos.push({ numero: num, nome: nome, foto: reader.result });
        localStorage.setItem('candidatos', JSON.stringify(candidatos));
        location.reload();
    };
    reader.readAsDataURL(fotoInput.files[0]);
}

function importarCSV(input){
    const r = new FileReader(); r.onload = (e) => { 
        e.target.result.split('\n').forEach(l => { 
            const p = l.split(';'); 
            if(p[0] && p[0].trim() !== "" && p[0].trim().toLowerCase() !== "matricula") {
                colaboradores[p[0].trim()] = p[1]?.trim(); 
            }
        }); 
        localStorage.setItem('colaboradores', JSON.stringify(colaboradores)); 
        atualizarContadores();
        alert("Importado com sucesso!"); 
    }; 
    r.readAsText(input.files[0]);
}

function carregarResultados(){
    const grid = document.getElementById('grid-resultados'); grid.innerHTML = "";
    candidatos.forEach((c, i) => { grid.innerHTML += `<div class="card"><img src="${c.foto}"><b>${c.nome}</b><br>${votos.filter(v => v === i).length} Votos</div>`; });
}


function abrirModalSeguranca(tipo){ 
    acaoPendente = tipo; 
    document.getElementById('msg-seguranca').textContent = (tipo === 'tudo') ? "ATENÇÃO: Isso apagará TODOS os dados!" : "Isso apagará apenas os votos.";
    document.getElementById('modal-seguranca').style.display = 'flex'; 
}
function fecharModalSeguranca(){ document.getElementById('modal-seguranca').style.display = 'none'; }

function confirmarAcaoSeguranca(){
    if(document.getElementById('senha-seguranca').value === "admin1234"){
        if(acaoPendente === 'tudo'){ localStorage.clear(); } else { localStorage.setItem('votos_data', "[]"); localStorage.setItem('votantes', "[]"); } 
        location.reload();
    } else { alert("Senha incorreta!"); }
}

function irParaVotacao() { renderizarUrna(); mostrar('tela-votacao'); }
function renderizarUrna(){
    const g = document.getElementById('grid-fotos'); g.innerHTML = "";
    candidatos.forEach((c, i) => { g.innerHTML += `<div class="card" onclick="revisarVoto(${i})"><img src="${c.foto}"><b>${c.numero}</b><br>${c.nome}</div>`; });
}
function revisarVoto(idx){
    votoEscolhido = idx; const cx = document.getElementById('caixa-revisao');
    if(idx==='branco'){ votoEscolhido='B'; cx.innerHTML="<h2 style='font-size:40px;'>BRANCO</h2>"; } else if(idx==='nulo'){ votoEscolhido='N'; cx.innerHTML="<h2 style='font-size:40px;'>NULO</h2>"; }
    else { const c = candidatos[idx]; cx.innerHTML=`<img src="${c.foto}" style="width:200px; height:200px; border-radius:50%; object-fit:cover; border:3px solid var(--unimed-verde);"><br><b style='font-size:24px;'>${c.nome}</b>`; }
    mostrar('tela-revisao');
}
function cancelarVotoEleitor() { localStorage.removeItem("liberado"); location.reload(); }
function mostrar(id) { document.querySelectorAll('section').forEach(s => s.style.display='none'); document.getElementById(id).style.display='flex'; }

function abrirModalUnidade(tipo) {
    tipoImpressao = tipo;
    document.getElementById('modal-unidade').style.display = 'flex';
}

function fecharModalUnidade() {
    document.getElementById('modal-unidade').style.display = 'none';
    document.getElementById('unidade-input').value = '';
}

function imprimirComUnidade() {
    const unidade = document.getElementById('unidade-input').value.trim();
    if (!unidade) {
        alert("Digite a unidade!");
        return;
    }
    document.getElementById('print-header-info').innerHTML = `<strong style="font-size: 18px;">Unidade: ${unidade}</strong>`;
    document.getElementById('print-data-hora').textContent = '';
    imprimir(tipoImpressao);
    fecharModalUnidade();
}
