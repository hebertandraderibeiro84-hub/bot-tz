const {
  Client,
  GatewayIntentBits,
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  StringSelectMenuBuilder,
  ComponentType,
  EmbedBuilder,
  PermissionsBitField,
  ChannelType,
} = require("discord.js");
const fs = require('fs');

const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.MessageContent,
    GatewayIntentBits.GuildMembers,
  ],
});

const configs = new Map();
const criadorCargo = "CREATOR SIMULADOR";
const cargoId = "1473006355693699266";
const torneios = new Map();
const tabelas = new Map();

// Arquivo para salvar o ranking
const RANKING_FILE = './ranking.json';
let ranking = {};

// Carregar ranking do arquivo
try {
  if (fs.existsSync(RANKING_FILE)) {
    ranking = JSON.parse(fs.readFileSync(RANKING_FILE, 'utf8'));
  }
} catch (error) {
  console.error('Erro ao carregar ranking:', error);
}

// Função para salvar ranking
function salvarRanking() {
  try {
    fs.writeFileSync(RANKING_FILE, JSON.stringify(ranking, null, 2));
  } catch (error) {
    console.error('Erro ao salvar ranking:', error);
  }
}

// Função para adicionar vitória
function adicionarVitoria(playerId, playerTag, is2v2 = false, parceiroId = null) {
  if (!ranking[playerId]) {
    ranking[playerId] = { id: playerId, tag: playerTag, vitorias: 0 };
  }
  ranking[playerId].vitorias++;
  ranking[playerId].tag = playerTag;
  
  if (is2v2 && parceiroId) {
    if (!ranking[parceiroId]) {
      ranking[parceiroId] = { id: parceiroId, tag: `<@${parceiroId}>`, vitorias: 0 };
    }
    ranking[parceiroId].vitorias++;
  }
  
  salvarRanking();
}

// Função para gerar embed do ranking
function getRankingEmbed() {
  const top3 = Object.values(ranking)
    .sort((a, b) => b.vitorias - a.vitorias)
    .slice(0, 3);

  const embed = new EmbedBuilder()
    .setColor(0x00FFFF)
    .setTitle('<a:amarelo:1473013943533437175>  **RANKING <a:amarelo:1473013943533437175>  **SIMULADOR TZ | WarriosKick**')
    .setDescription('Top 3 jogadores com mais vitórias em simuladores')
    .setTimestamp();

  if (top3.length === 0) {
    embed.addFields({ name: 'Nenhum vencedor ainda', value: 'Os primeiros campeões aparecerão aqui!' });
  } else {
    const medals = ['🥇', '🥈', '🥉'];
    top3.forEach((player, index) => {
      embed.addFields({
        name: `${medals[index]} ${index + 1}º Lugar`,
        value: `<@${player.id}> - **${player.vitorias}** vitória${player.vitorias !== 1 ? 's' : ''}`,
        inline: false
      });
    });
  }

  return embed;
}

const EMOJIS = {
  BLOCK_DASH: "<:emoji_33:1473861901732810964>",
  RUSH_HOUR: "<:emoji_32:1473861395840762018>",
  LASER: "<:emoji_34:1473861944279830629>",
  SOCO: "<:emoji_37:1473862649455579258>",
  RASTEIRA: "<:emoji_36:1473862549588934757>",
  VS: "<:emoji_31:1473861085927837827>"
};

client.once("ready", () => {
  console.log(`✅ Logado como ${client.user.tag}`);
});

client.on("messageCreate", async (message) => {
  if (message.author.bot) return;
  
  if (message.content.toLowerCase() === '!ranking simulador') {
    const embed = getRankingEmbed();
    
    const atualizarBtn = new ButtonBuilder()
      .setCustomId('atualizar_ranking')
      .setLabel('🔄 ATUALIZAR RANKING')
      .setStyle(ButtonStyle.Primary);

    const row = new ActionRowBuilder().addComponents(atualizarBtn);

    await message.channel.send({
      embeds: [embed],
      components: [row]
    });
  }
});

client.on("interactionCreate", async (interaction) => {
  if (interaction.isButton() && interaction.customId === 'atualizar_ranking') {
    if (!interaction.member.roles.cache.has(cargoId)) {
      return interaction.reply({ content: "❌ Você não tem permissão para atualizar o ranking.", ephemeral: true });
    }

    await interaction.deferUpdate();
    
    const embed = getRankingEmbed();
    
    await interaction.message.edit({
      embeds: [embed],
      components: [new ActionRowBuilder().addComponents(
        new ButtonBuilder()
          .setCustomId('atualizar_ranking')
          .setLabel('🔄 ATUALIZAR RANKING')
          .setStyle(ButtonStyle.Primary)
      )]
    });
  }

  if (interaction.isChatInputCommand() && interaction.commandName === "simulador") {
    if (!interaction.member.roles.cache.has(cargoId)) {
      return interaction.reply({ content: "❌ Você não tem permissão para criar simulador.", ephemeral: true });
    }

    configs.set(interaction.user.id, { dono: interaction.user.id });  

    const versao = new StringSelectMenuBuilder()  
      .setCustomId("versao").setPlaceholder("🎮 Versão")  
      .addOptions(  
        { label: "StumbleGuys", value: "StumbleGuys" },  
        { label: "StumbleBeast", value: "StumbleBeast" }  
      );  

    const mapa = new StringSelectMenuBuilder()  
      .setCustomId("mapa").setPlaceholder("🗺️ Mapa")  
      .addOptions(  
        { label: "Block Dash", value: "Block Dash" },  
        { label: "Rush Hour", value: "Rush Hour" },  
        { label: "Lava Land", value: "Lava Land" },  
        { label: "Laser Tracer", value: "Laser Tracer" }  
      );  

    const modo = new StringSelectMenuBuilder()  
      .setCustomId("modo").setPlaceholder("⚔️ Modo / Vagas")  
      .addOptions(  
        { label: "1v1 - 4 vagas", value: "1v1_4" },  
        { label: "1v1 - 8 vagas", value: "1v1_8" },  
        { label: "1v1 - 16 vagas", value: "1v1_16" },  
        { label: "1v1 - 32 vagas", value: "1v1_32" },  
        { label: "2v2 - 4 vagas", value: "2v2_4" },  
        { label: "2v2 - 8 vagas", value: "2v2_8" },  
        { label: "2v2 - 16 vagas", value: "2v2_16" }  
      );  

    const emote = new StringSelectMenuBuilder()  
      .setCustomId("emote").setPlaceholder("🎭 Emotes")  
      .setMinValues(1).setMaxValues(6)  
      .addOptions(  
        { label: "Sem emote", value: "Sem emote" },  
        { label: "Soco", value: "Soco" },  
        { label: "Banana", value: "Banana" },  
        { label: "Rasteira", value: "Rasteira" },  
        { label: "Espátula", value: "🪚" },  
        { label: "Tetris", value: "Tetris" }  
      );  

    const criar = new ButtonBuilder()  
      .setCustomId("criar").setLabel("🎮 CRIAR SIMULADOR").setStyle(ButtonStyle.Success);  

    await interaction.reply({  
      content: "🎮 CONFIGURAR SIMULADOR",  
      components: [  
        new ActionRowBuilder().addComponents(versao),  
        new ActionRowBuilder().addComponents(mapa),  
        new ActionRowBuilder().addComponents(modo),  
        new ActionRowBuilder().addComponents(emote),  
        new ActionRowBuilder().addComponents(criar),  
      ],  
      ephemeral: true,  
    });
  }

  if (interaction.isStringSelectMenu()) {
    const cfg = configs.get(interaction.user.id);
    if (!cfg) return;

    if (interaction.customId === "modo") {  
      const [modo, vagas] = interaction.values[0].split("_");  
      cfg.modo = modo;  
      cfg.vagas = Number(vagas);  
    } else {  
      cfg[interaction.customId] = interaction.values[0];  
    }  

    await interaction.deferUpdate();
  }

  if (interaction.isButton() && interaction.customId === "criar") {
    const cfg = configs.get(interaction.user.id);
    if (!cfg) return;

    if (!interaction.member.roles.cache.has(cargoId)) {  
      return interaction.reply({ content: "❌ Você não tem permissão para criar simulador.", ephemeral: true });  
    }  

    if (!cfg.versao || !cfg.mapa || !cfg.modo || !cfg.vagas || !cfg.emote) {  
      return interaction.reply({ content: "❌ Preencha tudo.", ephemeral: true });  
    }  

    await interaction.reply({   
      content: "✅ Simulador criado! Verifique o canal.",   
      ephemeral: true   
    });  

    await criarSimulador(interaction.channel, cfg, interaction.user.id);  
    configs.delete(interaction.user.id);
  }

  if (interaction.isButton() && interaction.customId.startsWith("gerar_")) {
    const torneioId = interaction.customId.replace("gerar_", "");
    const torneio = torneios.get(torneioId);

    if (!torneio) {  
      return interaction.reply({ content: "❌ Torneio não encontrado.", ephemeral: true });  
    }  
    
    if (!interaction.member.roles.cache.has(cargoId)) {  
      return interaction.reply({ content: "❌ Você não tem permissão.", ephemeral: true });  
    }  

    await interaction.deferReply({ ephemeral: true });  
    
    try {  
      if (torneio.mensagemOriginal && torneio.mensagemOriginal.editable) {  
        await torneio.mensagemOriginal.edit({ components: [] });  
      }  
        
      await interaction.editReply({ content: "🔄 Gerando confrontos..." });  
        
      await gerarConfrontos(torneioId);  
        
      await interaction.editReply({ content: "✅ Confrontos gerados! Tabela criada no canal." });  
    } catch (error) {  
      console.error("❌ ERRO ao gerar confrontos:", error);  
      await interaction.editReply({ content: "❌ Erro ao gerar confrontos. Verifique permissões do bot." });  
    }
  }

  if (interaction.isButton() && (interaction.customId.startsWith("win1_") || interaction.customId.startsWith("win2_"))) {
    if (interaction.replied || interaction.deferred) {
      return;
    }

    if (!interaction.member.roles.cache.has(cargoId)) {  
      try {  
        return interaction.reply({ content: "❌ Você não tem permissão para definir vencedor.", ephemeral: true });  
      } catch (err) {  
        return;  
      }  
    }  

    const [tipo, torneioId, confrontoIdx] = interaction.customId.split("_");  
    const torneio = torneios.get(torneioId);  
    
    if (!torneio) {  
      try {  
        return interaction.reply({ content: "❌ Torneio não encontrado.", ephemeral: true });  
      } catch (err) {  
        return;  
      }  
    }  

    const confronto = torneio.confrontos[parseInt(confrontoIdx)];  
    if (!confronto) {  
      try {  
        return interaction.reply({ content: "❌ Confronto não encontrado.", ephemeral: true });  
      } catch (err) {  
        return;  
      }  
    }  

    if (confronto.vencedor) {  
      try {  
        return interaction.reply({   
          content: "⚠️ Este confronto já tem um vencedor definido!",   
          ephemeral: true   
        });  
      } catch (err) {  
        return;  
      }  
    }  

    const vencedor = tipo === "win1" ? confronto.participante1 : confronto.participante2;  
    confronto.vencedor = vencedor;

    // Contar quantos confrontos já foram concluídos
    const confrontosConcluidos = torneio.confrontos.filter(c => c.vencedor).length;
    const totalConfrontos = torneio.confrontos.length;

    // Formatar nome do vencedor
    let nomeVencedor = "";
    if (torneio.modo.startsWith("2v2")) {
      nomeVencedor = `${formatarTime(vencedor, true)}`;
    } else {
      nomeVencedor = `<@${vencedor[0]}>`;
    }

    // Enviar mensagem de progresso
    await interaction.channel.send(`🏆 ${nomeVencedor} avançou para a próxima fase! (${confrontosConcluidos}/${totalConfrontos} confrontos concluídos)`);

    try {  
      await interaction.deferReply({ ephemeral: true });  
        
      try {  
        const canal = await interaction.guild.channels.fetch(confronto.canalId).catch(() => null);  
        if (canal) {  
          await canal.delete();  
        }  
      } catch (err) {  
        console.log("Canal já foi deletado ou não encontrado");  
      }  

      // Verificar se todos os confrontos foram concluídos
      const todosComWin = torneio.confrontos.every(c => c.vencedor);  
      if (todosComWin) {  
        await avancarFase(torneioId);  
      }  

      await interaction.editReply({ content: "✅ Vencedor definido! Canal fechado." });  
        
    } catch (error) {  
      console.error("❌ ERRO ao processar win:", error);  
        
      if (!interaction.replied && !interaction.deferred) {  
        try {  
          await interaction.reply({   
            content: "❌ Erro ao processar. Tente novamente.",   
            ephemeral: true   
          });  
        } catch (err) {  
          // Ignora se já respondeu  
        }  
      } else if (interaction.deferred) {  
        try {  
          await interaction.editReply({   
            content: "❌ Erro ao processar. Tente novamente."   
          });  
        } catch (err) {  
          // Ignora se já editou  
        }  
      }  
    }
  }

  if (interaction.isButton() && interaction.customId === "participar") {
    const torneioId = interaction.message.id;
    const torneio = torneios.get(torneioId);
    
    if (!torneio) return;
    
    const userId = interaction.user.id;
    const cfg = torneio.cfg;
    const players = torneio.players;
    const times = torneio.times;

    if (players.includes(userId)) {
      // Se já está no simulador, mostra botão de sair
      const row = new ActionRowBuilder().addComponents(
        new ButtonBuilder()
          .setCustomId("sair")
          .setLabel("❌ SAIR")
          .setStyle(ButtonStyle.Danger)
      );
      
      await interaction.reply({
        content: "Você já está no simulador. Clique em SAIR se quiser remover sua inscrição.",
        components: [row],
        ephemeral: true
      });
    } else {
      // Se não está no simulador, tenta entrar
      if (players.length >= cfg.vagas) {
        return interaction.reply({ content: "❌ Simulador lotado.", ephemeral: true });
      }

      let entrou = false;
        
      if (cfg.modo.startsWith("2v2")) {
        for (let time of times) {
          if (time.length === 1) {
            time.push(userId);
            entrou = true;
            break;
          }
        }
        if (!entrou) {
          for (let time of times) {
            if (time.length === 0) {
              time.push(userId);
              entrou = true;
              break;
            }
          }
        }
      } else {
        for (let time of times) {
          if (time.length === 0) {
            time.push(userId);
            entrou = true;
            break;
          }
        }
      }

      if (!entrou) {
        return interaction.reply({ content: "❌ Erro ao entrar.", ephemeral: true });
      }

      players.push(userId);
      
      await interaction.reply({ content: "✅ Você entrou no simulador!", ephemeral: true });
      
      // Atualizar a mensagem do simulador
      await atualizarMensagemSimulador(interaction.message, torneio, cfg);
    }
  }

  if (interaction.isButton() && interaction.customId === "sair") {
    const torneioId = interaction.message.id;
    const torneio = torneios.get(torneioId);
    
    if (!torneio) return;
    
    const userId = interaction.user.id;
    const cfg = torneio.cfg;
    const players = torneio.players;
    const times = torneio.times;

    if (!players.includes(userId)) {
      return interaction.reply({ content: "❌ Você não está no simulador.", ephemeral: true });
    }

    players.splice(players.indexOf(userId), 1);
    for (let time of times) {
      const index = time.indexOf(userId);
      if (index > -1) {
        time.splice(index, 1);
        break;
      }
    }

    await interaction.reply({ content: "✅ Você saiu do simulador.", ephemeral: true });
    
    // Atualizar a mensagem do simulador
    await atualizarMensagemSimulador(interaction.message, torneio, cfg);
  }
});

function getMapEmoji(mapa) {
  switch(mapa) {
    case "Block Dash": return EMOJIS.BLOCK_DASH;
    case "Rush Hour": return EMOJIS.RUSH_HOUR;
    case "Laser Tracer": return EMOJIS.LASER;
    default: return "🗺️";
  }
}

function getEmoteEmoji(emote) {
  if (Array.isArray(emote)) {
    if (emote.includes("Soco")) return `${EMOJIS.SOCO}`;
    if (emote.includes("Rasteira")) return `${EMOJIS.RASTEIRA}`;
    if (emote.includes("Sem emote")) return "Sem emote";
    return emote.join(' ');
  } else {
    if (emote === "Soco") return `${EMOJIS.SOCO}`;
    if (emote === "Rasteira") return `${EMOJIS.RASTEIRA}`;
    return emote;
  }
}

async function atualizarMensagemSimulador(msg, torneio, cfg) {
  const players = torneio.players;
  const times = torneio.times;
  const mapEmoji = getMapEmoji(cfg.mapa);
  const emoteEmoji = getEmoteEmoji(cfg.emote);
  
  let descricao = `<a:amarelo:1473013943533437175>  **SIMULADOR TZ | WarriosKick**\n\n`;
  descricao += `**Modo:** ${cfg.modo}\n`;
  descricao += `**Mapa:** ${mapEmoji} ${cfg.mapa}\n`;
  descricao += `**Emotes:** ${emoteEmoji} Soco\n\n`;
  descricao += `**Vagas Disponíveis:** ${cfg.vagas}\n`;
  descricao += `**Vagas Restantes:** ${cfg.vagas - players.length}\n`;
  descricao += `**Jogadores:** (${players.length}/${cfg.vagas})\n\n`;

  const embed = new EmbedBuilder()
    .setColor(0x00FFFF)
    .setDescription(descricao);

  if (cfg.modo.startsWith("1v1")) {
    if (players.length > 0) {
      let jogadoresTexto = "";
      for (let i = 0; i < players.length; i++) {
        jogadoresTexto += `<@${players[i]}>\n`;
      }
      descricao += `${jogadoresTexto}`;
      embed.setDescription(descricao);
    }
  } else {
    for (let i = 0; i < cfg.vagas; i++) {
      const time = times[i];
      const vagasPreenchidas = time.length;
      
      if (time.length === 2) {
        embed.addFields({
          name: `TIME ${i + 1}:`,
          value: `${vagasPreenchidas}/2 - <@${time[0]}> • <@${time[1]}>`,
          inline: false
        });
      } else if (time.length === 1) {
        embed.addFields({
          name: `TIME ${i + 1}:`,
          value: `${vagasPreenchidas}/2 - <@${time[0]}> •`,
          inline: false
        });
      } else {
        embed.addFields({
          name: `TIME ${i + 1}:`,
          value: `0/2 -`,
          inline: false
        });
      }
    }
  }

  descricao += `\nTorneio gerenciado por <@${torneio.criadorId}>`;
  embed.setDescription(descricao);

  const participarBtn = new ButtonBuilder()
    .setCustomId("participar")
    .setLabel("🎮 PARTICIPAR")
    .setStyle(ButtonStyle.Primary);

  await msg.edit({
    embeds: [embed],
    components: [new ActionRowBuilder().addComponents(participarBtn)]
  });

  if (players.length >= cfg.vagas) {
    await msg.edit({ components: [] });
    
    const gerarConfrontosBtn = new ButtonBuilder()
      .setCustomId(`gerar_${msg.id}`)
      .setLabel("⚔️ GERAR CONFRONTOS")
      .setStyle(ButtonStyle.Primary);
    
    const rowConfrontos = new ActionRowBuilder().addComponents(gerarConfrontosBtn);
    await msg.edit({ components: [rowConfrontos] });
  }
}

async function criarSimulador(channel, cfg, criadorId) {
  const players = [];
  const times = [];

  const totalTimes = cfg.modo.startsWith("2v2") ? cfg.vagas : cfg.vagas;
  for (let i = 0; i < totalTimes; i++) times.push([]);

  const torneio = {
    players: players,
    times: times,
    cfg: cfg,
    criadorId: criadorId,
    modo: cfg.modo,
    vagas: cfg.vagas,
    mapa: cfg.mapa,
    versao: cfg.versao,
    emotes: cfg.emote,
    fase: cfg.vagas <= 4 ? "SEMIFINAL" : cfg.vagas === 8 ? "QUARTAS" : "R1",
    confrontos: []
  };

  const mapEmoji = getMapEmoji(cfg.mapa);
  const emoteEmoji = getEmoteEmoji(cfg.emote);

  let descricao = `<a:amarelo:1473013943533437175>  **SIMULADOR TZ | WarriosKick**\n\n`;
  descricao += `**Modo:** ${cfg.modo}\n`;
  descricao += `**Mapa:** ${mapEmoji} ${cfg.mapa}\n`;
  descricao += `**Emotes:** ${emoteEmoji} Soco\n\n`;
  descricao += `**Vagas Disponíveis:** ${cfg.vagas}\n`;
  descricao += `**Vagas Restantes:** ${cfg.vagas}\n`;
  descricao += `**Jogadores:** (0/${cfg.vagas})\n\n`;
  descricao += `Torneio gerenciado por <@${criadorId}>`;

  const embed = new EmbedBuilder()
    .setColor(0x00FFFF)
    .setDescription(descricao);

  if (!cfg.modo.startsWith("1v1")) {
    for (let i = 0; i < totalTimes; i++) {
      embed.addFields({
        name: `TIME ${i + 1}:`,
        value: `0/2 -`,
        inline: false
      });
    }
  }

  const participarBtn = new ButtonBuilder()
    .setCustomId("participar")
    .setLabel("🎮 PARTICIPAR")
    .setStyle(ButtonStyle.Primary);

  const msg = await channel.send({
    embeds: [embed],
    components: [new ActionRowBuilder().addComponents(participarBtn)],
  });

  torneio.mensagemOriginal = msg;
  torneios.set(msg.id, torneio);

  // TEMPO DE 15 MINUTOS PARA CANCELAR AUTOMATICAMENTE
  setTimeout(async () => {
    const torneioAtual = torneios.get(msg.id);
    if (torneioAtual && torneioAtual.players.length < cfg.vagas) {
      const novoEmbed = EmbedBuilder.from(embed);
      const descAtual = novoEmbed.data.description;
      const novaDesc = descAtual + "\n\n**⏰ SIMULADOR CANCELADO - TEMPO ESGOTADO (15 MIN)**";
      
      novoEmbed.setDescription(novaDesc);
      
      await msg.edit({ embeds: [novoEmbed], components: [] });
      torneios.delete(msg.id);
    }
  }, 900000);
}

function formatarTime(participantes, is2v2 = false, timeNum = null) {
  if (!participantes || participantes.length === 0) return "-";

  if (participantes.length === 1) {
    return `<@${participantes[0]}>`;
  } else {
    return `<@${participantes[0]}> • <@${participantes[1]}>`;
  }
}

async function gerarConfrontos(torneioId) {
  const torneio = torneios.get(torneioId);
  if (!torneio) return;

  const { players, modo, vagas, fase, times } = torneio;
  const is2v2 = modo.startsWith("2v2");

  const participantes = is2v2 ? times : players.map(p => [p]);
  const participantesEmbaralhados = [...participantes].sort(() => Math.random() - 0.5);

  const confrontos = [];
  for (let i = 0; i < participantesEmbaralhados.length; i += 2) {
    const participante1 = participantesEmbaralhados[i];
    const participante2 = participantesEmbaralhados[i + 1];

    confrontos.push({
      id: i/2 + 1,
      participante1,
      participante2,
      vencedor: null,
      canalId: null
    });
  }

  torneio.confrontos = confrontos;
  torneio.totalConfrontos = confrontos.length;
  torneio.confrontosConcluidos = 0;

  await criarCanaisEConfrontos(torneioId);
}

function encontrarIndiceOriginal(torneio, participante) {
  const is2v2 = torneio.modo.startsWith("2v2");
  const participantes = is2v2 ? torneio.times : torneio.players.map(p => [p]);
  
  for (let i = 0; i < participantes.length; i++) {
    if (JSON.stringify(participantes[i]) === JSON.stringify(participante)) {
      return i + 1;
    }
  }
  return null;
}

async function criarCanaisEConfrontos(torneioId) {
  const torneio = torneios.get(torneioId);
  if (!torneio) return;

  const { confrontos, modo, vagas, mapa, versao, fase, mensagemOriginal, emotes } = torneio;
  const is2v2 = modo.startsWith("2v2");
  const channel = mensagemOriginal.channel;
  const guild = channel.guild;
  
  const mapEmoji = getMapEmoji(mapa);
  const emoteEmoji = getEmoteEmoji(emotes);

  let tituloFase;
  if (vagas <= 4) {
    if (fase === "SEMIFINAL") tituloFase = "SEMIFINAL";
    else tituloFase = "FINAL";
  } else if (vagas === 8) {
    if (fase === "QUARTAS") tituloFase = "QUARTAS DE FINAL";
    else if (fase === "SEMIFINAL") tituloFase = "SEMIFINAL";
    else tituloFase = "FINAL";
  } else {
    if (fase === "R1") tituloFase = "RODADA 1";
    else if (fase === "OITAVAS") tituloFase = "OITAVAS DE FINAL";
    else if (fase === "QUARTAS") tituloFase = "QUARTAS DE FINAL";
    else if (fase === "SEMIFINAL") tituloFase = "SEMIFINAL";
    else tituloFase = "FINAL";
  }

  const embed = new EmbedBuilder()
    .setColor(0x00FFFF)
    .setTitle(`⚔️ ${tituloFase} - SIMULADOR TZ`)
    .setDescription(`**MODO:** ${modo.toUpperCase()} | **MAPA:** ${mapa} ${mapEmoji} | **VERSÃO:** ${versao}\n**EMOTES:** ${emoteEmoji}\n\n`);

  for (let i = 0; i < confrontos.length; i++) {
    const confronto = confrontos[i];

    try {  
      const criadorId = mensagemOriginal.author?.id || client.user.id;  
        
      const canal = await guild.channels.create({  
        name: `confronto-${i+1}`,  
        type: ChannelType.GuildText,  
        parent: channel.parentId,  
        permissionOverwrites: [  
          {  
            id: guild.id,  
            deny: [PermissionsBitField.Flags.ViewChannel],  
          },  
          {  
            id: criadorId,  
            allow: [  
              PermissionsBitField.Flags.ViewChannel,  
              PermissionsBitField.Flags.SendMessages,  
              PermissionsBitField.Flags.ManageChannels  
            ],  
          },  
          {  
            id: client.user.id,  
            allow: [  
              PermissionsBitField.Flags.ViewChannel,  
              PermissionsBitField.Flags.SendMessages,  
              PermissionsBitField.Flags.ManageChannels  
            ],  
          }  
        ]  
      });  

      const participantes = [...confronto.participante1, ...confronto.participante2];  
      for (const playerId of participantes) {  
        if (playerId) {  
          await canal.permissionOverwrites.create(playerId, {  
            ViewChannel: true,  
            SendMessages: true  
          });  
        }  
      }  

      confronto.canalId = canal.id;  

      let mensagemConfronto = `🎮 **CONFRONTO ${i+1} - ${tituloFase}**\n\n`;  
        
      const idxJogador1 = encontrarIndiceOriginal(torneio, confronto.participante1);  
      const idxJogador2 = encontrarIndiceOriginal(torneio, confronto.participante2);  
        
      if (is2v2) {  
        mensagemConfronto += `**TIME 1:** ${formatarTime(confronto.participante1, true)}\n`;  
        mensagemConfronto += `   ${EMOJIS.VS}\n`;  
        mensagemConfronto += `**TIME 2:** ${formatarTime(confronto.participante2, true)}\n`;  
      } else {  
        mensagemConfronto += `**<@${confronto.participante1[0]}>** ${EMOJIS.VS} **<@${confronto.participante2[0]}>**\n`;  
      }  

      const win1Btn = new ButtonBuilder()  
        .setCustomId(`win1_${torneioId}_${i}`)  
        .setLabel(is2v2 ? `🏆 WIN TIME ${idxJogador1}` : `🏆 WIN 1`)  
        .setStyle(ButtonStyle.Success);  

      const win2Btn = new ButtonBuilder()  
        .setCustomId(`win2_${torneioId}_${i}`)  
        .setLabel(is2v2 ? `🏆 WIN TIME ${idxJogador2}` : `🏆 WIN 2`)  
        .setStyle(ButtonStyle.Danger);  

      const row = new ActionRowBuilder().addComponents(win1Btn, win2Btn);  

      await canal.send({  
        content: mensagemConfronto,  
        components: [row]  
      });  

      if (is2v2) {  
        embed.addFields({  
          name: `CONFRONTO ${i+1}:`,
          value: `<#${canal.id}>\n${formatarTime(confronto.participante1, true)} ${EMOJIS.VS} ${formatarTime(confronto.participante2, true)}`,
          inline: false
        });  
      } else {  
        embed.addFields({  
          name: `CONFRONTO ${i+1}:`,
          value: `<#${canal.id}>\n<@${confronto.participante1[0]}> ${EMOJIS.VS} <@${confronto.participante2[0]}>`,
          inline: false
        });  
      }  

    } catch (error) {  
      console.error(`❌ Erro ao criar canal ${i+1}:`, error);  
      embed.addFields({  
        name: `CONFRONTO ${i+1}:`,  
        value: `❌ Erro ao criar canal: ${error.message}`,  
        inline: false  
      });  
    }
  }

  await channel.send({ embeds: [embed] });
}

async function avancarFase(torneioId) {
  const torneio = torneios.get(torneioId);
  if (!torneio) return;

  const { modo, vagas, fase, confrontos } = torneio;

  const vencedores = confrontos.map(c => c.vencedor);

  let proximaFase;
  if (vagas <= 4) {
    if (fase === "SEMIFINAL") proximaFase = "FINAL";
    else {
      await anunciarCampeao(torneioId);
      return;
    }
  } else if (vagas === 8) {
    if (fase === "QUARTAS") proximaFase = "SEMIFINAL";
    else if (fase === "SEMIFINAL") proximaFase = "FINAL";
    else {
      await anunciarCampeao(torneioId);
      return;
    }
  } else {
    if (fase === "R1") proximaFase = "OITAVAS";
    else if (fase === "OITAVAS") proximaFase = "QUARTAS";
    else if (fase === "QUARTAS") proximaFase = "SEMIFINAL";
    else if (fase === "SEMIFINAL") proximaFase = "FINAL";
    else {
      await anunciarCampeao(torneioId);
      return;
    }
  }

  const novosConfrontos = [];
  for (let i = 0; i < vencedores.length; i += 2) {
    novosConfrontos.push({
      id: i/2 + 1,
      participante1: vencedores[i],
      participante2: vencedores[i + 1],
      vencedor: null,
      canalId: null
    });
  }

  torneio.fase = proximaFase;
  torneio.confrontos = novosConfrontos;

  await criarCanaisEConfrontos(torneioId);
}

async function anunciarCampeao(torneioId) {
  const torneio = torneios.get(torneioId);
  if (!torneio) return;

  const { modo, mapa, versao, confrontos, emotes } = torneio;
  const is2v2 = modo.startsWith("2v2");
  const campeao = confrontos[0].vencedor;

  if (campeao) {
    if (is2v2 && campeao.length === 2) {
      const player1Tag = `<@${campeao[0]}>`;
      const player2Tag = `<@${campeao[1]}>`;
      adicionarVitoria(campeao[0], player1Tag, true, campeao[1]);
    } else if (campeao.length === 1) {
      const playerTag = `<@${campeao[0]}>`;
      adicionarVitoria(campeao[0], playerTag);
    }
  }

  const mapEmoji = getMapEmoji(mapa);
  const emoteEmoji = getEmoteEmoji(emotes);

  const embed = new EmbedBuilder()
    .setColor(0xFFD700)
    .setTitle(`🏆 CAMPEÃO DO SIMULADOR TZ 🏆`)
    .setDescription(
      is2v2
        ? `**TIME CAMPEÃO:**\n${formatarTime(campeao)}\n\n` +
          `**MODO:** ${modo.toUpperCase()}\n` +
          `**MAPA:** ${mapa} ${mapEmoji}\n` +
          `**VERSÃO:** ${versao}\n` +
          `**EMOTES:** ${emoteEmoji}`
        : `**VENCEDOR:**\n${formatarTime(campeao)}\n\n` +
          `**MODO:** ${modo.toUpperCase()}\n` +
          `**MAPA:** ${mapa} ${mapEmoji}\n` +
          `**VERSÃO:** ${versao}\n` +
          `**EMOTES:** ${emoteEmoji}`
    )
    .setTimestamp();

  const channel = torneio.mensagemOriginal.channel;
  await channel.send({ embeds: [embed] });

  torneios.delete(torneioId);
}

client.login("SEU_TOKEN_AQUI");
