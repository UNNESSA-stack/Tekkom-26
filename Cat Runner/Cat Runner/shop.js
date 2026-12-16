
// Mengambil Total Coin
let permanentCoin = Number(
    localStorage.getItem('catRunnerTotalCoin')
) || 0;

// Mengambil data karakter yang sudah dimiliki
let ownedCharacters = JSON.parse(
    localStorage.getItem('catRunnerOwnedCharacters')
) || ['orange'];

// Menampilkan Total Coin
const coinDisplay = document.getElementById('total-coin');

function updateCoinDisplay() {
    coinDisplay.textContent = permanentCoin;
}

// Memperbarui tombol berdasarkan kepemilikan
function updateShop() {
    const buttons = document.querySelectorAll('.buy-button');

    buttons.forEach(button => {
        const character = button.dataset.character;

        if (ownedCharacters.includes(character)) {
            button.textContent = 'OWNED';
            button.disabled = true;
        } else {
            button.textContent = 'BUY';
            button.disabled = false;
        }
    });
    updateSelection();
}

// Fungsi membeli karakter
function buyCharacter(character, price) {

    // Memeriksa apakah karakter sudah dimiliki
    if (ownedCharacters.includes(character)) {
        alert('Kamu sudah memiliki karakter ini!');
        return;
    }

    // Memeriksa kecukupan Coin
    if (permanentCoin < price) {
        alert('Coin kamu tidak cukup!');
        return;
    }

    // Mengurangi saldo Coin
    permanentCoin -= price;

    // Menambahkan karakter ke daftar kepemilikan
    ownedCharacters.push(character);

    // Menyimpan data ke localStorage
    localStorage.setItem(
        'catRunnerTotalCoin',
        permanentCoin
    );

    localStorage.setItem(
        'catRunnerOwnedCharacters',
        JSON.stringify(ownedCharacters)
    );

    // Memperbarui tampilan
    updateCoinDisplay();
    updateShop();

    alert('Pembelian berhasil!');
}

// Mengaktifkan tombol BUY
document.querySelectorAll('.buy-button').forEach(button => {

    button.addEventListener('click', function() {

        const character = this.dataset.character;
        const price = Number(this.dataset.price);

        buyCharacter(character, price);

    });

});



// Mengambil karakter yang sedang dipilih
let selectedCharacter = localStorage.getItem(
    'catRunnerSelectedCharacter'
) || 'orange';

// Mengatur tombol SELECT
function updateSelection() {

    document.querySelectorAll('.select-button').forEach(button => {

        const character = button.dataset.character;

        if (character === selectedCharacter) {
            button.textContent = 'SELECTED';
            button.disabled = true;
        } else {
            button.textContent = 'SELECT';
            button.disabled = false;
        }

        // Karakter yang belum dimiliki tidak bisa dipilih
        if (!ownedCharacters.includes(character)) {
            button.disabled = true;
        }

    });

}

// Memilih karakter
document.querySelectorAll('.select-button').forEach(button => {

    button.addEventListener('click', function() {

        const character = this.dataset.character;

        if (!ownedCharacters.includes(character)) {
            alert('Kamu belum memiliki karakter ini!');
            return;
        }

        selectedCharacter = character;

        localStorage.setItem(
            'catRunnerSelectedCharacter',
            selectedCharacter
        );

        updateSelection();

    });

});

// Menampilkan data saat halaman dibuka
updateCoinDisplay();
updateShop();