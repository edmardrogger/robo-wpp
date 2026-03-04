// 1. Importando as ferramentas que baixamos
require('dotenv').config(); // Isso destranca o cofre!
const { Client, LocalAuth } = require('whatsapp-web.js');
const qrcode = require('qrcode-terminal');
const cron = require('node-cron');
const { iniciarBanco } = require('./database.js');

// 2. Criando o nosso "Robô" (Cliente)
// O LocalAuth serve para salvar a sua sessão. Assim, você só escaneia o QR Code na primeira vez!
const client = new Client({
    authStrategy: new LocalAuth()
});

// 3. O que fazer quando o WhatsApp pedir o QR Code?
client.on('qr', (qr) => {
    console.log('Escaneie este QR Code com o seu WhatsApp:');
    // Essa linha desenha o QR Code no seu terminal
    qrcode.generate(qr, { small: true });
});

// 4. O que fazer quando conectar com sucesso?
client.on('ready', () => {
    console.log('Tudo certo! Robô conectado e pronto para uso! 🤖');

    // O Motor Inteligente - Roda a cada 1 minuto exato (* * * * *)
    cron.schedule('* * * * *', async () => {
        
        // 1. Que horas são agora no computador?
        const agora = new Date();
        // O padStart(2, '0') garante que "9" horas vire "09", para bater com o que o usuário digitou
        const hora = String(agora.getHours()).padStart(2, '0');
        const minuto = String(agora.getMinutes()).padStart(2, '0');
        const horaAtual = `${hora}:${minuto}`; 

        console.log(`[Vigia] Olhando o relógio... Agora são ${horaAtual}`);

        try {
            // 2. Procura no banco TODO MUNDO que tem remédio marcado para essa exata hora
            const usuariosParaLembrar = await global.db.all('SELECT * FROM usuarios WHERE horario_remedio = ?', [horaAtual]);

            // 3. Se ele não achar ninguém, não faz nada. Se achar, ele envia as mensagens!
            if (usuariosParaLembrar.length > 0) {
                console.log(`🔔 Encontrei ${usuariosParaLembrar.length} pessoa(s) para lembrar agora!`);

                for (const usuario of usuariosParaLembrar) {
                    const mensagem = `💊 *Hora do ${usuario.nome_remedio}*\n\n🤔 Já tomou?\n\n📝 *Responda:*\n1️⃣ Sim\n2️⃣ Adiar\n3️⃣ Tomar à noite`;
                    
                    client.sendMessage(usuario.id_telefone, mensagem);
                    console.log(`Mensagem enviada para ${usuario.id_telefone}`);
                }
            }
        } catch (erro) {
            console.error('Erro ao buscar alarmes no banco:', erro);
        }
    });
});

// 5. Função principal para arrancar tudo pela ordem certa
async function iniciarRobo() {
    // 1. Inicia a Base de Dados primeiro
    global.db = await iniciarBanco(); 
    
    // 2. Só depois liga o robô do WhatsApp
    client.initialize();
}

iniciarRobo();

// 6. Ensinando o robô a ouvir e responder (Versão 2.0 - Cadastro Dinâmico)
client.on('message', async (msg) => {
    
    // --- TRAVA 1: IGNORAR MENSAGENS ANTIGAS ---
    // Pega o horário atual e o horário da mensagem (em segundos)
    const agoraUnix = Math.floor(Date.now() / 1000);
    if (agoraUnix - msg.timestamp > 15) {
        console.log(`⏳ Ignorando mensagem antiga de ${msg.from}`);
        return; 
    }

    // Trava de segurança contra grupos e status
    if (msg.from.includes('@g.us') || msg.from === 'status@broadcast') return;

    const idUsuario = msg.from;
   
    // --- TRATAMENTO INTELIGENTE DO TEXTO ---
    // 1. Transforma em minúsculo
    // 2. Remove espaços extras (trim)
    // 3. Remove acentos (normalize)
    const textoMensagem = msg.body
        .toLowerCase()
        .trim()
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "");

    // 1. SELECT: Procura o usuário no banco de dados
    let usuario = await global.db.get('SELECT * FROM usuarios WHERE id_telefone = ?', [idUsuario]);

    // 2. INSERT: O PRIMEIRO CONTATO (A pessoa nunca falou com o bot)
    if (!usuario) {
        
        // --- A SUA FEATURE FLAG (O INTERRUPTOR) ---
        const exigirPalavraChave = true; 
        const palavraMagica = 'quero cadastrar meus remedios';

        if (exigirPalavraChave === true) {
            if (textoMensagem !== palavraMagicaOculta) {
                // Se você quiser que o robô ensine a frase, 
                // aqui você escreve com acentos e tudo mais!
                // await msg.reply('Ei! Digite: "Quero cadastrar meus remédios" para começar.');
                return; 
            }
        }

        // Se o interruptor for 'false', OU se a pessoa digitou a frase certa, ele cai aqui e cadastra!
        await global.db.run('INSERT INTO usuarios (id_telefone, estado, opcao_temporaria, nome_remedio, horario_remedio) VALUES (?, ?, ?, ?, ?)', [idUsuario, 'AGUARDANDO_NOME_REMEDIO', '', '', '']);
        
        await msg.reply('✅ Cadastro iniciado com sucesso!\n\nPara começarmos, qual é o *nome do remédio* que você deseja cadastrar?');
        return; 
    }

    // Pega as informações do banco para podermos usar no texto!
    const estadoAtual = usuario.estado;
    const opcaoSelecionada = usuario.opcao_temporaria;
    const nomeRemedio = usuario.nome_remedio;
    const horarioRemedio = usuario.horario_remedio;

    console.log(`[${estadoAtual}] ${idUsuario}: ${msg.body}`);

    // ==========================================
    // A ENTREVISTA DE CADASTRO
    // ==========================================

    if (estadoAtual === 'AGUARDANDO_NOME_REMEDIO') {
        const nomeDigitado = msg.body; 
        
        await global.db.run('UPDATE usuarios SET estado = ?, nome_remedio = ? WHERE id_telefone = ?', ['AGUARDANDO_HORARIO', nomeDigitado, idUsuario]);
        
        await msg.reply(`Entendido! Remédio: *${nomeDigitado}*.\n\nAgora, em qual *horário* você toma ele todos os dias?\n👉 Responda no formato: 14:30, 08:00, etc.`);
        return;
    }

    if (estadoAtual === 'AGUARDANDO_HORARIO') {
        const horarioDigitado = msg.body; 
        
        await global.db.run('UPDATE usuarios SET estado = ?, horario_remedio = ? WHERE id_telefone = ?', ['MENU', horarioDigitado, idUsuario]);
        
        await msg.reply(`✅ Tudo pronto!\nO *${nomeRemedio}* foi agendado para as *${horarioDigitado}*.\n\nTodos os dias nesse horário eu vou te mandar uma mensagem!\n\n*(💡 Dica de Dev: Digite a palavra "teste" agora para simularmos o alarme tocando)*`);
        return;
    }

    // ==========================================
    // O FLUXO DE ALARME (MENU E CONFIRMAÇÕES)
    // ==========================================

    if (estadoAtual === 'MENU') {
        
        if (textoMensagem === 'teste') {
            await msg.reply(`💊 *Hora do ${nomeRemedio}*\n\n🤔 Já tomou?\n\n📝 *Responda:*\n1️⃣ Sim\n2️⃣ Adiar (diga os minutos)\n3️⃣ Tomar à noite`);
            return;
        }

        if (textoMensagem === '1') {
            await global.db.run('UPDATE usuarios SET estado = ?, opcao_temporaria = ? WHERE id_telefone = ?', ['CONFIRMACAO', '1', idUsuario]);
            await msg.reply('Você escolheu: *1️⃣ Sim (Já tomei)*.\n\n👉 Digite *sim* para confirmar ou *cancelar*.');
        } 
        else if (textoMensagem === '2') {
            await global.db.run('UPDATE usuarios SET estado = ?, opcao_temporaria = ? WHERE id_telefone = ?', ['CONFIRMACAO', '2', idUsuario]);
            await msg.reply('Você escolheu: *2️⃣ Adiar*.\n\n👉 Digite *sim* para confirmar ou *cancelar*.');
        } 
        else if (textoMensagem === '3') {
            await global.db.run('UPDATE usuarios SET estado = ?, opcao_temporaria = ? WHERE id_telefone = ?', ['CONFIRMACAO', '3', idUsuario]);
            await msg.reply('Você escolheu: *3️⃣ Tomar à noite*.\n\n👉 Digite *sim* para confirmar ou *cancelar*.');
        }
        return;
    }

    // --- ESTADO: CONFIRMAÇÃO ---
    if (estadoAtual === 'CONFIRMACAO') {
        if (textoMensagem === 'cancelar') {
            await global.db.run('UPDATE usuarios SET estado = ?, opcao_temporaria = ? WHERE id_telefone = ?', ['MENU', '', idUsuario]);
            await msg.reply('❌ Ação cancelada. O que você deseja fazer agora?\n1️⃣ Sim\n2️⃣ Adiar\n3️⃣ Tomar à noite');
        } 
        else if (textoMensagem === 'sim') {
            if (opcaoSelecionada === '1') {
                await msg.reply('✅ Ótimo! Registrei que você tomou. <3');
                await global.db.run('UPDATE usuarios SET estado = ? WHERE id_telefone = ?', ['MENU', idUsuario]);
            } 
            else if (opcaoSelecionada === '3') {
                await msg.reply('🌙 Combinado! Desativei o alarme de agora e te lembro à noite.');
                await global.db.run('UPDATE usuarios SET estado = ? WHERE id_telefone = ?', ['MENU', idUsuario]);
            } 
            else if (opcaoSelecionada === '2') {
                await msg.reply('⏰ Por quantos minutos quer adiar?\n💡 Ex: 30, 60, 120...');
                await global.db.run('UPDATE usuarios SET estado = ? WHERE id_telefone = ?', ['MINUTOS', idUsuario]);
            }
        } 
        else {
            await msg.reply('⚠️ Não entendi. Digite *sim* para prosseguir ou *cancelar*.');
        }
        return;
    }

    // --- ESTADO: AGUARDANDO MINUTOS ---
    if (estadoAtual === 'MINUTOS') {
        const minutosAdiados = parseInt(textoMensagem);

        if (!isNaN(minutosAdiados)) {
            await msg.reply(`✅ Ok! Te lembro de novo em ${minutosAdiados} minutos.`);
            await global.db.run('UPDATE usuarios SET estado = ?, opcao_temporaria = ? WHERE id_telefone = ?', ['MENU', '', idUsuario]);

            const tempoEmMilissegundos = minutosAdiados * 60 * 1000;
            
            setTimeout(() => {
                client.sendMessage(idUsuario, `⏰ Passaram-se os minutos! Já tomou o *${nomeRemedio}*?\n\n1️⃣ Sim\n2️⃣ Adiar novamente\n3️⃣ Tomar à noite`);
            }, tempoEmMilissegundos);

        } else {
            await msg.reply('❌ Por favor, digite apenas números. Ex: 30');
        }
        return;
    }
});