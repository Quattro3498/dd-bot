const isPrime = (num) => {
    for(let i = 2, s = Math.sqrt(num); i <= s; i++) {
        if(num % i === 0) return false;
    }
    return num > 1;
}

// Funzione per generare un numero primo casuale fino a maxVal
function getRandomPrime(maxVal) {
    let prime = 0;
    while (!isPrime(prime)) {
        prime = Math.floor(Math.random() * maxVal) + 1;
    }

    return prime
}

// Funzione per generare due numeri primi diversi e calcolare v
function GeneratePrimeNumber(maxVal) {
    let p = 0, q = 0;
    
    // Genera due numeri primi diversi
    while (p == q) {
        p = getRandomPrime(maxVal);
        q = getRandomPrime(maxVal);
    }
    
    return { p, q };
}