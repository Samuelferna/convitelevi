const SCRIPT_URL = 'https://script.google.com/macros/s/AKfycbygR75hJPouQmMlvIh5iFCJMhrcWIeLrVrGnT2L62yauFyKDFykQTU3umnm2vZIZnyzmQ/exec';

document.addEventListener('DOMContentLoaded', () => {
    // RSVP Form Logic
    const rsvpForm = document.getElementById('rsvp-form');
    const rsvpMessage = document.getElementById('rsvp-message');

    const adultosInput = document.getElementById('adultos');
    const criancasInput = document.getElementById('criancas');
    const nomesAdultosContainer = document.getElementById('nomes-adultos-container');
    const nomesCriancasContainer = document.getElementById('nomes-criancas-container');

    function updateNomesInputs() {
        if (!adultosInput || !criancasInput) return;
        const numAdultos = parseInt(adultosInput.value) || 1;
        const numCriancas = parseInt(criancasInput.value) || 0;

        // Salva os valores atuais
        const prevAdultosValues = Array.from(nomesAdultosContainer.querySelectorAll('input')).map(el => el.value);
        const prevCriancasValues = Array.from(nomesCriancasContainer.querySelectorAll('input')).map(el => el.value);

        nomesAdultosContainer.innerHTML = '';
        if (numAdultos > 1) {
            nomesAdultosContainer.style.display = 'block';
            for (let i = 2; i <= numAdultos; i++) {
                const val = prevAdultosValues[i - 2] || '';
                nomesAdultosContainer.innerHTML += `
                    <label style="margin-top: 10px; display: block; font-size: 0.9em; margin-bottom: 5px;">Nome do Adulto ${i}</label>
                    <input type="text" class="nome-adulto-extra" placeholder="Nome do acompanhante ${i}" value="${val}" required style="margin-bottom: 10px; width: 100%; padding: 10px; border: 1px solid rgba(255, 255, 255, 0.5); border-radius: 8px; background: rgba(255, 255, 255, 0.8);">
                `;
            }
        } else {
            nomesAdultosContainer.style.display = 'none';
        }

        nomesCriancasContainer.innerHTML = '';
        if (numCriancas > 0) {
            nomesCriancasContainer.style.display = 'block';
            for (let i = 1; i <= numCriancas; i++) {
                const val = prevCriancasValues[i - 1] || '';
                nomesCriancasContainer.innerHTML += `
                    <label style="margin-top: 10px; display: block; font-size: 0.9em; margin-bottom: 5px;">Nome da Criança ${i}</label>
                    <input type="text" class="nome-crianca-extra" placeholder="Nome da criança ${i}" value="${val}" required style="margin-bottom: 10px; width: 100%; padding: 10px; border: 1px solid rgba(255, 255, 255, 0.5); border-radius: 8px; background: rgba(255, 255, 255, 0.8);">
                `;
            }
        } else {
            nomesCriancasContainer.style.display = 'none';
        }
    }

    if (adultosInput) {
        adultosInput.addEventListener('input', updateNomesInputs);
        adultosInput.addEventListener('change', updateNomesInputs);
    }
    if (criancasInput) {
        criancasInput.addEventListener('input', updateNomesInputs);
        criancasInput.addEventListener('change', updateNomesInputs);
    }

    // Chama uma vez para inicializar o estado baseado no valor padrão
    updateNomesInputs();

    if (rsvpForm) {
        rsvpForm.addEventListener('submit', async (e) => {
            e.preventDefault();

            const btn = rsvpForm.querySelector('button');
            const originalText = btn.innerText;
            const progressContainer = document.getElementById('rsvp-progress');
            const progressBar = document.getElementById('rsvp-progress-bar');
            const rsvpMessage = document.getElementById('rsvp-message');

            btn.innerText = 'Salvando dados...';
            btn.disabled = true;
            rsvpMessage.classList.add('hidden');
            if (progressContainer) progressContainer.classList.remove('hidden');
            if (progressBar) progressBar.style.width = '30%';

            const nomesAdultosExtras = Array.from(document.querySelectorAll('.nome-adulto-extra')).map(el => el.value).join(', ');
            const nomesCriancas = Array.from(document.querySelectorAll('.nome-crianca-extra')).map(el => el.value).join(', ');

            const data = {
                nome: document.getElementById('nome').value,
                whatsapp: document.getElementById('whatsapp').value,
                adultos: document.getElementById('adultos').value,
                criancas: document.getElementById('criancas').value,
                nomesAdultos: nomesAdultosExtras,
                nomesCriancas: nomesCriancas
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

                if (progressBar) progressBar.style.width = '100%';
                btn.innerText = 'Concluído!';

                // Com no-cors a resposta é opaca, assumimos sucesso se não der erro de rede
                rsvpMessage.innerText = 'Presença confirmada com sucesso! Obrigado!';
                rsvpMessage.className = 'message success';
                rsvpMessage.classList.remove('hidden');

                setTimeout(() => {
                    if (progressContainer) progressContainer.classList.add('hidden');
                    btn.innerText = originalText;
                    btn.disabled = false;
                    rsvpForm.reset();
                    updateNomesInputs(); // Reseta os campos extras
                }, 3000);

            } catch (err) {
                if (progressContainer) progressContainer.classList.add('hidden');
                btn.innerText = originalText;
                btn.disabled = false;
                rsvpMessage.innerText = 'Erro ao enviar. Tente novamente mais tarde.';
                rsvpMessage.className = 'message error';
                rsvpMessage.classList.remove('hidden');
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

            // Correção para links do Google Drive que são bloqueados em tags <img>
            let finalImageUrl = p.imagem;
            if (finalImageUrl && finalImageUrl.includes('drive.google.com')) {
                let fileId = '';
                if (finalImageUrl.includes('uc?id=')) {
                    fileId = new URL(finalImageUrl).searchParams.get('id');
                } else if (finalImageUrl.includes('/d/')) {
                    const parts = finalImageUrl.split('/d/');
                    if (parts.length > 1) {
                        fileId = parts[1].split('/')[0];
                    }
                }
                if (fileId) {
                    finalImageUrl = `https://drive.google.com/thumbnail?id=${fileId}&sz=w800`;
                }
            }

            const card = document.createElement('div');
            card.className = `card ${isReserved ? 'reserved' : ''}`;
            
            const linkHTML = (p.link && p.link.trim() !== '') ? `<a href="${p.link}" target="_blank" class="card-link">Ver na Loja</a>` : '';

            card.innerHTML = `
                <img src="${finalImageUrl}" alt="${p.nome}" class="card-img" onerror="this.src='assets/LOGOTIPO.png'">
                <div class="card-content">
                    <h3 class="card-title">${p.nome}</h3>
                    ${linkHTML}
                    <button class="btn btn-primary" onclick="openReservaModal('${p.id}', '${p.nome.replace(/'/g, "\\'")}')" ${isReserved ? 'disabled' : ''}>
                        ${isReserved ? 'RESERVADO' : 'Reservar Presente'}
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
