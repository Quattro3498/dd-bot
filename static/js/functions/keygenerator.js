function gcd(a, b) {
    while (b !== 0) {
        let temp = b;
        b = a % b;
        a = temp;
    }
    return a;
}

// Funzione per calcolare l'inverso modulare
function modInverse(a, m) {
    let m0 = m, x0 = 0, x1 = 1;

    if (m === 1) return 0;

    while (a > 1) {
        let q = Math.floor(a / m);
        let t = m;

        m = a % m;
        a = t;
        t = x0;

        x0 = x1 - q * x0;
        x1 = t;
    }

    if (x1 < 0) x1 += m0;

    return x1;
}

function generateRandomNpub(phi) {
    let npub;
    do {
        // Genera un numero casuale tra 2 e phi - 1
        npub = Math.floor(Math.random() * (phi - 2)) + 2;  
    } while (gcd(npub, phi) !== 1);  // Continua fino a trovare uno coprimo
    return npub;
}

// Funzione per generare chiavi pubbliche e private
function KeyGenerator(_p, _q) {
    const _n = _p * _q;
    const phi = (p - 1) * (q - 1); // phi(n) = 4680
    let _npub;
    do {
        // Genera un numero casuale tra 2 e phi - 1
        _npub = Math.floor(Math.random() * (phi - 2)) + 2;  
    } while (gcd(_npub, phi) !== 1);  // Continua fino a trovare uno coprimo
    const _npriv = modInverse(_npub, phi);
    
    return { _n, _npub, _npriv };
}