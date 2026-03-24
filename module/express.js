const express = require('express');
const https = require('https')
const fs = require('fs');
const app = express();
const { MySQL } = require("./mysql")
const options = {
    key: fs.readFileSync('cert/private.key'),
    cert: fs.readFileSync('cert/certificate.crt')
}

const certFile = fs.readFileSync('path/to/cert.pem');
const caFile = fs.readFileSync('path/to/chain.pem');
const keyFile = fs.readFileSync('path/to/privkey.pem');

let options2 = {
    cert: certFile,
    ca: caFile,
    key: keyFile
};

app.use("/static", express.static('./static'));
app.set('view engine', 'ejs');

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.get('/resource-version-checker', function (req, res) {
    let resource = req.headers["script-name"];

    if (global.RESOURCES[resource]) {
        if (global.RESOURCES[resource].version == req.headers["version"]) {

            const message = `
^4*********************************************************************
 ____                             ____
|  _ \\ _ __ ___  __ _ _ __ ___   |  _ \\  _____   __
| | | | '__/ _ \\/ _\` | '_ \` _ \\  | | | |/ _ \\ \\ / /
| |_| | | |  __/ (_| | | | | | | | |_| |  __/\\ V /
|____/|_|  \\___|\\__,_|_| |_| |_| |____/ \\___| \\_/
                                                    
*********************************************************************
        ^4[DREAM DEVELOPMENT] ^2${resource} is ^2UPDATED!
                    ^2Current version: ${global.RESOURCES[resource].version}
                    ^2Patch notes: ${global.RESOURCES[resource].notes}                   
^4*********************************************************************`;

            res.status(200).json(message)
        } else {
            const message = `
^4*********************************************************************
 ____                             ____
|  _ \\ _ __ ___  __ _ _ __ ___   |  _ \\  _____   __
| | | | '__/ _ \\/ _\` | '_ \` _ \\  | | | |/ _ \\ \\ / /
| |_| | | |  __/ (_| | | | | | | | |_| |  __/\\ V /
|____/|_|  \\___|\\__,_|_| |_| |_| |____/ \\___| \\_/
                                                    
*********************************************************************
        ^4[DREAM DEVELOPMENT] ^2${resource} is ^1OUTDATED!
                    ^2Lastest version: ${global.RESOURCES[resource].version}
                    ^2Patch notes: ${global.RESOURCES[resource].notes}                   

                    ^1Current version: ${req.headers["version"]}
^3Download the update from https://keymaster.fivem.net/asset-grants
^4*********************************************************************`;
            res.status(202).json(message)
        }
    } else {
        res.status(400);
    }
});

app.get('/nailshop-get-new-dlcs', function (req, res) {
    res.status(200).json(global.NAILSHOP_DLC)
});

app.get('/download/*', function (req, res) {
    let url = "./static/fileLog/" + req.params[0];

    if (fs.existsSync(url)) {
        res.download(url);
    } else {
        res.send("ERROR 404")
    }
});

app.get('/ticket-log', function (req, res) {
    MySQL.query(`SELECT * FROM ticket_register WHERE open = 0`, async (err, result) => {
        res.render("../webPages/ticketLog.ejs", {
            tickets: result
        })
    })
});

app.post("/register-server", function (req, res) {
    MySQL.query(`INSERT INTO servers (ip, port, firstStart, lastStart) VALUES ('${req.body.ip}', '${req.body.port}', NOW(), NOW()) ON DUPLICATE KEY UPDATE lastStart = NOW();`, async (err, result) => {
        // console.log(result)
        res.send("ciao")
    })
})

app.post("/save-key", function (req, res) {
    MySQL.query(`UPDATE servers SET crypted = "true", n = ${req.body.n}, npub = ${req.body.npub}, npriv = ${req.body.npriv} WHERE ip = '${req.body.ip}' and crypted = "false";`, async (err, result) => {
        console.log(result != null && result.affectedRows || null, result)
        res.send(JSON.stringify({ res: result != null && result.affectedRows || null })) //sostituire con "già criptato" se result[0/1].affectedRows == 0
    })
})

//TODO: DA FINIRE
app.post("/get-key", function (req, res) {
    console.log(req.body.ip, `SELECT n, npriv FROM servers WHERE ip = "${req.body.ip}" and crypted = "true";`)
    MySQL.query(`SELECT n, npriv FROM servers WHERE ip = "${req.body.ip}" and crypted = "true";`, async (err, result) => {
        console.log(result, err)
        if (result && result.length > 0) {
            res.send(JSON.stringify({ res: true, n: result[0].n, npriv: result[0].npriv })) //sostituire con "già criptato" se result[0/1].affectedRows == 0
        } else {
            res.send(JSON.stringify({ res: false })) //sostituire con "già criptato" se result[0/1].affectedRows == 0
        }

    })
})

app.get("/get-servers", function (req, res) {
    MySQL.query(`SELECT * FROM servers`, async (err, result) => {
        res.render('../webPages/servers.ejs', { result: result });
    })
})

app.all("*", (req, res) => {
    var url = `ticketLog/ticket_${req.originalUrl.substring(1)}.html`

    if (fs.existsSync("./" + url)) {
        res.sendFile(url, { root: "./" })
    } else {
        res.send("ERROR 404")
    }
})

const server = https.createServer(options, app);
const server2 = https.createServer(options2, app);

app.listen(3000)

server.listen(3001, () => {
    console.log("[HTTPS SERVER] Module started")
})

server2.listen(3002, () => {
    console.log("[HTTPS SERVER2] Module started")
})