const { IsCurrentHourInRange, getTimeDifferenceInMinutes } = require('../module/default');

let userWarningNight = {} //salva quando gli è stato inviato l'ultima volta il timeZoneEphemeralMessage

let sendNightWarning = async (msg) => {
    if (IsCurrentHourInRange(23, 12)) {
        const now = new Date();

        if (!userWarningNight[msg.author.id] || getTimeDifferenceInMinutes(userWarningNight[msg.author.id], now) > 30) {
            userWarningNight[msg.author.id] = now;
            try {
                msg.author.send({
                    ephemeral: true,
                    content: global.CONFIG.timeZoneEphemeralMessage
                })
            } catch (err) {
                // if (err.rawError.code != 50007) {
                console.errorLog("[NIGHT_WARNING][DISCORD] Error N°1", err);
                // }
            }
        }
    }
}

module.exports = { sendNightWarning }