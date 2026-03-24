const { Events, EmbedBuilder, ApplicationCommandOptionType, PermissionFlagsBits } = require('discord.js')

const PAYPAL = {
    message: "Hello, Thank you for the purchase you are about to make.\nThis is my **Paypal**, before buying make sure you have selected the ***Friends and Family*** option and immediately send the screenshot of the transaction in the ticket!",
    link: {
        ["494947975768834061"]: "https://paypal.me/DreamOtakumapping?country.x=IT&locale.x=en_EN", //otaku
        ["497754081063075868"]: "https://paypal.me/simonequattromini?country.x=IT&locale.x=en_EN", //quattro
    }
}

let startPayPal = async () => {
    console.log("[PAYPAL] Module started");
    client.application.commands?.create({
        name: "pp",
        description: "Send Paypal link",
        options: [
            {
                name: "user",
                description: "the user to add",
                required: false,
                type: ApplicationCommandOptionType.User
            }
        ]
    })
}

async function PPInteraction(interaction) {
    let user = await interaction.guild.members.cache.find(user => user.id == interaction.user.id);

    let isAuth = false

    for (const [key, value] of Object.entries(CONFIG.allCategory)) {
        if (interaction.channel.parentId == value.parent) {
            if (await user.roles.cache.some(role => role.id == value.authRoleId)) {
                isAuth = true
            }
            break
        }
    }


    if (!isAuth) {
        await user.roles.cache.forEach(role => {
            if (role.permissions.has(PermissionFlagsBits.Administrator)) {
                isAuth = true
            }
        });

    }


    if (isAuth) {
        if (interaction.options.getUser("user")) {
            let link = PAYPAL.link[interaction.options.getUser("user").id.toString()]
            if (!link) {
                interaction.reply({
                    content: "Invalid user",
                    ephemeral: true
                })
                return
            }


            const ppEmbed = new EmbedBuilder()
                .setColor('#95A5A6')
                .setAuthor({ name: 'DREAM DEVELOPMENT', iconURL: client.user.displayAvatarURL(), url: client.user.displayAvatarURL() })
                .addFields(
                    { name: `PayPal`, value: PAYPAL.message + "\n" + link },
                )
                .setFooter({ text: 'Copyright © by DreamDevelopment', iconURL: client.user.displayAvatarURL() })
                ;


            interaction.reply({ embeds: [ppEmbed] })
        } else {
            let link = PAYPAL.link[user.id.toString()]
            if (!link) {
                interaction.reply({
                    content: "You don't have your pp, insert a user with valid pp",
                    ephemeral: true
                })
                return
            }


            const ppEmbed = new EmbedBuilder()
                .setColor('#95A5A6')
                .setAuthor({ name: 'DREAM DEVELOPMENT', iconURL: client.user.displayAvatarURL(), url: client.user.displayAvatarURL() })
                .addFields(
                    { name: `PayPal`, value: PAYPAL.message + "\n" + link },
                )
                .setFooter({ text: 'Copyright © by DreamDevelopment', iconURL: client.user.displayAvatarURL() })
                ;


            interaction.reply({ embeds: [ppEmbed] })
        }
    } else {
        interaction.reply({
            content: "You are not authorized",
            ephemeral: true
        })
    }
}

module.exports = { startPayPal, PPInteraction };