let changeUserNickname = async (member, nickname) => {
    try {
        if (nickname) nickname = member.user.tag;

        await member.setNickname(nickname);
    } catch (error) {
        console.error(error);
        console.log('Non posso cambiare il soprannome di questo utente. Assicurati che il mio ruolo sia più alto.');
    }
}

module.exports = { changeUserNickname }