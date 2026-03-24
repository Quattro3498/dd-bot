const { MySQL } = require("../module/mysql")
const fs = require('fs');
const { ButtonBuilder, ActionRowBuilder, ButtonStyle, EmbedBuilder, PermissionFlagsBits, } = require('discord.js');
const { Delay, IsCurrentHourInRange, GetDateFormatted, GetDateObject, decimalToHexColor } = require("../module/default");
const request = require(`request`);
const schedule = require("node-schedule");

const MONTH_NAMES = ["Gennaio", "Febbraio", "Marzo", "Aprile", "Maggio", "Giugno", "Luglio", "Agosto", "Settembre", "Ottobre", "Novembre", "Dicembre"];
const units = ["b", "kb", "mb", "GB"]

const { sendNightWarning } = require("./nightWarning");


// function StartTicket(client) {

// }

function ReloadExistingTickets(ticketsList) {
    MySQL.query(`SELECT * FROM ticket_register WHERE open = 1`, async (err, results) => {
        if (err) return console.errorLog("[TICKET_CLASS][DATABASE] Error N°X9", err);
        let guild = client.guilds.cache.get(CONFIG.guild);
        for (let i = 0; i < results.length; i++) {
            let ticket = results[i]
            let owner = await guild.members.cache.find(user => user.id == ticket.user_id);

            if (owner == null) {
                owner = {
                    id: ticket.user_id,
                    username: ticket.user_name,
                }
            } else {
                owner = owner.user
            }

            new Ticket(ticketsList, ticket.ticket_index, ticket.cat_id, guild, owner, null, {
                ticketId: ticket.ticket_id,
                createdDate: ticket.open_time,
                users: ticket.users,
                blocked: ticket.blocked,
                blockingDate: ticket.blocking_date,
                name: ticket.ticket_name
            })
        }
    })
}

class Ticket {
    constructor(ticketsList, ticketIndex, categoryId, guild, owner, interaction, restoreData /*NON PRESENTE NEI TICKET NUOVI*/, formData) {
        console.log(ticketsList);
        this.ticketsList = ticketsList;
        this.ticketIndex = ticketIndex;
        this.owner = owner;
        this.guild = guild;
        this.categoryId = categoryId;
        this.users = [];
        this.blocked = 0;
        this.blockingDate = null;
        this.interaction = interaction;
        this.formData = formData;

        if (!restoreData) {
            for (let i = 0; i < ticketsList.length; i++) {
                if (ticketsList[i].owner.id == this.owner.id) {
                    if (ticketsList[i].categoryId == this.categoryId) {
                        console.log(ticketsList[i].ticketIndex)
                        return interaction.reply({ content: `You already have another ticket open in this category, you can get assistance in ${ticketsList[i].ticketChannel}`, ephemeral: true })
                    }
                }
            }

            this.name = `『${this.ticketIndex}』│ ${this.owner.username}`;
            let everyoneRole = this.guild.roles.cache.find(r => r.name === '@everyone');

            this.guild.channels.create({
                name: this.name,
                type: 0,
                parent: CONFIG.allCategory[this.categoryId].parent,
                permissionOverwrites: [
                    {
                        id: everyoneRole.id,
                        deny: [PermissionFlagsBits.ViewChannel],
                    },
                    {
                        id: owner.id,
                        allow: [PermissionFlagsBits.ViewChannel, PermissionFlagsBits.SendMessages]
                    },
                    {
                        id: CONFIG.allCategory[this.categoryId].authRoleId,
                        allow: [PermissionFlagsBits.ViewChannel, PermissionFlagsBits.SendMessages]
                    }
                ]
            }).then(async (ticketChannel) => {
                this.ticketChannel = ticketChannel;
                this.ticketId = ticketChannel.id;
                this.createdDate = new Date();

                interaction.reply({
                    content: `Go to your ticket ${ticketChannel}`,
                    ephemeral: true
                })

                const row = new ActionRowBuilder().addComponents(
                    new ButtonBuilder()
                        .setStyle(ButtonStyle.Danger)
                        .setLabel("🔒 Close ticket")
                        .setCustomId("close")
                )

                // const ticketEmbed = new EmbedBuilder()
                //     .setColor('#95A5A6')
                //     .setAuthor({ name: 'DREAM DEVELOPMENT', iconURL: client.user.displayAvatarURL(), url: client.user.displayAvatarURL() })
                //     .setDescription(CONFIG.allCategory[this.categoryId].message.replace("{user_name}", owner.username))
                //     .setFooter({ text: 'Copyright © by DreamDevelopment', iconURL: client.user.displayAvatarURL() })
                // ;

                const ticketEmbed = await this.BuildFirstMessage(CONFIG.allCategory[this.categoryId].button.label, this.owner.username, formData.tebexId, formData.keymasterName, formData.description);

                await this.ticketChannel.send({ embeds: [ticketEmbed], components: [row] });

                MySQL.query(`INSERT INTO ticket_register (ticket_id, ticket_name, user_id, user_name, ticket_index, open_time, cat_id) VALUES ("${this.ticketId}", "${this.name}", "${this.owner.id}", "${this.owner.username}", ${this.ticketIndex}, "${GetDateFormatted(this.createdDate)}", "${this.categoryId}")`, async (err) => {
                    if (err) {
                        return console.errorLog("[TICKET_CLASS][DATABASE] Error N°1", err);
                    }
                })

                CONFIG.currentIndex += 1;

                if (IsCurrentHourInRange(22, 12)) await this.ticketChannel.send(CONFIG.timeZoneMessage.replace("{user_tag}", "<@" + this.owner.id + ">"));

                this.ticketsList.push(this);
            }).catch((e) => {
                if (e.rawError.code == 50035) {
                    CONFIG.currentIndex += 1;
                    new Ticket(this.ticketsList, CONFIG.currentIndex, this.categoryId, this.guild, this.owner, this.interaction, null, this.formData);
                }
            })
        } else {
            this.ticketId = restoreData.ticketId
            this.ticketChannel = this.guild.channels.cache.get(this.ticketId);
            this.name = restoreData.name;
            this.createdDate = GetDateObject(restoreData.createdDate);
            this.categoryId = this.categoryId;
            this.users = JSON.parse(restoreData.users);
            this.blocked = restoreData.blocked;
            if (restoreData.blockingDate) {
                this.blockingDate = new Date(restoreData.blockingDate.replace(" ", "T"));
            } else {
                this.blockingDate = null
            }

            if (this.ticketChannel != undefined) {
                if (this.blockingDate != null) {
                    this.blockingSchedule = schedule.scheduleJob(this.blockingDate, function () {
                        this.BlockTicket();
                    });
                }
            } else {
                this.CloseTicket("SYSTEM", true);
            }

            this.ticketsList.push(this);
        }


    }

    async AddMessage(msg) {
        let attach = [];
        let file = [];

        await msg.attachments.forEach(attachment => {
            try {
                if (attachment.contentType && attachment.contentType.startsWith("image/")) {
                    request(attachment.proxyURL).pipe(fs.createWriteStream("./static/imageLog/" + attachment.id + "_" + attachment.name))
                    attach.push(attachment.id + "_" + attachment.name);
                } else {
                    request(attachment.url).pipe(fs.createWriteStream("./static/fileLog/" + attachment.id + "_" + attachment.name))
                    file.push([
                        attachment.id + "_" + attachment.name,
                        attachment.name,
                        attachment.size
                    ]);
                }
            } catch (err) {
                console.errorLog("[DISCORD] FILE INVIATO NON VALIDO", err);
            }
        });


        let embeds = []
        if (msg.embeds) {
            for (let i = 0; i < msg.embeds.length; i++) {
                embeds.push({
                    title: msg.embeds[i].author.name.toString().replace(/\\+/g, '/').replace(/"+/g, '\\"').replace(/`+/g, '\\`'),
                    content: msg.embeds[i].description && msg.embeds[i].description != "" ? msg.embeds[i].description.replaceAll("\n", "<br>") : "",
                    footer: msg.embeds[i].footer.text.toString().replace(/\\+/g, '/').replace(/"+/g, '\\"').replace(/`+/g, '\\`'),
                    color: "#" + msg.embeds[i].color.toString(16).padStart(6, '0').toUpperCase()
                })
            }
        }

        let messageContent = msg.content.toString().replace(/\\+/g, '/').replace(/"+/g, '\\"').replace(/`+/g, '\\`');
        MySQL.query(`INSERT INTO backup_messages (ticket_id, message_id, message_content, message_attachments, message_embeds, message_timestamp, author_id, author_lastAvatar, author_lastUsername, message_attachments_file) VALUES (${this.ticketId}, ${msg.id}, "${messageContent}", "${attach.toString()}", '${JSON.stringify(embeds)}', ${msg.createdTimestamp}, "${msg.author.id}", "${msg.author.avatarURL()}", "${msg.author.username}", '${JSON.stringify(file)}')`, async (err) => {
            if (err) return console.errorLog("[DATABASE] Error N°1", err);
        })

        if (!msg.author.bot) { //TODO: aggiungere il controllo su admin
            sendNightWarning(msg);
        }

        if (this.blockingDate) this.StopBlockTimer(msg)
    }


    async BuildFirstMessage(categoryName, userName, tebexId, keymasterName, description) {
        const embed = new EmbedBuilder()
            .setAuthor({
                name: "DREAM DEVELOPMENT",
                iconURL: client.user.displayAvatarURL(),
            })
            .setTitle(`Ticket ${categoryName}`)
            .addFields(
                {
                    name: "Owner name:",
                    value: userName
                },
                {
                    name: "Tebex transaction:",
                    value: tebexId
                },
                {
                    name: "Keymaster name",
                    value: keymasterName
                },
                {
                    name: "Other details",
                    value: description
                },
            )
            .setColor("#2c8aaf")
            .setFooter({
                text: "Copyright © by DreamDevelopment",
                iconURL: client.user.displayAvatarURL(),
            });

        return embed;
    }

    async IsUserAdmin(_user) {
        return await new Promise(async (resolve, reject) => {
            let user = await this.guild.members.cache.find(__user => __user.id == _user.id);
            for (const [key, value] of Object.entries(CONFIG.allCategory)) {
                if (this.categoryId == value.parent) {
                    if (await user.roles.cache.some(role => role.id == value.authRoleId)) {
                        resolve(true);
                    }
                }
            }

            await user.roles.cache.forEach(role => {
                if (role.permissions.has(PermissionFlagsBits.Administrator)) {
                    resolve(true);
                }
            });
            resolve(false);
        })
    }

    async ReplaceUsersTagInMessage(msg) {
        let currentPosition = msg.indexOf('<@');
        while (currentPosition > -1) {
            currentPosition += 2;
            let id = "";
            let endFound = false;

            for (let i = currentPosition; i <= currentPosition + 19; i++) {
                if (msg[i] == ">") {
                    endFound = true;
                    break;
                } else id += msg[i];
            }

            if (endFound) {
                if (parseInt(id)) {
                    let user = await this.guild.members.cache.find(user => user.id == id);
                    msg = msg.replace("<@" + id + ">", `<span class="tag"> ${user ? user.user.username : id} </span>`)
                } else if (id.includes("&")) {
                    let role = await this.guild.roles.cache.find(r => r.id == id.replace("&", ""));
                    msg = msg.replace("<@" + id + ">", `<span class="tag" style='${role ? "background-color:" + decimalToHexColor(role.color) : ""}'> ${role ? role.name : id} </span>`)
                }


            }

            currentPosition = msg.indexOf('<@');

        }

        return msg;
    }

    static CalculateFileSize(size) {
        let count = 0
        while (size >= 1024 && count < units.length) {
            count++;
            size = size / 1024
        }

        return [Math.round(size), units[count]];
    }

    async CloseTicket(userCloser, notExist) {
        while (closeInProgress) await Delay(50);
        closeInProgress = true;
        setTimeout(() => { closeInProgress = false; }, 3000)

        if (!notExist) {
            let isAuth = await this.IsUserAdmin(userCloser);
            if (!isAuth) return "You can't close this ticket";
        }

        let html = `<!DOCTYPE html><html lang="en"><head><meta charset="UTF-8"><meta http-equiv="X-UA-Compatible" content="IE=edge"><meta name="viewport" content="width=device-width, initial-scale=1.0"><script src="https://kit.fontawesome.com/959a1d9bab.js" crossorigin="anonymous"></script><title>Document</title></head><link rel="stylesheet" href="/static/css/ticket.css"><body><div class="nav"><p># ${this.name}</p></div><div class="messages"><div class="initializer"><div class="hashtag"><i class="fas fa-hashtag"></i></div><p class="title">WELCOME TO TICKET # ${this.name}</p><br><p class="date">________________________________________________________________________${this.createdDate.getDate()} ${MONTH_NAMES[this.createdDate.getMonth()]} ${this.createdDate.getFullYear()}________________________________________________________________________</p><br><br><br></div>`;

        MySQL.query(`SELECT * FROM backup_messages WHERE ticket_id = ${this.ticketId}`, async (err, results) => {
            if (err) return console.errorLog("[TICKET][DATABASE] Error N°1", err);

            let d, message, avatar, username, color, id, endFound;
            for (let i = 0; i < results.length; i++) { //TODO: SOSTITUIRE CON UN FOREACH
                message = results[i];

                d = new Date(message.message_timestamp);

                let user = await this.guild.members.cache.find(user => user.id == message.author_id);

                avatar = user ? user.displayAvatarURL() : message.author_lastAvatar;
                username = user ? user.displayName : message.author_lastUsername;
                color = user ? user.displayHexColor : "ffffff"

                let attach = message.message_attachments.split(",");

                let file;
                if (message.message_attachments_file != null && message.message_attachments_file != "") file = JSON.parse(message.message_attachments_file);

                message.message_content = await this.ReplaceUsersTagInMessage(message.message_content)

                html = html + `<div class="message"><div class="avatar" style="background-image: url(${avatar})"></div><div class="author" style="color:${color}">${username}</div><div class="time">${d.getHours()}:${d.getMinutes()}, ${d.getDate()} ${MONTH_NAMES[d.getMonth()]} ${d.getFullYear()}</div><br><br><div class="content">${message.message_content != null ? message.message_content : ""}</div>`

                let embeds = JSON.parse(message.message_embeds);
                for (let j = 0; j < embeds.length; j++) {
                    let embed = embeds[j];
                    html += `<div class="embed" style="border-color:${embed.color}">
                        <div class="embed-title">${embed.title}</div>
                        <div class="embed-description">${embed.content}</div>
                        <div class="embed-footer">${embed.footer}</div>
                    </div>`
                }

                for (let j = 0; j < attach.length; j++) {
                    if (attach[j] != null && attach[j] != "") {
                        html = html + `<img src="http://dreamdev.store:3000/static/imageLog/${attach[j]}">`
                    }
                }

                for (let j = 0; j < file.length; j++) {
                    let [size, unit] = Ticket.CalculateFileSize(file[j][2]);
                    html = html + `<div class="file"><i class="fas fa-file"></i><div class="text"><p class="name">${file[j][1]}</p><p class="size">${(size) + unit}</p></div><button onclick="window.open('http://dreamdev.store:3000/download/${file[j][0]}')"><i class="fas fa-download"></i></button></div>`
                }

                html = html + `</div>`
            }

            html = html + `</div></div></body></html>`

            let self = this;
            fs.writeFile(`ticketLog/ticket_${self.ticketId}.html`, html, async function (err) {
                if (err) return console.errorLog("[TICKET][FILE_SYSTEM] Error N°1", err);

                console.log('[TRANSCRIPT] Trascrizione ticket avvenuta id:' + self.ticketId);

                const row = new ActionRowBuilder().addComponents(
                    new ButtonBuilder()
                        .setURL(`http://dreamdev.store:3000/${self.ticketId}`)
                        .setLabel('view transcription')
                        .setStyle(ButtonStyle.Link)
                )

                const ticketEmbed = new EmbedBuilder()
                    .setColor('#95A5A6')
                    .setTitle('Ticket Closed')
                    .setAuthor({ name: 'DREAM DEVELOPMENT', iconURL: client.user.displayAvatarURL(), url: client.user.displayAvatarURL() })
                    .addFields(
                        { name: '<:dream_ticket_id:1060164365598343178> Ticket ID', value: `${self.ticketIndex}`, inline: true },
                        { name: '<:dream_ticket_name:1060164416211013682> Ticket Name', value: `${self.name}`, inline: true },
                        { name: '<:dream_ticket_category:1060164197255749634> Ticket Category', value: `${CONFIG.allCategory[self.categoryId]?.button.label}`, inline: true },
                        { name: '<:dream_ticket_open:1060164459835957269> Opened by', value: `<@${self.owner ? self.owner.id : "UNDEFINED"}>`, inline: true },
                        { name: '<:dream_ticket_time:1060164574092996608> Open time', value: `<t:${self.ticketChannel ? self.ticketChannel.createdTimestamp.toString().slice(0, -3) : '0000000000'}>`, inline: true },
                        { name: '<:dream_ticket_close:1060164291275264061> Closed by', value: `${userCloser}`, inline: true },
                    )
                    .setTimestamp()
                    .setFooter({ text: 'Copyright © by DreamDevelopment', iconURL: client.user.displayAvatarURL() });

                let sendchannel = await self.guild.channels.cache.get(CONFIG.tranScriptRoom);
                await sendchannel.send({
                    embeds: [ticketEmbed],
                    components: [row]
                });

                closeInProgress = false;

                const index = self.ticketsList.indexOf(self);
                if (index !== -1) {
                    self.ticketsList.splice(index, 1);
                }

                try {
                    if (self.ticketChannel && !notExist) self.ticketChannel.delete();
                } catch (err) {
                    console.error("[ERRORE] ERRORE ELIMINAZIONE STANZA");
                }

                MySQL.query(`DELETE FROM backup_messages WHERE ticket_id = ${self.ticketId}`, async (err) => {
                    if (err) return console.errorLog("[TICKET][DATABASE] Error N°3", err);
                })

                MySQL.query(`UPDATE ticket_register SET open = 0 WHERE ticket_id = ${self.ticketId}`, async (err) => {
                    if (err) return console.errorLog("[TICKET][DATABASE] Error N°4", err);
                })
            });
        })
    }

    async AddUserToTicket(user, targetUserId) {
        if (!(await this.IsUserAdmin(user))) return "You can't do this action";

        let userToAdd = await this.guild.members.cache.find(user => user.id == targetUserId);

        this.ticketChannel.permissionOverwrites.edit(userToAdd, { //TODO: DA FARE UN CONFIG
            'SendMessages': true,
            'ViewChannel': true,
            'ReadMessageHistory': true
        })

        if (!this.users.includes(targetUserId)) this.users.push(targetUserId);
        else return `${userToAdd} already added to this ticket`;

        MySQL.query(`UPDATE ticket_register SET users = '${JSON.stringify(this.users)}' WHERE ticket_id = '${this.ticketId}'`, (err) => {
            if (err) return console.errorLog("[TICKET][DATABASE] Error N°X2", err)
        })

        return `The user ${userToAdd} has been added`;
    }

    async StartBlockTimer(interaction) {
        interaction.reply({ content: `Hi ${this.owner}, we need your response in 48h, otherwise we will reconsider your status as resolved and proceed with closing the ticket.` });

        const now = new Date();
        const blockingDate = new Date(now.getTime() + 48 * 60 * 60 * 1000);

        setTimeout(() => {
            this.blockingDate = blockingDate;
        }, 3000)


        let self = this;
        MySQL.query(`UPDATE ticket_register SET blocking_date = '${blockingDate.toISOString().slice(0, 19).replace('T', ' ')}' WHERE ticket_id = '${this.ticketId}'`, (err) => {
            if (err) return console.errorLog("[TICKET][DATABASE] Error N°X2", err)
            this.blockingSchedule = schedule.scheduleJob(blockingDate, function () {
                self.BlockTicket();
            });
        })
    }

    async BlockTicket() {
        this.ticketChannel.permissionOverwrites.edit(this.owner, { //TODO: DA FARE UN CONFIG
            'SendMessages': false,
            'ViewChannel': true,
            'ReadMessageHistory': true
        })

        for (let i = 0; i < this.users; i++) {
            let user = await this.guild.members.cache.find(_user => _user.id == this.users[i]);
            interaction.channel.permissionOverwrites.edit(user, { //TODO: DA FARE UN CONFIG
                'SendMessages': false,
                'ViewChannel': true,
                'ReadMessageHistory': true
            })
        }

        this.blockingDate = null;
        this.blocked = 1;

        MySQL.query(`UPDATE ticket_register SET blocking_date = NULL, blocked = ${this.blocked} WHERE ticket_id = '${this.ticketId}'`, (err) => {
            if (err) return console.errorLog("[TICKET][DATABASE] Error N°X4", err)
        })

        this.ticketChannel.send(`Hi ${this.owner} We did not receive a response, consequently the ticket was blocked.`)
    }

    async StopBlockTimer() {
        if (!this.blockingDate) return;

        this.blockingSchedule.cancel();
        this.blockingDate = null;

        MySQL.query(`UPDATE ticket_register SET blocking_date = NULL WHERE ticket_id = '${this.ticketId}'`, (err) => {
            if (err) return console.errorLog("[TICKET][DATABASE] Error N°X5", err)
        })
    }

}

module.exports = { Ticket, ReloadExistingTickets }