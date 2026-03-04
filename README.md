# 💊 Bot Assistente de Saúde (WhatsApp)

Um assistente virtual automatizado construído em **Node.js** para gerenciar e lembrar usuários de seus horários de medicação através do WhatsApp. 

Este projeto foi desenvolvido com foco em escalabilidade e organização, utilizando banco de dados para persistência, tarefas assíncronas para agendamento e uma máquina de estados para gerenciar o fluxo de conversas.

## 🚀 Funcionalidades Principais

* **Multi-usuário:** O bot atende e cadastra múltiplos números simultaneamente, garantindo que as conversas e alarmes nunca se misturem.
* **Agendamento Dinâmico:** Utiliza `node-cron` para monitorar o relógio a cada minuto e disparar alertas personalizados baseados nos dados salvos no banco.
* **Máquina de Estados:** Gerencia o fluxo da conversa (Menu, Cadastro, Confirmação, Adiar) sem perder o contexto do usuário.
* **Segurança (Feature Flag):** Implementação de "palavra mágica" para evitar cadastros indesejados e garantir privacidade.
* **Persistência de Dados:** Integração com **SQLite** para armazenamento local e seguro de remédios, horários e estados.

## 🛠️ Tecnologias Utilizadas

* **Node.js**
* **whatsapp-web.js:** Biblioteca para automação do WhatsApp Web.
* **SQLite / sqlite3:** Banco de dados relacional para persistência local.
* **node-cron:** Motor para agendamento de tarefas.
* **dotenv:** Gerenciamento de variáveis de ambiente para proteção de dados sensíveis.
* **qrcode-terminal:** Autenticação via terminal.

## ⚙️ Pré-requisitos

* [Node.js](https://nodejs.org/) instalado.
* Um número de WhatsApp disponível para o bot.

## 📦 Instalação e Uso

1. **Clone o repositório:**
   ```bash
   git clone [https://github.com/SEU_USUARIO/NOME_DO_PROJETO.git](https://github.com/SEU_USUARIO/NOME_DO_PROJETO.git)
   cd NOME_DO_PROJETO
2. **Instale as dependências:**
npm install

3. **Configure o arquivo .env:**
Crie um arquivo .env na raiz e adicione seus números de teste:
SEUNUMERO=5511999999999@c.us

4. **Inicie o robô:**
node index.js
Escaneie o QR Code que aparecerá no seu terminal.

**📱 Fluxo do Usuário**
Envie a frase de ativação: quero cadastrar meus remedios.
Siga as instruções para cadastrar o nome do remédio e o horário (ex: 14:30).
No horário marcado, o bot enviará o alerta com opções de:
1 (Sim): Confirmar que tomou.
2 (Adiar): Definir um novo lembrete em minutos.
3 (Tomar à noite): Reagendar para o período noturno.

Projeto desenvolvido como parte do meu aprendizado em Engenharia de Software e Desenvolvimento Full Stack.
