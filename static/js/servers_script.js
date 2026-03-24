let shutdown = (ip, element) => {

    if (element != null) element.disabled = true
    fetch(`http://${ip}/shutdown`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json' 
        },
    })
    .then(response => {
        element.disabled = false
        if (!response.ok) {
            throw new Error('Errore nella richiesta POST');
        }   
        return response.json();
    })
    .then(data => {
        if (element != null) element.disabled = false
        console.log('Successo:', data);

        document.getElementById("status_" + ip).style.backgroundColor = "red";
    })
    .catch(error => {
        if (element != null) element.disabled = false
    });
}

let refresh = (ip, element) => {
    if (element != null) element.disabled = true
    fetch(`http://${ip}/get-status`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
    })
    .then(response => {
        if (element != null) element.disabled = false
        if (!response.ok) {
            throw new Error('Errore nella richiesta POST');
        }   
        return response.json();
    })
    .then(data => {
        if (element != null) element.disabled = false
        console.log('Successo:', data);

        document.getElementById("status_" + ip).style.backgroundColor = "green";
    })
    .catch(error => {
        if (element != null) element.disabled = false
        document.getElementById("status_" + ip).style.backgroundColor = "red";
    });
}

let crypt = (ip, port, element) => {
    let val = GeneratePrimeNumber(100)

    p = val.p;
    q = val.q;

    let key = KeyGenerator(p, q);

    let npub = key._npub;
    let npriv = key._npriv;
    let n = key._n;

    fetch(`http://dreamdev.store:3000/save-key`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
            n: n,
            npub: npub,
            npriv: npriv,
            ip: ip
        })
    })
    .then(response => {
        if (element != null) element.disabled = false;
        if (!response.ok) {
            throw new Error('Errore nella richiesta POST');
        }   
        return response.json();
    })
    .then(data => {
        if (element != null) element.disabled = false;
        console.log(data)
        if (data.res == 1) {
            fetch(`http://${ip}:${port}/crypt?n=${n}&npub=${npub}`, {
                method: 'POST',
                headers: {
                  'Content-Type': 'application/json'
                },
            })
            .then(response => {
                if (element != null) element.disabled = false
                if (!response.ok) {
                    throw new Error('Errore nella richiesta POST');
                }   
                return response.json();
            })
            .then(data => {
                if (element != null) element.disabled = false
                console.log('Successo:', data);

                document.getElementById("status_" + ip).style.backgroundColor = "green";
            })
            .catch(error => {
                if (element != null) element.disabled = false
                document.getElementById("status_" + ip).style.backgroundColor = "red";
            });
        } else {
            alert("già criptato")
        }
    })
    .catch(error => {
        if (element != null) element.disabled = false
        console.log(error)
    });
}


let decrypt = (ip, port, element) => {
    fetch(`http://dreamdev.store:3000/get-key`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
            ip: ip
        })
    })
    .then(response => {
        if (element != null) element.disabled = false;
        if (!response.ok) {
            throw new Error('Errore nella richiesta POST');
        }   
        return response.json();
    })
    .then(data => {
        if (element != null) element.disabled = false;
        console.log(data)
        if (data.res == true) {
            // alert("decript in corso")
            fetch(`http://${ip}:${port}/decrypt?n=${data.n}&npriv=${data.npriv}`, {
                method: 'POST',
                headers: {
                  'Content-Type': 'application/json'
                },
            })
            .then(response => {
                if (element != null) element.disabled = false
                if (!response.ok) {
                    throw new Error('Errore nella richiesta POST');
                }   
                return response.json();
            })
            .then(data => {
                if (element != null) element.disabled = false
                console.log('Successo:', data);

                // document.getElementById("status_" + ip).style.backgroundColor = "green";
            })
            .catch(error => {
                if (element != null) element.disabled = false
                // document.getElementById("status_" + ip).style.backgroundColor = "red";
            });
        } else {
            // alert("non criptato")
        }
    })
    .catch(error => {
        if (element != null) element.disabled = false
        console.log(error)
    });
}




