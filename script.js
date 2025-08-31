import { initializeApp } from "https://www.gstatic.com/firebasejs/11.6.1/firebase-app.js";
import { getAuth, signInAnonymously, onAuthStateChanged } from "https://www.gstatic.com/firebasejs/11.6.1/firebase-auth.js";
import { getFirestore, collection, addDoc, onSnapshot, query, serverTimestamp } from "https://www.gstatic.com/firebasejs/11.6.1/firebase-firestore.js";

// Variáveis globais fornecidas pelo ambiente
const appId = typeof __app_id !== 'undefined' ? __app_id : 'default-app-id';
const firebaseConfig = typeof __firebase_config !== 'undefined' ? JSON.parse(__firebase_config) : {};
const initialAuthToken = typeof __initial_auth_token !== 'undefined' ? __initial_auth_token : null;

let db, auth, userId;

// ------------------ Funções de Utilitário ------------------
function showNotification(title, message) {
    document.getElementById('modal-title').innerText = title;
    document.getElementById('modal-message').innerText = message;
    document.getElementById('notification-modal').classList.remove('hidden');
    document.getElementById('notification-modal').classList.add('flex');
}

function hideNotification() {
    document.getElementById('notification-modal').classList.remove('flex');
    document.getElementById('notification-modal').classList.add('hidden');
}

// ------------------ Inicialização do Firebase e Autenticação ------------------
async function initializeFirebase() {
    try {
        const app = initializeApp(firebaseConfig);
        auth = getAuth(app);
        db = getFirestore(app);

        onAuthStateChanged(auth, async (user) => {
            if (user) {
                userId = user.uid;
                console.log("Usuário autenticado:", userId);
                document.getElementById('user-info').innerText = `ID do Usuário: ${userId}`;
                document.getElementById('user-info-mobile').innerText = `ID do Usuário: ${userId}`;
                document.getElementById('user-info').classList.remove('hidden');

                // Carrega as doações após a autenticação
                loadDonations();
            } else {
                console.log("Nenhum usuário logado. Iniciando sessão anônima...");
                await signInAnonymously(auth);
            }
        });

    } catch (error) {
        console.error("Erro ao inicializar Firebase:", error);
        showNotification("Erro de Conexão", "Não foi possível conectar ao banco de dados. Tente novamente mais tarde.");
    }
}

// ------------------ Lógica da Aplicação ------------------
// Função para publicar uma nova doação
async function submitDonation(event) {
    event.preventDefault();
    if (!db || !userId) {
        console.error("Erro: Banco de dados ou ID do usuário não estão disponíveis.");
        showNotification("Erro de Doação", "Aguarde o carregamento do sistema e tente novamente.");
        return;
    }

    const doadorNome = document.getElementById('doador-nome').value;
    const alimentoNome = document.getElementById('alimento-nome').value;
    const quantidade = document.getElementById('quantidade').value;
    const validade = document.getElementById('validade').value;
    const observacoes = document.getElementById('observacoes').value;

    try {
        await addDoc(collection(db, `artifacts/${appId}/public/data/doacoes`), {
            doadorNome: doadorNome,
            alimentoNome: alimentoNome,
            quantidade: quantidade,
            validade: validade,
            observacoes: observacoes,
            criadoEm: serverTimestamp(),
            doadorId: userId // Adiciona o ID do doador para rastreamento
        });

        document.getElementById('donation-form').reset();
        showNotification("Sucesso!", "Sua doação foi publicada e está visível para as instituições de caridade.");

    } catch (error) {
        console.error("Erro ao publicar doação:", error);
        showNotification("Erro ao Doar", "Ocorreu um erro ao publicar sua doação. Tente novamente.");
    }
}

// Função para carregar e exibir as doações em tempo real
function loadDonations() {
    if (!db || !userId) {
        console.error("Erro: Banco de dados ou ID do usuário não estão disponíveis. Não é possível carregar as doações.");
        return;
    }

    const feedContainer = document.getElementById('donations-feed');
    const q = query(collection(db, `artifacts/${appId}/public/data/doacoes`));

    onSnapshot(q, (snapshot) => {
        feedContainer.innerHTML = ''; // Limpa o feed
        if (snapshot.empty) {
            feedContainer.innerHTML = '<p class="col-span-full text-center text-light-text">Nenhuma doação disponível no momento. Volte em breve!</p>';
            return;
        }

        snapshot.forEach((doc) => {
            const data = doc.data();
            const donationCard = document.createElement('div');
            donationCard.classList.add('bg-white', 'p-6', 'rounded-xl', 'shadow-md', 'flex', 'flex-col', 'items-center', 'text-center');
            
            const validade = data.validade.split('-').reverse().join('/');
            
            donationCard.innerHTML = `
                <i class="fas fa-utensils text-5xl text-secondary mb-4"></i>
                <h4 class="text-2xl font-bold mb-2">${data.alimentoNome}</h4>
                <p class="text-gray-700 mb-1"><strong>Doador:</strong> ${data.doadorNome}</p>
                <p class="text-gray-700 mb-1"><strong>Quantidade:</strong> ${data.quantidade}</p>
                <p class="text-gray-700 mb-1"><strong>Validade:</strong> ${validade}</p>
                <p class="text-sm text-gray-500 mt-2">ID do Doador: <br>${data.doadorId || 'não disponível'}</p>
            `;
            feedContainer.appendChild(donationCard);
        });
    }, (error) => {
        console.error("Erro ao carregar doações:", error);
        showNotification("Erro", "Não foi possível carregar as doações. Por favor, tente recarregar a página.");
    });
}

// ------------------ Event Listeners e Inicialização ------------------
document.addEventListener('DOMContentLoaded', () => {
    initializeFirebase();
    document.getElementById('donation-form').addEventListener('submit', submitDonation);
    document.querySelector('.menu-toggle').addEventListener('click', function() {
        document.querySelector('.mobile-nav').classList.toggle('hidden');
    });
    document.getElementById('modal-close-btn').addEventListener('click', hideNotification);
});

