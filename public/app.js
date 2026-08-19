const SCRIPT_URL = 'https://script.google.com/macros/s/AKfycbxqbvGoaVoLYUa7igYSthIdV_T3fFQ8g3QlUYCg_PJupv86cQ6OgSCO81PbAe9AKkw/exec';

document.addEventListener('DOMContentLoaded', () => {
    // RSVP Form Logic
    const rsvpForm = document.getElementById('rsvp-form');
    const rsvpMessage = document.getElementById('rsvp-message');

    if (rsvpForm) {
        rsvpForm.addEventListener('submit', async (e) => {
            e.preventDefault();

            const btn = rsvpForm.querySelector('button');
            const originalText = btn.innerText;
            btn.innerText = 'Enviando...';
            btn.disabled = true;

            const data = {
                nome: document.getElementById('nome').value,
                whatsapp: document.getElementById('whatsapp').value,
                adultos: document.getElementById('adultos').value,
                criancas: document.getElementById('criancas').value
            };

            try {
                const response = await fetch(SCRIPT_URL, {
                    method: 'POST',
                    mode: 'no-cors', // O Google Apps Script retorna redirect 302 que o fetch não segue com CORS.
                    headers: {
                        'Content-Type': 'application/json'
                    },
                    body: JSON.stringify({
                        action: 'rsvp',
                        data: data
                    })
                });

                // Com no-cors a resposta é opaca, assumimos sucesso se não der erro de rede
                rsvpMessage.innerText = 'Presença confirmada com sucesso! Obrigado!';
                rsvpMessage.className = 'message success';
                rsvpMessage.classList.remove('hidden');
                rsvpForm.reset();
            } catch (err) {
                rsvpMessage.innerText = 'Erro ao enviar. Tente novamente mais tarde.';
                rsvpMessage.className = 'message error';
                rsvpMessage.classList.remove('hidden');
            } finally {
                btn.innerText = originalText;
                btn.disabled = false;
            }
        });
    }

    // Carregar Presentes
    const presentesGrid = document.getElementById('presentes-grid');
    const loadingPresentes = document.getElementById('loading-presentes');

    async function loadPresentes() {
        if (!presentesGrid) return;

        try {
            const response = await fetch(SCRIPT_URL);
            const json = await response.json();

            loadingPresentes.classList.add('hidden');

            if (json.success) {
                renderPresentes(json.presentes);
            } else {
                presentesGrid.innerHTML = '<p class="error">Erro ao carregar lista de presentes.</p>';
            }
        } catch (err) {
            loadingPresentes.classList.add('hidden');
            presentesGrid.innerHTML = '<p class="error">Não foi possível carregar os presentes.</p>';
        }
    }

    function renderPresentes(presentes) {
        presentesGrid.innerHTML = '';

        if (presentes.length === 0) {
            presentesGrid.innerHTML = '<p>Nenhum presente na lista ainda.</p>';
            return;
        }

        presentes.forEach(p => {
            const isReserved = p.status === 'Reservado';

            const card = document.createElement('div');
            card.className = `card ${isReserved ? 'reserved' : ''}`;

            card.innerHTML = `
                <img src="${p.imagem}" alt="${p.nome}" class="card-img" onerror="this.src='assets/placeholder-gift.png'">
                <div class="card-content">
                    <h3 class="card-title">${p.nome}</h3>
                    <a href="${p.link}" target="_blank" class="card-link">Ver na Loja</a>
                    <button class="btn btn-primary" onclick="openReservaModal('${p.id}', '${p.nome.replace(/'/g, "\\'")}')" ${isReserved ? 'disabled' : ''}>
                        ${isReserved ? `Reservado por ${p.reservadoPor}` : 'Reservar Presente'}
                    </button>
                </div>
            `;

            presentesGrid.appendChild(card);
        });
    }

    loadPresentes();

    // Modal Logic
    const modal = document.getElementById('reserva-modal');
    const closeBtn = document.querySelector('.close-modal');
    const reservaForm = document.getElementById('reserva-form');
    const reservaMessage = document.getElementById('reserva-message');

    window.openReservaModal = function (id, nome) {
        document.getElementById('presente-id').value = id;
        document.getElementById('presente-nome-modal').innerText = nome;
        modal.classList.remove('hidden');
        reservaMessage.classList.add('hidden');
        reservaForm.reset();
    };

    if (closeBtn) {
        closeBtn.addEventListener('click', () => {
            modal.classList.add('hidden');
        });
    }

    window.addEventListener('click', (e) => {
        if (e.target === modal) {
            modal.classList.add('hidden');
        }
    });

    if (reservaForm) {
        reservaForm.addEventListener('submit', async (e) => {
            e.preventDefault();

            const btn = reservaForm.querySelector('button');
            const originalText = btn.innerText;
            btn.innerText = 'Reservando...';
            btn.disabled = true;

            const data = {
                id: document.getElementById('presente-id').value,
                nome: document.getElementById('reserva-nome').value
            };

            try {
                const response = await fetch(SCRIPT_URL, {
                    method: 'POST',
                    mode: 'no-cors',
                    headers: {
                        'Content-Type': 'application/json'
                    },
                    body: JSON.stringify({
                        action: 'reserve_gift',
                        data: data
                    })
                });

                reservaMessage.innerText = 'Reserva efetuada com sucesso!';
                reservaMessage.className = 'message success';
                reservaMessage.classList.remove('hidden');

                setTimeout(() => {
                    modal.classList.add('hidden');
                    // Reload list visually (simulated)
                    loadPresentes();
                }, 2000);

            } catch (err) {
                reservaMessage.innerText = 'Erro ao reservar. Tente novamente.';
                reservaMessage.className = 'message error';
                reservaMessage.classList.remove('hidden');
            } finally {
                btn.innerText = originalText;
                btn.disabled = false;
            }
        });
    }
});
