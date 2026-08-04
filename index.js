require('dotenv').config();
const {
    Client,
    GatewayIntentBits,
    EmbedBuilder,
    ActionRowBuilder,
    ButtonBuilder,
    ButtonStyle,
    ComponentType,
    ModalBuilder,
    TextInputBuilder,
    TextInputStyle,
    Events,
    PermissionFlagsBits,
    AttachmentBuilder,
    MessageFlags,
    ActivityType
} = require('discord.js');
const express = require('express');
const { createCanvas, loadImage } = require('@napi-rs/canvas');

// --- 1. EXPRESS WEB SUNUCUSU (Render & UptimeRobot 7/24 Uyumlu) ---
const app = express();
const PORT = process.env.PORT || 3000;

app.get('/', (req, res) => res.status(200).send('Bot 7/24 Aktif! UptimeRobot Bağlantısı Sağlıklı.'));
app.listen(PORT, '0.0.0.0', () => console.log(`[Express Web Engine] Port ${PORT} üzerinde dinleniyor.`));

// --- 2. DISCORD İSTEMCİ YAPILANDIRMASI ---
const client = new Client({
    intents: [
        GatewayIntentBits.Guilds,
        GatewayIntentBits.GuildMessages,
        GatewayIntentBits.MessageContent,
        GatewayIntentBits.GuildMembers
    ]
});

const PREFIX = '.';

// GÖRSEL LİNKLERİ
const ITIRAF_BG_URL = 'https://i.imgur.com/54vCpbO.png';
const DC_BG_URL = 'https://i.imgur.com/UwAOm7o.png';

// Hafızada tutulan veriler
const evlilikTeklifleri = new Map();
const itirafAyarlari = new Map();

// Spotify Müzik Listesi
const spotifyList = [
    { title: "Ed Sheeran - Perfect", url: "https://open.spotify.com/track/4cOdK2wGLETKBW3PvgPWqT" },
    { title: "John Legend - All of Me", url: "https://open.spotify.com/track/1dGr1c8CrMLDpV6mviImv1" },
    { title: "Ed Sheeran - Shape of You", url: "https://open.spotify.com/track/7qiZ28P2fYyDUy9TsuPVI9" },
    { title: "The Weeknd - Blinding Lights", url: "https://open.spotify.com/track/0VjIjW4GlUZAMYd2vXMi3b" },
    { title: "Harry Styles - As It Was", url: "https://open.spotify.com/track/3U4isStE1c2E9StOfwDRyW" },
    { title: "Lana Del Rey - Video Games", url: "https://open.spotify.com/track/62aP921iL23d2D9M1ocR4A" }
];

// DOĞRULUK VE CESARET SORULARI
const dogrulukSorulari = [
    "Şuan burda kimsenin bilmediği bir gerçeği açıkla ?",
    "Bize bir sıçış hikayeni anlat ?",
    "Karşı cinste olmazsa olmaz nedir ?",
    "Burda buluanan biri ile sevgili olacak olsan kim olurdu ?",
    "Bir ünlü ile yaşamak istediğin fantezi ?",
    "Bu soruyu Aklından sor ?",
    "Karşı cinste en çok ilgi duyduğun yer ?",
    "En sevmediğin huyun nedir ?",
    "Bu hayatta ki amacın ne ?",
    "Burada bulunan birinde ki en ilgi çekici yapısı/tipi ?",
    "Kendinde beğenmediğin bir özellik ?",
    "En çekici bulduğun vücut özelliği nedir ?",
    "Bu soruyu aklından sor ?",
    "Hiç birini kıskandırmak için başka biriyle yakın davrandın mı ?",
    "Burda birini Pegle / Kırbaçla / Bağla ?",
    "Yatakta en sevdiğin pozisyon nedir  ?",
    "Burda bulunan iki kişi denize düşmüş birini kurtarabilirsin o kişi kim olurdu ?",
    "Burda bulunan birini bir eşya yapmak istesen kimi ne yapardın ?",
    "Bu soruyu Aklından sor ?",
    "Şuan burda en çekici kişi kim ?",
    "Burda birini bir hayvan yapmak istesen bu kişi kim olurdu ?",
    "Burda en gıcık olduğun kişi kim ?",
    "Burada bulunan birine Bir şeyleri itiraf et ?",
    "Bir yeteneğin olcak olsa bu ne olurdu ?",
    "Rakibin olabilcek kişi kim burda  ?",
    "Bu soruyu aklından sor  ?",
    "Hiç ölümden döndüğün an oldu mu anısını anlat ?",
    "En utanç verici anını anlat ?",
    "Hayatında ki dönüm noktası ?",
    "5 Sene sonra kendini nerde görüyorsun ?",
    "Bu soruyu aklından sor ?",
    "Sana göre burda en yalanacı kişi kim ?",
    "Kendinde değiştirmek istediğin tipin / vücut tipin ?",
    "Senden hoşlandığını düşündüğün biri var mı tanıdığımız ?",
    "Buradaki kişilerden hangisi hakkında fikrin tamamen değişti? Neden ?",
    "Buradaki kişilerden hangisinin seni gizlice kıskandığını düşünüyorsun ?",
    "Buradaki kişilerden hangisinin geçmişini öğrenmek isterdin?"
];

const cesaretSorulari = [
    "Burada birine anlık fotonu at",
    "Seste 2 Kere Havla",
    "Sana denilen herhangi bir şeyi yap",
    "Burada bulunanlara birine yalan diğerine doğru birşey söyle",
    "Kendine hakaret et",
    "Bize bir fotoğraf yolla kendine ait.",
    "Bize miyavlamanı göster",
    "Burda birine ağır hakaretler et ",
    "Burda birine ciddi şekilde çıkma teklifi et",
    "Sana denilen herhangi birşeyi yap ",
    "Şanslısın pas geçildi.",
    "Sunucunun adını istediğin birşey yap.",
    "Discord durumunu 30 dakika boyunca grubun belirlediği şekilde değiştir.",
    "Sunucuda birine istediğin bir rolü oluştu ver (1 günlük) "
];

// Hata yakalayıcılar
client.on('error', (error) => console.error('[Discord API Hatası]:', error.message));
process.on('unhandledRejection', (reason) => console.error('[Yakalanamayan Hata]:', reason));

// METİN SARMALAMA (WRAPPER)
function wrapText(ctx, text, maxWidth) {
    const words = text.split(' ');
    let lines = [];
    let currentLine = words[0] || '';

    for (let i = 1; i < words.length; i++) {
        const word = words[i];
        const width = ctx.measureText(currentLine + " " + word).width;
        if (width < maxWidth) {
            currentLine += " " + word;
        } else {
            lines.push(currentLine);
            currentLine = word;
        }
    }
    lines.push(currentLine);
    return lines;
}

// Güvenli Resim Yükleyici (415 Hatasını Önlemek İçin)
async function safeLoadImage(url) {
    try {
        return await loadImage(url);
    } catch (err) {
        return null;
    }
}

// 1. İTİRAF CANVAS ÇİZİMİ
async function createItirafCanvas(itirafMetni) {
    const canvas = createCanvas(800, 450);
    const ctx = canvas.getContext('2d');

    const bg = await safeLoadImage(ITIRAF_BG_URL);
    if (bg) {
        ctx.drawImage(bg, 0, 0, canvas.width, canvas.height);
    } else {
        ctx.fillStyle = '#1e1e2e';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
    }

    ctx.fillStyle = 'rgba(0, 0, 0, 0.55)';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 6;
    ctx.strokeRect(18, 18, canvas.width - 36, canvas.height - 36);

    ctx.fillStyle = '#FF1E56';
    ctx.font = 'bold 36px Sans-Serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.shadowColor = 'black';
    ctx.shadowBlur = 10;
    ctx.fillText('🤫 GİZLİ İTİRAF', 400, 40);

    ctx.fillStyle = '#FFFFFF';
    ctx.font = 'bold 24px Sans-Serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    
    const lines = wrapText(ctx, `"${itirafMetni}"`, 700);
    const lineHeight = 36;
    const totalHeight = lines.length * lineHeight;
    
    let startY = 230 - (totalHeight / 2) + (lineHeight / 2);

    for (let i = 0; i < lines.length && i < 6; i++) {
        ctx.fillText(lines[i], 400, startY + (i * lineHeight));
    }

    ctx.fillStyle = '#EEEEEE';
    ctx.font = 'bold 14px Sans-Serif';
    ctx.textBaseline = 'bottom';
    ctx.fillText('BU İTİRAF TAMAMEN ANONİM OLARAK GÖNDERİLMİŞTİR.', 400, 415);

    return canvas.toBuffer('image/png');
}

// 2. DÜZELTİLMİŞ DC CANVAS ÇİZİMİ
async function createDCCanvas(baslik, username, soruMetni) {
    const canvas = createCanvas(800, 450);
    const ctx = canvas.getContext('2d');

    const bg = await safeLoadImage(DC_BG_URL);
    if (bg) {
        ctx.drawImage(bg, 0, 0, canvas.width, canvas.height);
    } else {
        ctx.fillStyle = '#2c3e50';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
    }

    ctx.fillStyle = 'rgba(0, 0, 0, 0.65)';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 5;
    ctx.strokeRect(20, 20, canvas.width - 40, canvas.height - 40);

    ctx.fillStyle = '#FFD700';
    ctx.font = 'bold 32px Sans-Serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.shadowColor = 'black';
    ctx.shadowBlur = 8;
    ctx.fillText(baslik, 400, 40);

    if (username) {
        ctx.fillStyle = '#FF758C';
        ctx.font = 'bold 20px Sans-Serif';
        ctx.fillText(`Seçimi Yapan: ${username}`, 400, 90);
    }

    ctx.fillStyle = '#FFFFFF';
    ctx.font = 'bold 22px Sans-Serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    const fullQuestionText = soruMetni ? `"${soruMetni}"` : '';
    const lines = wrapText(ctx, fullQuestionText, 720);
    const lineHeight = 32;
    const totalHeight = lines.length * lineHeight;
    
    let startY = username ? (260 - (totalHeight / 2)) : (235 - (totalHeight / 2));

    for (let i = 0; i < lines.length && i < 7; i++) {
        ctx.fillText(lines[i], 400, startY + (i * lineHeight));
    }

    return canvas.toBuffer('image/png');
}

// 3. SHIP CANVAS ÇİZİMİ
async function createShipCanvas(user1, user2, rate) {
    const canvas = createCanvas(700, 320);
    const ctx = canvas.getContext('2d');

    ctx.fillStyle = '#fce4ec';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.fillStyle = '#4a4a4a';
    ctx.font = 'bold 22px Sans-Serif';
    ctx.textAlign = 'center';
    ctx.fillText('BÜYÜK AŞK', 350, 45);

    ctx.font = '14px Sans-Serif';
    ctx.fillStyle = '#777777';
    ctx.fillText('Tema: Şeker', 350, 295);

    const drawPolaroid = (x, y, width, height, name) => {
        ctx.fillStyle = '#ffffff';
        ctx.shadowColor = 'rgba(0, 0, 0, 0.15)';
        ctx.shadowBlur = 10;
        ctx.shadowOffsetX = 0;
        ctx.shadowOffsetY = 4;
        ctx.fillRect(x, y, width, height);

        ctx.shadowColor = 'transparent';
        ctx.fillStyle = '#e91e63';
        ctx.font = 'bold 16px Sans-Serif';
        ctx.fillText(`• ${name}`, x + width / 2, y + height - 20);
    };

    drawPolaroid(40, 60, 180, 210, user1.username);
    drawPolaroid(480, 60, 180, 210, user2.username);

    const avatar1 = await loadImage(user1.displayAvatarURL({ extension: 'png', size: 256 }));
    const avatar2 = await loadImage(user2.displayAvatarURL({ extension: 'png', size: 256 }));

    ctx.drawImage(avatar1, 50, 70, 160, 160);
    ctx.drawImage(avatar2, 490, 70, 160, 160);

    ctx.save();
    ctx.beginPath();
    ctx.fillStyle = '#ffffff';
    ctx.arc(350, 160, 65, 0, Math.PI * 2);
    ctx.fill();

    const drawHeartPath = () => {
        ctx.beginPath();
        ctx.moveTo(350, 210);
        ctx.bezierCurveTo(350, 205, 295, 165, 295, 135);
        ctx.bezierCurveTo(295, 105, 325, 105, 350, 125);
        ctx.bezierCurveTo(375, 105, 405, 105, 405, 135);
        ctx.bezierCurveTo(405, 165, 350, 205, 350, 210);
        ctx.closePath();
    };

    drawHeartPath();
    ctx.fillStyle = '#f3d5e0';
    ctx.fill();

    ctx.save();
    drawHeartPath();
    ctx.clip();

    const heartTop = 105;
    const heartHeight = 105;
    const fillHeight = (rate / 100) * heartHeight;
    const fillY = (heartTop + heartHeight) - fillHeight;

    ctx.fillStyle = '#ff4081';
    ctx.fillRect(290, fillY, 120, fillHeight);
    ctx.restore();

    drawHeartPath();
    ctx.strokeStyle = '#ff4081';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.restore();

    ctx.fillStyle = '#222222';
    ctx.font = 'bold 30px Sans-Serif';
    ctx.textAlign = 'center';
    ctx.shadowColor = 'white';
    ctx.shadowBlur = 4;
    ctx.fillText(`%${rate}`, 350, 168);
    ctx.shadowColor = 'transparent';

    return canvas.toBuffer('image/png');
}

// --- BOT HAZIR OLDUĞUNDA (Profile Dinliyor/Oynuyor Bilgisi Eklendi) ---
client.once(Events.ClientReady, () => {
    console.log(`[BOT AKTİF] ${client.user.tag} olarak başarıyla giriş yapıldı!`);
    
    // Discord Profilinde "Spotify - Eğlence Komutları dinliyor" olarak görünmesini sağlar
    client.user.setPresence({
        activities: [{
            name: '.ship | .dc',
            type: ActivityType.Listening // Dilerseniz ActivityType.Playing (Oynuyor) yapabilirsiniz
        }],
        status: 'online',
    });
});

// --- MESAJ ETKİLEŞİMLERİ ---
client.on('messageCreate', async (message) => {
    if (message.author.bot || !message.guild) return;

    // --- 1. .ITIRAFSETUP ---
    if (message.content.startsWith(`${PREFIX}itirafsetup`)) {
        if (!message.member.permissions.has(PermissionFlagsBits.Administrator)) {
            return message.reply("❌ Bu komutu kullanmak için `Yönetici` yetkisine sahip olmalısın.");
        }

        const mentions = message.mentions.channels;
        const targetChannel = mentions.first();
        const logChannel = mentions.size > 1 ? mentions.at(1) : null;

        if (!targetChannel || !logChannel) {
            return message.reply("⚠️ Lütfen **hem itirafların gönderileceği kanalı** hem de **log kanalını** etiketleyin!\n**Kullanım:** `.itirafsetup #itiraf-kanali #log-kanali` me");
        }

        itirafAyarlari.set(message.guild.id, {
            targetChannelId: targetChannel.id,
            logChannelId: logChannel.id
        });

        await message.delete().catch(() => {});

        const setupEmbed = new EmbedBuilder()
            .setTitle('🤫 Anonim İtiraf Paneli')
            .setDescription('Aşağıdaki **İtiraf Et 🤫** butonuna basarak sunucuya tamamen gizli ve anonim bir şekilde itirafta bulunabilirsin.\n\n*(Kimliğiniz sunucu üyelerine gösterilmez.)*')
            .setColor('#FF1E56')
            .setImage(ITIRAF_BG_URL)
            .setFooter({ text: `${message.guild.name} • İtiraf Sistemi`, iconURL: message.guild.iconURL() });

        const setupRow = new ActionRowBuilder().addComponents(
            new ButtonBuilder()
                .setCustomId('btn_itiraf_ac')
                .setLabel('İtiraf Et 🤫')
                .setStyle(ButtonStyle.Danger)
        );

        return message.channel.send({ embeds: [setupEmbed], components: [setupRow] });
    }

    // --- 2. .DC ---
    if (message.content.startsWith(`${PREFIX}dc`)) {
        const targetUser = message.mentions.users.first();
        const challenger = message.author;

        let customIdTarget = 'anyone';
        let promptText = '';

        if (targetUser) {
            if (targetUser.id === challenger.id) {
                return message.reply("Kendine meydan okuyamazsın! Bir başkasını etiketle veya sadece `.dc` yaz.");
            }
            if (targetUser.bot) {
                return message.reply("Botlara meydan okuyamazsın!");
            }
            customIdTarget = targetUser.id;
            promptText = `${challenger.username}, ${targetUser.username} kullanıcısına meydan okudu!\n\nAşağıdan hamleni seç!`;
        } else {
            promptText = `${challenger.username} ortaya bir meydan okuma bıraktı!\n\nİlk basan seçimi yapar!`;
        }

        const dcBuffer = await createDCCanvas("🎯 DOĞRULUK MU? CESARET Mİ?", null, promptText);
        const attachment = new AttachmentBuilder(dcBuffer, { name: 'dc.png' });

        const row = new ActionRowBuilder().addComponents(
            new ButtonBuilder()
                .setCustomId(`dc_d_${customIdTarget}_${challenger.id}`)
                .setLabel('Doğruluk 🟢')
                .setStyle(ButtonStyle.Success),
            new ButtonBuilder()
                .setCustomId(`dc_c_${customIdTarget}_${challenger.id}`)
                .setLabel('Cesaret 🔴')
                .setStyle(ButtonStyle.Danger)
        );

        return message.channel.send({ files: [attachment], components: [row] });
    }

    // --- 3. .SHIP ---
    if (message.content.startsWith(`${PREFIX}ship`)) {
        const loadingMsg = await message.reply("💖 Ship kartı çiziliyor, lütfen bekleyin...");

        let targetUser = message.mentions.users.first();

        if (!targetUser) {
            const cacheMembers = message.guild.members.cache.filter(m => !m.user.bot && m.id !== message.author.id);
            if (cacheMembers.size > 0) {
                targetUser = cacheMembers.random().user;
            } else {
                try {
                    const fetchedMembers = await message.guild.members.fetch({ limit: 100 });
                    const validMembers = fetchedMembers.filter(m => !m.user.bot && m.id !== message.author.id);
                    if (validMembers.size === 0) {
                        await loadingMsg.delete().catch(() => {});
                        return message.reply("Sunucuda ship yapılabilecek başka bir kullanıcı bulunamadı.");
                    }
                    targetUser = validMembers.random().user;
                } catch (e) {
                    await loadingMsg.delete().catch(() => {});
                    return message.reply("Sunucudaki üyelere ulaşılamadı. Lütfen birini etiketleyin: `.ship @kullanıcı`");
                }
            }
        }

        if (targetUser.id === message.author.id) {
            await loadingMsg.delete().catch(() => {});
            return message.reply("Kendinle ship yapamazsın! Başka birini etiketle veya direkt `.ship` yaz.");
        }

        const loveRate = Math.floor(Math.random() * 101);
        const canvasBuffer = await createShipCanvas(message.author, targetUser, loveRate);

        // Buffer uyuşmazlığı (415 Hatası) için Attachment nesnesi düzeltildi
        const attachment = new AttachmentBuilder(canvasBuffer, { name: 'ship.png' });

        const shipEmbed = new EmbedBuilder()
            .setTitle(`[ • ${message.author.username} & • ${targetUser.username} ]`)
            .setColor(loveRate >= 65 ? '#FF1493' : '#5865F2')
            .setImage('attachment://ship.png')
            .setTimestamp();

        const row = new ActionRowBuilder();

        if (loveRate >= 65) {
            const randomMusic = spotifyList[Math.floor(Math.random() * spotifyList.length)];
            shipEmbed.addFields({
                name: '🟢 ─────────────────── 🟢',
                value: `🎧 **Aşk Parçanız:** [${randomMusic.title}](${randomMusic.url})\n\n> 🎵 **[Spotify'da Dinlemek İçin Tıklayın](${randomMusic.url})**`
            });

            row.addComponents(
                new ButtonBuilder()
                    .setCustomId(`tanis_${message.author.id}_${targetUser.id}`)
                    .setLabel('Tanış 💌')
                    .setStyle(ButtonStyle.Primary)
            );
        }

        if (loveRate >= 75) {
            row.addComponents(
                new ButtonBuilder()
                    .setCustomId(`opucuk_${message.author.id}_${targetUser.id}`)
                    .setLabel('Öpücük Kondur 💋')
                    .setStyle(ButtonStyle.Secondary)
            );
        }

        if (loveRate >= 90) {
            row.addComponents(
                new ButtonBuilder()
                    .setCustomId(`evlen_${message.author.id}_${targetUser.id}_${loveRate}`)
                    .setLabel('Evlen 💍')
                    .setStyle(ButtonStyle.Success)
            );
        }

        await loadingMsg.delete().catch(() => {});
        const replyMsg = await message.channel.send({
            embeds: [shipEmbed],
            files: [attachment],
            components: row.components.length > 0 ? [row] : []
        });

        if (row.components.length > 0) {
            const collector = replyMsg.createMessageComponentCollector({
                componentType: ComponentType.Button,
                time: 300000
            });

            collector.on('collect', async (interaction) => {
                const [action, authorId, partnerId, rate] = interaction.customId.split('_');

                if (interaction.user.id !== authorId) {
                    return interaction.reply({ content: '❌ Bu butona sadece ship komutunu başlatan kişi basabilir.', flags: MessageFlags.Ephemeral });
                }

                const pUser = await client.users.fetch(partnerId);

                if (action === 'tanis') {
                    try {
                        await pUser.send(`👋 Merhaba **${pUser.username}**! **${message.guild.name}** sunucusundaki **${interaction.user.username}** seninle \`.ship\` yaptı (Uyum: %${loveRate}) ve seninle tanışmak istiyor! ✨`);
                        await interaction.reply({ content: `✅ **${pUser.username}** kullanıcısının DM kutusuna tanışma isteğin iletildi!`, flags: MessageFlags.Ephemeral });
                    } catch (e) {
                        await interaction.reply({ content: `❌ **${pUser.username}** kullanıcısının DM kutusu kapalı olduğu için mesaj iletilemedi.`, flags: MessageFlags.Ephemeral });
                    }
                }

                if (action === 'opucuk') {
                    try {
                        await pUser.send(`💋 **${interaction.user.username}** sana **${message.guild.name}** sunucusundan tatlı bir öpücük gönderdi! 😘`);
                        await interaction.reply({ content: `✅ **${pUser.username}** kullanıcısına öpücük gönderildi! 💋`, flags: MessageFlags.Ephemeral });
                    } catch (e) {
                        await interaction.reply({ content: `❌ **${pUser.username}** kullanıcısının DM kutusu kapalı olduğu için öpücük iletilemedi.`, flags: MessageFlags.Ephemeral });
                    }
                }

                if (action === 'evlen') {
                    const offerId = `${authorId}_${partnerId}_${Date.now()}`;
                    evlilikTeklifleri.set(offerId, {
                        user1: authorId,
                        user2: partnerId,
                        user1Confirm: false,
                        user2Confirm: false
                    });

                    setTimeout(() => evlilikTeklifleri.delete(offerId), 10 * 60 * 1000);

                    const sendMarriageDM = async (target, other) => {
                        const mRow = new ActionRowBuilder().addComponents(
                            new ButtonBuilder().setCustomId(`m_accept_${offerId}_${target.id}`).setLabel('Evlen 💍').setStyle(ButtonStyle.Success),
                            new ButtonBuilder().setCustomId(`m_reject_${offerId}_${target.id}`).setLabel('Reddet ❌').setStyle(ButtonStyle.Danger)
                        );

                        const mEmbed = new EmbedBuilder()
                            .setTitle('💍 EVLİLİK TEKLİFİ!')
                            .setDescription(`**${message.guild.name}** sunucusundaki Ship oranınız **%${rate}** çıktı!\n**${other.username}** ile evlenmek istiyor musun?`)
                            .setColor('#FF69B4');

                        return target.send({ embeds: [mEmbed], components: [mRow] });
                    };

                    try {
                        await sendMarriageDM(interaction.user, pUser);
                        await sendMarriageDM(pUser, interaction.user);
                        await interaction.reply({ content: `💍 İki tarafa da DM üzerinden evlilik teklif mesajı gönderildi! Lütfen DM kutularınızı kontrol edin.`, flags: MessageFlags.Ephemeral });
                    } catch (err) {
                        await interaction.reply({ content: `⚠️ Mesaj gönderilemedi. Taraflardan birinin DM kutusu kapalı olabilir.`, flags: MessageFlags.Ephemeral });
                    }
                }
            });
        }
    }
});

// --- BUTON VE MODAL DİNLENİCİLERİ ---
client.on(Events.InteractionCreate, async (interaction) => {
    // 1. İTİRAF BUTONU
    if (interaction.isButton() && interaction.customId === 'btn_itiraf_ac') {
        const settings = itirafAyarlari.get(interaction.guild.id);

        if (!settings || !settings.targetChannelId) {
            return interaction.reply({
                content: '⚠️ İtiraf kanalı ve log kanalı henüz ayarlanmamış! Lütfen yetkili birinden `.itirafsetup #itiraf-kanali #log-kanali` komutunu çalıştırmasını isteyin.',
                flags: MessageFlags.Ephemeral
            });
        }

        const modal = new ModalBuilder()
            .setCustomId('modal_itiraf_form')
            .setTitle('🤫 Gizli İtiraf Kutusu');

        const itirafInput = new TextInputBuilder()
            .setCustomId('txt_itiraf_icerik')
            .setLabel('İtirafınızı Giriniz')
            .setStyle(TextInputStyle.Paragraph)
            .setPlaceholder('Buraya yazacaklarınız sunucuya anonim olarak iletilecektir...')
            .setRequired(true)
            .setMaxLength(500);

        const firstActionRow = new ActionRowBuilder().addComponents(itirafInput);
        modal.addComponents(firstActionRow);

        await interaction.showModal(modal);
        return;
    }

    // 2. İTİRAF FORM GÖNDERİMİ
    if (interaction.isModalSubmit() && interaction.customId === 'modal_itiraf_form') {
        await interaction.deferReply({ flags: MessageFlags.Ephemeral });

        const settings = itirafAyarlari.get(interaction.guild.id);
        const targetChannel = interaction.guild.channels.cache.get(settings?.targetChannelId);
        const logChannel = interaction.guild.channels.cache.get(settings?.logChannelId);

        if (!targetChannel) {
            return interaction.editReply({ content: '❌ İtiraf kanalı bulunamadı. Kanal silinmiş veya erişilemiyor olabilir.' });
        }

        const itirafMetni = interaction.fields.getTextInputValue('txt_itiraf_icerik');

        const imageBuffer = await createItirafCanvas(itirafMetni);
        const attachment = new AttachmentBuilder(imageBuffer, { name: 'itiraf.png' });

        await targetChannel.send({ files: [attachment] });

        if (logChannel) {
            const logEmbed = new EmbedBuilder()
                .setTitle('🚨 Yeni İtiraf Gönderildi (LOG)')
                .setColor('#e74c3c')
                .addFields(
                    { name: '👤 Gönderen Kullanıcı', value: `${interaction.user} (\`${interaction.user.tag}\`)`, inline: true },
                    { name: '🆔 Kullanıcı ID', value: `\`${interaction.user.id}\``, inline: true },
                    { name: '💬 İtiraf İçeriği', value: `\`\`\`${itirafMetni}\`\`\`` }
                )
                .setTimestamp()
                .setFooter({ text: 'İtiraf Log Sistemi' });

            await logChannel.send({ embeds: [logEmbed] }).catch(() => {});
        }

        await interaction.editReply({ content: `✅ İtirafınız resimli ve anonim olarak ${targetChannel} kanalına gönderildi!` });
        return;
    }

    // 3. DC BUTON ETKİLEŞİMİ
    if (interaction.isButton() && interaction.customId.startsWith('dc_')) {
        const [_, type, targetId, challengerId] = interaction.customId.split('_');

        if (targetId !== 'anyone' && interaction.user.id !== targetId) {
            return interaction.reply({
                content: '❌ Bu meydan okuma sana yapılmadı! Kendi sıranı beklemelisin.',
                flags: MessageFlags.Ephemeral
            });
        }

        const isDogruluk = type === 'd';
        const questions = isDogruluk ? dogrulukSorulari : cesaretSorulari;

        if (questions.length === 0) {
            return interaction.reply({
                content: '⚠️ Şu an bu kategoride eklenmiş bir soru bulunmuyor.',
                flags: MessageFlags.Ephemeral
            });
        }

        const randomQuestion = questions[Math.floor(Math.random() * questions.length)];
        const typeTitle = isDogruluk ? '🟢 DOĞRULUK SORUSU' : '🔴 CESARET SORUSU';

        const dcResultBuffer = await createDCCanvas(typeTitle, interaction.user.username, randomQuestion);
        const attachment = new AttachmentBuilder(dcResultBuffer, { name: 'dc_result.png' });

        await interaction.update({ files: [attachment], components: [] });
        return;
    }

    // 4. EVLİLİK DM BUTONLARI
    if (interaction.isButton() && !interaction.guildId) {
        const [type, status, offerId, userId] = interaction.customId.split('_');
        if (type !== 'm') return;

        const offer = evlilikTeklifleri.get(offerId);
        if (!offer) {
            return interaction.reply({ content: '❌ Bu evlilik teklifinin süresi dolmuş veya geçersiz.', flags: MessageFlags.Ephemeral });
        }

        const u1 = await client.users.fetch(offer.user1);
        const u2 = await client.users.fetch(offer.user2);

        if (status === 'reject') {
            evlilikTeklifleri.delete(offerId);
            await u1.send(`💔 Ne yazık ki evlilik teklifi taraflardan biri tarafından reddedildi.`).catch(() => {});
            await u2.send(`💔 Ne yazık ki evlilik teklifi taraflardan biri tarafından reddedildi.`).catch(() => {});
            return;
        }

        if (status === 'accept') {
            if (userId === offer.user1) offer.user1Confirm = true;
            if (userId === offer.user2) offer.user2Confirm = true;

            await interaction.reply({ content: '✅ Seçimin kaydedildi! Diğer tarafın cevabı bekleniyor...', flags: MessageFlags.Ephemeral });

            if (offer.user1Confirm && offer.user2Confirm) {
                evlilikTeklifleri.delete(offerId);

                const marriedEmbed = new EmbedBuilder()
                    .setTitle('🎉 TEBRİKLER! RESMEN EVLENDİNİZ! 💍')
                    .setDescription(`**${u1.username}** ❤️ **${u2.username}**\n\nSonsuza dek mutlu olmanız dileğiyle!`)
                    .setColor('#FF1493');

                await u1.send({ embeds: [marriedEmbed] }).catch(() => {});
                await u2.send({ embeds: [marriedEmbed] }).catch(() => {});
            }
        }
    }
});

// Bot Girişi
client.login(process.env.TOKEN);
